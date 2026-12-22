"""AI Service entrypoint wrapping unchanged agents.py, tools.py, and pipeline.py.

Supports two modes:
1. CLI bridge mode (default when called by Express with `--cli`):
   Reads {"topic": "..."} from stdin and emits __MERN_EVENT__:{...} JSON lines on stdout.
2. HTTP microservice mode (`python ai-service/app.py`):
   Serves GET /health, POST /run, and POST /stream on port 8000 (or AI_SERVICE_PORT).
"""

import contextlib
import json
import os
import queue
import sys
import threading
import time
import types
from dotenv import load_dotenv

AI_SERVICE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(AI_SERVICE_DIR)

# Load env from ai-service/.env if present, otherwise backend/.env
for env_candidate in (
    os.path.join(AI_SERVICE_DIR, ".env"),
    os.path.join(PROJECT_ROOT, "backend", ".env"),
):
    if os.path.exists(env_candidate):
        load_dotenv(env_candidate)
        break

# Allow unchanged imports (`from backend.agents ...`, `from backend.tools ...`)
# to resolve directly inside ai-service/ without modifying agents.py, tools.py, or pipeline.py.
if "backend" not in sys.modules:
    alias_pkg = types.ModuleType("backend")
    alias_pkg.__path__ = [AI_SERVICE_DIR]
    sys.modules["backend"] = alias_pkg

IPC_STDOUT = sys.stdout
EVENT_PREFIX = "__MERN_EVENT__:"


def emit_event(payload: dict) -> None:
    IPC_STDOUT.write(f"{EVENT_PREFIX}{json.dumps(payload, ensure_ascii=False)}\n")
    IPC_STDOUT.flush()


def apply_token_safe_guards() -> None:
    """Keep Groq requests under the 8,000 TPM free-tier limit at runtime.

    Leaves agents.py, tools.py, and pipeline.py completely untouched on disk.
    """
    try:
        from backend import tools as ai_tools

        max_scrape_chars = int(os.getenv("MAX_SCRAPE_CHARS", "1500"))
        max_scrapes_per_run = int(os.getenv("MAX_SCRAPES_PER_RUN", "1"))
        scrape_state = {"count": 0}

        original_scrape = getattr(ai_tools.scrape_url.func, "_original_scrape", ai_tools.scrape_url.func)

        def guarded_scrape(url: str) -> str:
            if scrape_state["count"] >= max_scrapes_per_run:
                return "Scrape limit reached for this run. Summarize using the content already gathered."
            scrape_state["count"] += 1
            text = original_scrape(url) or ""
            return text[:max_scrape_chars]

        guarded_scrape._original_scrape = original_scrape
        ai_tools.scrape_url.func = guarded_scrape
    except Exception:
        pass


def is_retryable_groq_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    return any(
        marker in msg
        for marker in (
            "tool_use_failed",
            "failed to parse tool call",
            "rate_limit_exceeded",
            "tokens per minute",
        )
    )


def run_cli_mode() -> None:
    raw_input = sys.stdin.read().strip()
    data = json.loads(raw_input) if raw_input else {}
    topic = (data.get("topic") or "").strip()

    if not topic:
        emit_event({"type": "error", "error": "Please enter a research topic."})
        sys.exit(1)

    def on_step(step_number: int, status: str) -> None:
        emit_event({"type": "stage", "step": step_number, "status": status})

    max_attempts = int(os.getenv("PIPELINE_MAX_ATTEMPTS", "2"))
    last_exc = None

    for attempt in range(1, max_attempts + 1):
        try:
            with contextlib.redirect_stdout(sys.stderr):
                apply_token_safe_guards()
                from backend.pipeline import run_research_pipeline

                result = run_research_pipeline(topic, on_step=on_step)

            emit_event({"type": "result", "data": result})
            return
        except Exception as exc:
            last_exc = exc
            if attempt < max_attempts and is_retryable_groq_error(exc):
                print(
                    f"[ai-service] Transient Groq error on attempt {attempt}: {exc}. Retrying...",
                    file=sys.stderr,
                )
                wait_seconds = 10 if "rate_limit_exceeded" in str(exc).lower() else 1
                time.sleep(wait_seconds)
                continue
            break

    emit_event({"type": "error", "error": str(last_exc)})
    sys.exit(1)


def create_flask_app():
    from flask import Flask, Response, jsonify, request, stream_with_context
    from flask_cors import CORS
    from backend.pipeline import run_research_pipeline

    app = Flask(__name__)
    CORS(app)

    @app.route("/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "service": "ai-service"})

    @app.route("/run", methods=["POST"])
    def run_pipeline():
        data = request.get_json(silent=True) or {}
        topic = (data.get("topic") or "").strip()
        if not topic:
            return jsonify({"error": "Please enter a research topic."}), 400
        try:
            result = run_research_pipeline(topic)
            return jsonify(result), 200
        except Exception as exc:
            return jsonify({"error": str(exc)}), 500

    @app.route("/stream", methods=["POST"])
    def stream_pipeline():
        data = request.get_json(silent=True) or {}
        topic = (data.get("topic") or "").strip()
        if not topic:
            return jsonify({"error": "Please enter a research topic."}), 400

        events = queue.Queue()

        def on_step(step_number: int, status: str):
            events.put({"type": "stage", "step": step_number, "status": status})

        def worker():
            try:
                result = run_research_pipeline(topic, on_step=on_step)
                events.put({"type": "result", "data": result})
            except Exception as exc:
                events.put({"type": "error", "error": str(exc)})

        threading.Thread(target=worker, daemon=True).start()

        def generate():
            while True:
                event = events.get()
                yield f"data: {json.dumps(event)}\n\n"
                if event["type"] in ("result", "error"):
                    break

        return Response(
            stream_with_context(generate()),
            mimetype="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    return app


if __name__ == "__main__":
    if "--cli" in sys.argv:
        run_cli_mode()
    else:
        port = int(os.getenv("AI_SERVICE_PORT", "8000"))
        flask_app = create_flask_app()
        flask_app.run(debug=True, port=port)
