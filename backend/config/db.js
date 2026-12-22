const mongoose = require("mongoose");

async function connectDB() {
  const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017";
  const dbName = process.env.MONGO_DB_NAME || "multi_agent_db";

  await mongoose.connect(mongoUri, { dbName });
  console.log(`MongoDB connected (database: ${dbName})`);
}

module.exports = connectDB;
