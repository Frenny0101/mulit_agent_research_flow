
from backend.agents import (
    build_search_agent,
    build_scrape_agent,
    writer_chain,
    critic_chain
)


def run_research_pipeline(topic: str, on_step=None) -> dict:

    state = {}

    def report_step(step_number: int, status: str):
        if on_step:
            on_step(step_number, status)

    # STEP 1: SEARCH AGENT
    report_step(1, "in_progress")
    print("\n" + "=" * 50)
    print("STEP 1: SEARCH AGENT IS WORKING...")
    print("=" * 50)

    search_agent = build_search_agent()

    search_result = search_agent.invoke({
        "messages": [
            ("user", f"Find recent, reliable and detailed information about: {topic}")
        ]
    })

    state["search_result"] = search_result["messages"][-1].content

    print("\nSEARCH RESULT:\n", state["search_result"])
    report_step(1, "completed")


    # STEP 2: READER AGENT
    report_step(2, "in_progress")
    print("\n" + "=" * 50)
    print("STEP 2: READER AGENT IS SCRAPING TOP RESOURCES...")
    print("=" * 50)

    reader_agent = build_scrape_agent()

    scrape_result = reader_agent.invoke({
        "messages": [
            (
                "user",
                f"Based on the following search results about '{topic}', "
                f"pick the most relevant direct URL (do NOT use r.jina.ai or any proxy) and scrape it for deeper content.\n\n"
                f"Search Results:\n{state['search_result'][:3500]}"
            )
        ]
    })

    # Use final agent message, or fall back to the last non-empty message (e.g. tool output)
    final_scrape_text = (scrape_result["messages"][-1].content or "").strip()
    if not final_scrape_text:
        for msg in reversed(scrape_result["messages"]):
            text = (getattr(msg, "content", "") or "").strip()
            if text and not text.startswith("Based on the following search results"):
                final_scrape_text = text
                break

    state["scrape_result"] = final_scrape_text

    print("\nSCRAPE RESULT:\n", state["scrape_result"])
    report_step(2, "completed")


    # STEP 3: WRITER CHAIN
    report_step(3, "in_progress")
    print("\n" + "=" * 50)
    print("STEP 3: WRITER CHAIN IS GENERATING THE FINAL REPORT...")
    print("=" * 50)

    research_combined = (
        f"SEARCH RESULTS:\n{state['search_result']}\n\n"
        f"SCRAPED CONTENT:\n{state['scrape_result']}"
    )

    report = writer_chain.invoke({
        "topic": topic,
        "research": research_combined
    })

    state["report"] = report

    print("\nFINAL REPORT:\n", state["report"])
    report_step(3, "completed")


    # STEP 4: CRITIC CHAIN
    report_step(4, "in_progress")
    print("\n" + "=" * 50)
    print("STEP 4: CRITIC CHAIN IS EVALUATING THE REPORT...")
    print("=" * 50)

    feedback = critic_chain.invoke({
        "report": state["report"]
    })

    # Retry once with a shorter report if the reasoning model returns empty text
    if not (feedback or "").strip():
        feedback = critic_chain.invoke({
            "report": state["report"][:3500]
        })

    state["feedback"] = (feedback or "").strip()

    print("\nCRITIC FEEDBACK:\n", state["feedback"])
    report_step(4, "completed")


    return state


if __name__ == "__main__":

    topic = input("\nEnter a research topic: ")

    result = run_research_pipeline(topic)
