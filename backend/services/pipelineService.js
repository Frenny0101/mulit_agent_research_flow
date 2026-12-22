const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const AI_SERVICE_APP = path.join(PROJECT_ROOT, "ai-service", "app.py");
const EVENT_PREFIX = "__MERN_EVENT__:";

/**
 * Spawns ai-service/app.py --cli to execute the unchanged Python pipeline.
 * Keeps agents.py, tools.py, and pipeline.py 100% unchanged inside ai-service/.
 */
function runPythonPipeline(topic, onStage) {
  return new Promise((resolve, reject) => {
    const pythonCmd = process.env.PYTHON_CMD || "python";
    const child = spawn(pythonCmd, ["-u", AI_SERVICE_APP, "--cli"], {
      cwd: PROJECT_ROOT,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        PYTHONIOENCODING: "utf-8",
      },
      shell: false,
    });

    let stdoutBuffer = "";
    let stderrText = "";
    let finalResult = null;
    let pipelineError = null;

    child.stdout.on("data", (chunk) => {
      stdoutBuffer += chunk.toString("utf8");
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith(EVENT_PREFIX)) continue;

        const payloadText = line.slice(EVENT_PREFIX.length);
        try {
          const event = JSON.parse(payloadText);
          if (event.type === "stage" && onStage) {
            onStage(event.step, event.status);
          } else if (event.type === "result") {
            finalResult = event.data;
          } else if (event.type === "error") {
            pipelineError = event.error || "Pipeline failed.";
          }
        } catch {
          // Ignore malformed event lines
        }
      }
    });

    child.stderr.on("data", (chunk) => {
      const text = chunk.toString("utf8");
      stderrText += text;
      process.stdout.write(text);
    });

    child.on("error", (err) => {
      reject(new Error(`Failed to start Python pipeline: ${err.message}`));
    });

    child.on("close", (code) => {
      if (pipelineError) {
        return reject(new Error(pipelineError));
      }
      if (code !== 0) {
        return reject(
          new Error(
            stderrText.trim() || `Python pipeline exited with code ${code}.`
          )
        );
      }
      if (!finalResult) {
        return reject(new Error("Python pipeline finished without returning a result."));
      }
      return resolve(finalResult);
    });

    child.stdin.write(JSON.stringify({ topic }));
    child.stdin.end();
  });
}

module.exports = { runPythonPipeline };
