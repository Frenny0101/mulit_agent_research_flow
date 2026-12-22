import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// "All Outputs" displays every step on one page, plus individual tabs
const TABS = [
  { key: "all", label: "All Outputs", icon: "📚" },
  { key: "report", label: "Final Report", icon: "📄" },
  { key: "feedback", label: "Critic Feedback", icon: "🎯" },
  { key: "search_result", label: "Search Results", icon: "🔍" },
  { key: "scrape_result", label: "Scraped Content", icon: "🌐" },
];

const ALL_SECTIONS = [
  { key: "report", title: "Final Research Report", icon: "📄" },
  { key: "feedback", title: "Critic Evaluation & Score", icon: "🎯" },
  { key: "search_result", title: "Search Agent Results", icon: "🔍" },
  { key: "scrape_result", title: "Reader Agent — Scraped Content", icon: "🌐" },
];

function countWords(text = "") {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export default function OutputPage({
  report,
  onBackToDashboard,
  onStartResearch,
  extractScore,
  formatDate,
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [copied, setCopied] = useState(false);

  if (!report) {
    return (
      <div className="page-stack">
        <section className="section-card empty-inline">
          <h2>No report selected</h2>
          <p>Choose a report from the sidebar or start a new research run.</p>
          <button className="primary-btn" onClick={onStartResearch}>
            + Start New Research
          </button>
        </section>
      </div>
    );
  }

  const score = extractScore(report.feedback);
  const totalWords =
    countWords(report.report) +
    countWords(report.feedback) +
    countWords(report.search_result) +
    countWords(report.scrape_result);

  // Build text for Copy button based on active tab
  function getCopyText() {
    if (activeTab === "all") {
      return ALL_SECTIONS.map(
        (sec) => `# ${sec.title}\n\n${report[sec.key] || "No output available."}`
      ).join("\n\n---\n\n");
    }
    return report[activeTab] || "";
  }

  async function handleCopy() {
    const text = getCopyText();
    if (!text.trim()) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function renderMarkdownBlock(content, sectionKey) {
    if (!content || !content.trim()) {
      return (
        <div className="empty-tab-state">
          <h3>No content captured for this section</h3>
          <p>
            {sectionKey === "scrape_result"
              ? "This older report was saved before the scraper capture fix. Run the topic again to populate scraped page content."
              : "This step did not return any text."}
          </p>
        </div>
      );
    }

    return (
      <div className="markdown">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ node, ...props }) => (
              <a {...props} target="_blank" rel="noopener noreferrer" />
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  }

  return (
    <div className="page-stack">
      {/* Top Action Row */}
      <div className="page-nav-row row-between">
        <button className="back-btn" onClick={onBackToDashboard}>
          ← Back to Dashboard
        </button>
        <div className="nav-actions">
          <button className="outline-btn" onClick={handleCopy}>
            {copied ? "✓ Copied!" : "Copy Output"}
          </button>
          <button className="primary-btn" onClick={onStartResearch}>
            + New Research
          </button>
        </div>
      </div>

      {/* Full Output Card */}
      <article className="report-card">
        <div className="report-header">
          <div className="report-title-wrap">
            <h2>{report.topic}</h2>
            <div className="report-badges">
              <span className="badge badge-success">Saved in MongoDB</span>
              {report.created_at && (
                <span className="badge badge-neutral">
                  {formatDate(report.created_at)}
                </span>
              )}
              <span className="badge badge-neutral">
                {totalWords} total words
              </span>
            </div>
          </div>

          {score && (
            <div className="score-box">
              <span className="score-label">Critic Score</span>
              <span className="score-value">
                {score}
                <small>/10</small>
              </span>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="tabs-bar">
          <div className="tabs">
            {TABS.map((tab) => {
              const hasData =
                tab.key === "all" || Boolean((report[tab.key] || "").trim());
              return (
                <button
                  key={tab.key}
                  className={activeTab === tab.key ? "tab active" : "tab"}
                  onClick={() => setActiveTab(tab.key)}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {!hasData && <span className="empty-dot" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Body */}
        <div className="report-body">
          {activeTab === "all" ? (
            <div className="all-sections-stack">
              {ALL_SECTIONS.map((sec) => (
                <section key={sec.key} className="output-section">
                  <div className="output-section-title">
                    <span>{sec.icon}</span>
                    <h3>{sec.title}</h3>
                  </div>
                  {renderMarkdownBlock(report[sec.key], sec.key)}
                </section>
              ))}
            </div>
          ) : (
            renderMarkdownBlock(report[activeTab], activeTab)
          )}
        </div>
      </article>
    </div>
  );
}
