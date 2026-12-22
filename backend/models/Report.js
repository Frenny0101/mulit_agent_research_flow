const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    search_result: {
      type: String,
      default: "",
    },
    scrape_result: {
      type: String,
      default: "",
    },
    report: {
      type: String,
      default: "",
    },
    feedback: {
      type: String,
      default: "",
    },
    created_at: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  {
    collection: "research_reports",
    versionKey: false,
  }
);

reportSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    topic: this.topic || "",
    search_result: this.search_result || "",
    scrape_result: this.scrape_result || "",
    report: this.report || "",
    feedback: this.feedback || "",
    created_at: this.created_at || "",
  };
};

module.exports = mongoose.model("Report", reportSchema);
