import { useEffect, useState } from "react";
import { deleteReport, fetchReports, runResearchStream } from "./api";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import OutputPage from "./pages/OutputPage";
import ResearchPage from "./pages/ResearchPage";
import SignupPage from "./pages/SignupPage";

const USER_STORAGE_KEY = "researchflow_user";

function loadStoredUser() {
  try {
    const raw =
      localStorage.getItem(USER_STORAGE_KEY) ||
      sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const INITIAL_STEP_STATUS = {
  1: "waiting",
  2: "waiting",
  3: "waiting",
  4: "waiting",
};

// Helper: extract "X/10" score from critic feedback text
function extractScore(feedbackText = "") {
  const match = feedbackText.match(/Score:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
  return match ? match[1] : null;
}

// Helper: format saved timestamp nicely
function formatDate(isoString) {
  if (!isoString) return "";
  return new Date(isoString).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function App() {
  // Authentication state (persisted in localStorage so refreshes keep user signed in)
  const [user, setUser] = useState(loadStoredUser);
  const [authPage, setAuthPage] = useState("login"); // "login" | "signup"

  // Simple 3-page navigation: "dashboard" | "research" | "output"
  const [page, setPage] = useState("dashboard");

  const [topic, setTopic] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stepStatus, setStepStatus] = useState(INITIAL_STEP_STATUS);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState("");

  // Load saved reports from MongoDB Atlas once the user is signed in
  useEffect(() => {
    if (user) {
      loadReports();
    }
  }, [user]);

  function handleAuthSuccess(loggedInUser, rememberMe = true) {
    if (rememberMe) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
      sessionStorage.removeItem(USER_STORAGE_KEY);
    } else {
      sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
      localStorage.removeItem(USER_STORAGE_KEY);
    }
    setUser(loggedInUser);
    setError("");
    setPage("dashboard");
  }

  function handleLogout() {
    localStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
    setAuthPage("login");
    setSelectedReport(null);
    setReports([]);
    setPage("dashboard");
  }

  async function loadReports() {
    setLoadingHistory(true);
    try {
      const data = await fetchReports();
      setReports(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }

  // Navigate to Page 2 (New Research)
  function goToResearchPage() {
    setError("");
    setTopic("");
    setStepStatus(INITIAL_STEP_STATUS);
    setPage("research");
  }

  // Navigate to Page 3 (Full Output)
  function openReportOutput(report) {
    setSelectedReport(report);
    setError("");
    setPage("output");
  }

  // Run the 4-agent pipeline with live stage updates, then redirect to Output Page
  async function handleRunResearch(topicToRun) {
    const cleanTopic = (topicToRun || "").trim();
    if (!cleanTopic || loading) return;

    setLoading(true);
    setError("");
    setStepStatus(INITIAL_STEP_STATUS);

    try {
      const newReport = await runResearchStream(
        cleanTopic,
        (stepNumber, status) => {
          setStepStatus((prev) => ({ ...prev, [stepNumber]: status }));
        }
      );

      setReports((prev) => [newReport, ...prev]);
      setSelectedReport(newReport);
      setTopic("");

      // Automatically redirect to the full Output Page once done
      setPage("output");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Delete a report from MongoDB
  async function handleDelete(id, event) {
    event.stopPropagation();
    setError("");

    try {
      await deleteReport(id);
      const updated = reports.filter((item) => item.id !== id);
      setReports(updated);
      if (selectedReport && selectedReport.id === id) {
        setSelectedReport(updated[0] || null);
        if (page === "output") {
          setPage(updated.length > 0 ? "output" : "dashboard");
        }
      }
    } catch (err) {
      setError(err.message);
    }
  }

  // Filter saved reports in the sidebar
  const filteredReports = reports.filter((item) =>
    item.topic.toLowerCase().includes(searchFilter.toLowerCase())
  );

  // Show Login or Create Account page before redirecting to the Dashboard
  if (!user) {
    if (authPage === "signup") {
      return (
        <SignupPage
          onSignupSuccess={handleAuthSuccess}
          onGoToLogin={() => setAuthPage("login")}
        />
      );
    }

    return (
      <LoginPage
        onLoginSuccess={handleAuthSuccess}
        onGoToSignup={() => setAuthPage("signup")}
      />
    );
  }

  return (
    <div className="layout">
      {/* Shared Left Sidebar */}
      <aside className="sidebar">
        <button
          className="brand brand-btn"
          onClick={() => setPage("dashboard")}
        >
          <div className="brand-logo">RF</div>
          <div className="brand-text">
            <div className="brand-name">ResearchFlow</div>
            <div className="brand-tag">Multi-Agent AI Studio</div>
          </div>
        </button>

        {/* Main Navigation Buttons */}
        <nav className="side-nav">
          <button
            className={page === "dashboard" ? "nav-link active" : "nav-link"}
            onClick={() => setPage("dashboard")}
          >
            Dashboard
          </button>
          <button
            className={page === "research" ? "nav-link active" : "nav-link"}
            onClick={goToResearchPage}
          >
            + New Research
          </button>
        </nav>

        <div className="sidebar-search">
          <input
            type="text"
            placeholder="Filter saved reports..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
        </div>

        <div className="sidebar-section-title">
          <span>Saved Reports</span>
          <span className="count-pill">{reports.length}</span>
        </div>

        <div className="history-scroll">
          {loadingHistory && (
            <p className="sidebar-muted">Loading from MongoDB...</p>
          )}

          {!loadingHistory && filteredReports.length === 0 && (
            <p className="sidebar-muted">
              {reports.length === 0
                ? "No saved reports yet."
                : "No reports match your filter."}
            </p>
          )}

          <ul className="history-list">
            {filteredReports.map((item) => {
              const score = extractScore(item.feedback);
              const isActive =
                page === "output" &&
                selectedReport &&
                selectedReport.id === item.id;

              return (
                <li
                  key={item.id}
                  className={isActive ? "history-item active" : "history-item"}
                  onClick={() => openReportOutput(item)}
                >
                  <div className="history-info">
                    <span className="history-topic">{item.topic}</span>
                    <div className="history-meta">
                      <span>{formatDate(item.created_at)}</span>
                      {score && <span className="mini-score">{score}/10</span>}
                    </div>
                  </div>
                  <button
                    className="delete-icon-btn"
                    title="Delete report"
                    onClick={(e) => handleDelete(item.id, e)}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="sidebar-footer sidebar-footer-col">
          <div className="user-card">
            <div className="user-avatar">
              {(user.name || user.email || "U").charAt(0).toUpperCase()}
            </div>
            <div className="user-meta">
              <span className="user-name">{user.name || "User"}</span>
              <span className="user-email">{user.email}</span>
            </div>
            <button
              className="logout-btn"
              title="Log out"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>
          <div className="db-status-row">
            <span className="status-dot" />
            <span>MongoDB Atlas Connected</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area: renders 1 of the 3 pages */}
      <main className="main">
        {page === "dashboard" && (
          <DashboardPage
            reports={reports}
            loadingHistory={loadingHistory}
            onStartResearch={goToResearchPage}
            onOpenReport={openReportOutput}
            extractScore={extractScore}
            formatDate={formatDate}
          />
        )}

        {page === "research" && (
          <ResearchPage
            topic={topic}
            setTopic={setTopic}
            loading={loading}
            stepStatus={stepStatus}
            error={error}
            onRunResearch={handleRunResearch}
            onBackToDashboard={() => setPage("dashboard")}
          />
        )}

        {page === "output" && (
          <OutputPage
            report={selectedReport}
            onBackToDashboard={() => setPage("dashboard")}
            onStartResearch={goToResearchPage}
            extractScore={extractScore}
            formatDate={formatDate}
          />
        )}
      </main>
    </div>
  );
}
