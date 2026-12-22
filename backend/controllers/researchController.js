const mongoose = require("mongoose");
const Report = require("../models/Report");
const { runPythonPipeline } = require("../services/pipelineService");
const { sendSuccess, sendError } = require("../utils/response");

// POST /api/research
async function createResearch(req, res) {
  const topic = (req.body?.topic || "").trim();
  if (!topic) {
    return sendError(res, 400, "Please enter a research topic.");
  }

  try {
    const result = await runPythonPipeline(topic);
    const saved = await Report.create({
      topic,
      search_result: result.search_result || "",
      scrape_result: result.scrape_result || "",
      report: result.report || "",
      feedback: result.feedback || "",
      created_at: new Date().toISOString(),
    });
    return sendSuccess(res, 201, saved.toSafeJSON());
  } catch (err) {
    return sendError(res, 500, err.message || "Research pipeline failed.");
  }
}

// POST /api/research/stream
async function streamResearch(req, res) {
  const topic = (req.body?.topic || "").trim();
  if (!topic) {
    return sendError(res, 400, "Please enter a research topic.");
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  const sendEvent = (payload) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    const result = await runPythonPipeline(topic, (step, status) => {
      sendEvent({ type: "stage", step, status });
    });

    const saved = await Report.create({
      topic,
      search_result: result.search_result || "",
      scrape_result: result.scrape_result || "",
      report: result.report || "",
      feedback: result.feedback || "",
      created_at: new Date().toISOString(),
    });

    sendEvent({ type: "done", report: saved.toSafeJSON() });
  } catch (err) {
    sendEvent({ type: "error", error: err.message || "Research pipeline failed." });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

// GET /api/reports
async function listReports(_req, res) {
  try {
    const docs = await Report.find().sort({ created_at: -1 });
    return sendSuccess(
      res,
      200,
      docs.map((doc) => doc.toSafeJSON())
    );
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to load saved reports.");
  }
}

// GET /api/reports/:id
async function getReport(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return sendError(res, 404, "Report not found.");
  }

  try {
    const doc = await Report.findById(id);
    if (!doc) {
      return sendError(res, 404, "Report not found.");
    }
    return sendSuccess(res, 200, doc.toSafeJSON());
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to load report.");
  }
}

// DELETE /api/reports/:id
async function deleteReport(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return sendError(res, 404, "Report not found.");
  }

  try {
    const deleted = await Report.findByIdAndDelete(id);
    if (!deleted) {
      return sendError(res, 404, "Report not found.");
    }
    return sendSuccess(res, 200, { message: "Report deleted." });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to delete report.");
  }
}

module.exports = {
  createResearch,
  streamResearch,
  listReports,
  getReport,
  deleteReport,
};
