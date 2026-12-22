const API_BASE = "http://localhost:5000/api";

// Create a new user account (no OTP)
export async function registerUser({ name, email, phone, password, confirm_password }) {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, phone, password, confirm_password }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Failed to create account.");
  }
  return data.user;
}

// Log in with email and password only (no OTP)
export async function loginUser({ email, password }) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Failed to sign in.");
  }
  return data.user;
}

// Run the 4-step Python pipeline and save the result in MongoDB
export async function runResearch(topic) {
  const response = await fetch(`${API_BASE}/research`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to run research pipeline.");
  }
  return data;
}

// Run the 4-step Python pipeline with live stage updates (waiting -> in_progress -> completed)
export async function runResearchStream(topic, onStage) {
  const response = await fetch(`${API_BASE}/research/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to start research pipeline.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let savedReport = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() || "";

    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith("data:")) continue;
      const event = JSON.parse(line.replace(/^data:\s*/, ""));

      if (event.type === "stage" && onStage) {
        onStage(event.step, event.status);
      } else if (event.type === "done") {
        savedReport = event.report;
      } else if (event.type === "error") {
        throw new Error(event.error || "Pipeline failed.");
      }
    }
  }

  if (!savedReport) {
    throw new Error("Connection closed before report finished.");
  }
  return savedReport;
}

// Get all saved research reports from MongoDB
export async function fetchReports() {
  const response = await fetch(`${API_BASE}/reports`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to load saved reports.");
  }
  return data;
}

// Delete one saved report from MongoDB
export async function deleteReport(id) {
  const response = await fetch(`${API_BASE}/reports/${id}`, {
    method: "DELETE",
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to delete report.");
  }
  return data;
}
