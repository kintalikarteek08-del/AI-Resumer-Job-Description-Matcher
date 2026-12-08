const mongoose = require("mongoose");

const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const analysisSchema = new mongoose.Schema(
  {
    resumePreview: { type: String, required: true },
    jdPreview: { type: String, required: true },
    matchScore: { type: Number, min: 0, max: 100, required: true },
    matchingSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    improvedBullets: { type: [String], default: [] },
  },
  { timestamps: true }
);

const Analysis =
  mongoose.models.Analysis || mongoose.model("Analysis", analysisSchema);

function isConnected() {
  return mongoose.connection.readyState === 1;
}

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri || !uri.trim()) {
    console.info("MONGODB_URI is not set; MongoDB persistence is disabled.");
    return null;
  }

  try {
    await mongoose.connect(uri.trim());
    console.info("Connected to MongoDB.");
    return mongoose.connection;
  } catch (error) {
    console.error(
      "MongoDB connection failed; continuing without persistence:",
      error.message
    );
    return null;
  }
}

async function saveAnalysis(payload) {
  if (!isConnected()) {
    console.info("Skipping analysis persistence because MongoDB is not connected.");
    return null;
  }

  try {
    const result = payload.result || payload;
    const resumeText = payload.resumeText || payload.resumePreview;
    const jobDescription = payload.jobDescription || payload.jdPreview;

    if (
      typeof resumeText !== "string" ||
      typeof jobDescription !== "string" ||
      !result
    ) {
      throw new TypeError("Analysis payload is missing resume or job description text.");
    }

    return await Analysis.create({
      resumePreview: resumeText.slice(0, 500),
      jdPreview: jobDescription.slice(0, 500),
      matchScore: result.matchScore,
      matchingSkills: result.matchingSkills,
      missingSkills: result.missingSkills,
      improvedBullets: result.improvedBullets,
    });
  } catch (error) {
    console.error("Failed to save resume analysis:", error.message);
    return null;
  }
}

async function getRecentAnalyses(limit = 5) {
  if (!isConnected()) {
    console.info("Cannot retrieve recent analyses because MongoDB is not connected.");
    return [];
  }

  const numericLimit = Number(limit);
  if (!Number.isFinite(numericLimit) || numericLimit < 0) {
    throw new RangeError("limit must be a non-negative number.");
  }

  const safeLimit = Math.floor(numericLimit);
  if (safeLimit === 0) {
    return [];
  }

  try {
    return await Analysis.find({})
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean();
  } catch (error) {
    console.error("Failed to retrieve recent analyses:", error.message);
    return [];
  }
}

module.exports = {
  Analysis,
  connectDB,
  getRecentAnalyses,
  isConnected,
  saveAnalysis,
};
