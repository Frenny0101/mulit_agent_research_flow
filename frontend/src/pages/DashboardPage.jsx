// Page 1: Dashboard — Shows overall features, stats, and recent saved reports
export default function DashboardPage({
  reports,
  loadingHistory,
  onStartResearch,
  onOpenReport,
  extractScore,
  formatDate,
}) {
  // Calculate simple stats from MongoDB reports
  const scores = reports
    .map((item) => Number(extractScore(item.feedback)))
    .filter((num) => !Number.isNaN(num) && num > 0);

  const avgScore =
    scores.length > 0
      ? (scores.reduce((sum, n) => sum + n, 0) / scores.length).toFixed(1)
      : "—";

  const latestTopic = reports.length > 0 ? reports[0].topic : "No runs yet";

  const features = [
    {
      step: "1",
      title: "Search Agent",
      desc: "Searches the live web using Tavily to gather recent, reliable facts, titles, and source URLs.",
    },
    {
      step: "2",
      title: "Reader Agent",
      desc: "Picks the most relevant source URL and scrapes full page content for deeper context.",
    },
    {
      step: "3",
      title: "Writer Chain",
      desc: "Synthesizes all gathered research into a clean, structured report with findings and sources.",
    },
    {
      step: "4",
      title: "Critic Chain",
      desc: "Reviews the report strictly, assigns a score out of 10, lists strengths and improvements.",
    },
  ];

  return (
    <div className="page-stack">
      {/* Hero Banner */}
      <section className="hero-card">
        <div className="hero-content">
          <span className="hero-pill">4-Agent AI Pipeline · MongoDB Atlas</span>
          <h1>Multi-Agent Research Dashboard</h1>
          <p>
            Automate deep web research with four collaborating AI agents. Track
            every stage live from <strong>Waiting</strong> to{" "}
            <strong>In Progress</strong> to <strong>Completed</strong>, then
            read and save the full report in MongoDB.
          </p>
          <div className="hero-actions">
            <button className="primary-btn" onClick={onStartResearch}>
              + Start New Research
            </button>
            {reports.length > 0 && (
              <button
                className="secondary-btn"
                onClick={() => onOpenReport(reports[0])}
              >
                Open Latest Report →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Saved Reports</span>
          <strong className="stat-value">{reports.length}</strong>
          <span className="stat-note">Stored in MongoDB Atlas</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Average Critic Score</span>
          <strong className="stat-value">
            {avgScore}
            {avgScore !== "—" && <small>/10</small>}
          </strong>
          <span className="stat-note">Across evaluated reports</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Pipeline</span>
          <strong className="stat-value">4 Agents</strong>
          <span className="stat-note">Search · Reader · Writer · Critic</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Latest Research</span>
          <strong className="stat-value stat-topic">{latestTopic}</strong>
          <span className="stat-note">
            {reports.length > 0
              ? formatDate(reports[0].created_at)
              : "Start a topic to begin"}
          </span>
        </div>
      </section>

      {/* Overall Features Section */}
      <section className="section-card">
        <div className="section-head">
          <h2>How Your Multi-Agent System Works</h2>
          <p>Each research topic flows through 4 specialized stages automatically.</p>
        </div>

        <div className="features-grid">
          {features.map((feature) => (
            <div key={feature.step} className="feature-card">
              <div className="feature-num">{feature.step}</div>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
            </div>
          ))}
        </div>

        <div className="capability-row">
          <span className="cap-chip">⚡ Live SSE Stage Progress</span>
          <span className="cap-chip">☁️ MongoDB Atlas Cloud Storage</span>
          <span className="cap-chip">📝 Rich Markdown Tables & Links</span>
          <span className="cap-chip">📋 One-Click Copy & Full Output View</span>
        </div>
      </section>

      {/* Recent Saved Reports */}
      <section className="section-card">
        <div className="section-head row-between">
          <div>
            <h2>Recent Research Reports</h2>
            <p>Click any saved report to open its full output page.</p>
          </div>
          <button className="outline-btn" onClick={onStartResearch}>
            + New Research
          </button>
        </div>

        {loadingHistory ? (
          <p className="muted-text">Loading saved reports from MongoDB...</p>
        ) : reports.length === 0 ? (
          <div className="empty-inline">
            <p>No reports saved yet. Run your first multi-agent research topic!</p>
            <button className="primary-btn" onClick={onStartResearch}>
              Run First Research
            </button>
          </div>
        ) : (
          <div className="recent-grid">
            {reports.slice(0, 6).map((item) => {
              const score = extractScore(item.feedback);
              return (
                <button
                  key={item.id}
                  className="recent-card"
                  onClick={() => onOpenReport(item)}
                >
                  <div className="recent-card-top">
                    <span className="badge badge-success">Completed</span>
                    {score && <span className="recent-score">{score}/10</span>}
                  </div>
                  <h3>{item.topic}</h3>
                  <div className="recent-card-bottom">
                    <span>{formatDate(item.created_at)}</span>
                    <span className="open-link">View Full Output →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
