const express = require("express");
const {
  createResearch,
  streamResearch,
  listReports,
  getReport,
  deleteReport,
} = require("../controllers/researchController");

const router = express.Router();

router.post("/research", createResearch);
router.post("/research/stream", streamResearch);
router.get("/reports", listReports);
router.get("/reports/:id", getReport);
router.delete("/reports/:id", deleteReport);

module.exports = router;
