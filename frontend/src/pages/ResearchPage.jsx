// Page 2: New Research — Enter a topic and watch Waiting -> In Progress -> Completed live
const PIPELINE_STEPS = [
  { step: 1, title: "Search Agent", desc: "Finding reliable web sources" },
  { step: 2, title: "Reader Agent", desc: "Scraping top page content" },
  { step: 3, title: "Writer Chain", desc: "Drafting structured report" },
  { step: 4, title: "Critic Chain", desc: "Reviewing & scoring quality" },
];

const SUGGESTED_TOPICS = [
  "Impact of AI agents on software engineering in 2026",
  "Future of renewable energy storage batteries",
  "How quantum computing affects cybersecurity",
  "EV market trends in India",
];

export default function ResearchPage({
  topic,
  setTopic,
  loading,
  stepStatus,
  error,
  onRunResearch,
  onBackToDashboard,
}) {
  function handleSubmit(event) {
    event.preventDefault();
    onRunResearch(topic);
  }

  return (
    <div className="page-stack">
      <div className="page-nav-row">
        <button
          className="back-btn"
          onClick={onBackToDashboard}
          disabled={loading}
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Topic Input Card */}
      <section className="research-hero-card">
        <h1>Start New Research</h1>
        <p>
          Enter any topic below. When all 4 agents finish, you will be
          redirected automatically to the full output page.
        </p>

        <form className="prompt-card" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="e.g., What is the impact of AI on healthcare in 2026?"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={loading}
          />
          <button type="submit" disabled={loading || !topic.trim()}>
            {loading ? "Running Agents..." : "Run Research"}
          </button>
        </form>

        {/* Quick Topic Suggestions */}
        {!loading && (
          <div className="suggestions-wrap">
            <span className="suggestions-label">Try a topic:</span>
            <div className="chips">
              {SUGGESTED_TOPICS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="chip"
                  onClick={() => setTopic(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="error-banner">
          <strong>Something went wrong:</strong> {error}
        </div>
      )}

      {/* Live 4-Stage Pipeline Progress */}
      <section className="pipeline-card">
        <div className="pipeline-header">
          {loading ? (
            <div className="spinner" />
          ) : (
            <div className="idle-icon">⚙️</div>
          )}
          <div>
            <h3>
              {loading
                ? "Agents are researching your topic..."
                : "Pipeline Ready"}
            </h3>
            <p>
              {loading
                ? "Once Step 4 completes, you will automatically open the full output page."
                : "All stages are currently Waiting. Submit a topic to begin."}
            </p>
          </div>
        </div>

        <div className="pipeline-grid">
          {PIPELINE_STEPS.map((item) => {
            const status = stepStatus[item.step] || "waiting";
            const statusLabel =
              status === "completed"
                ? "Completed"
                : status === "in_progress"
                ? "In Progress"
                : "Waiting";

            return (
              <div key={item.step} className={`pipeline-step step-${status}`}>
                <div className="step-num">
                  {status === "completed" ? "✓" : item.step}
                </div>
                <div className="step-body">
                  <div className="step-title-row">
                    <strong>{item.title}</strong>
                  </div>
                  <p className="step-desc">{item.desc}</p>
                  <span className={`step-badge badge-${status}`}>
                    {statusLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
