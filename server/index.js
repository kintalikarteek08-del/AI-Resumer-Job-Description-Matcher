require("dotenv").config();

const express = require("express");
const path = require("path");
const { analyzeResumeMatch } = require("./aiService");

const app = express();
const frontendPath = path.join(__dirname, "../client/dist");

function loadOptionalDb() {
  try {
    return require("./db");
  } catch (error) {
    // The database module is optional; errors inside an existing module still surface.
    if (error.code === "MODULE_NOT_FOUND" && error.message.includes("'./db'")) {
      return null;
    }

    throw error;
  }
}

const db = loadOptionalDb();

if (db && typeof db.connectDB === "function") {
  db.connectDB().catch((error) => {
    console.error("MongoDB initialization failed:", error);
  });
}

app.use(express.json());
if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendPath));
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/analyze", async (req, res) => {
  const { resumeText, jobDescription } = req.body || {};
  const trimmedResume = typeof resumeText === "string" ? resumeText.trim() : "";
  const trimmedJD =
    typeof jobDescription === "string" ? jobDescription.trim() : "";

  if (
    typeof resumeText !== "string" ||
    trimmedResume.length < 50 ||
    trimmedResume.length > 10000
  ) {
    return res.status(400).json({
      error: "resumeText must be a string between 50 and 10,000 characters after trimming.",
    });
  }

  if (
    typeof jobDescription !== "string" ||
    trimmedJD.length < 50 ||
    trimmedJD.length > 10000
  ) {
    return res.status(400).json({
      error:
        "jobDescription must be a string between 50 and 10,000 characters after trimming.",
    });
  }

  try {
    const result = await analyzeResumeMatch(trimmedResume, trimmedJD);

    if (
      db &&
      typeof db.saveAnalysis === "function" &&
      ((typeof db.isConnected === "function" && db.isConnected()) ||
        db.connection?.readyState === 1)
    ) {
      await db.saveAnalysis({
        resumeText: trimmedResume,
        jobDescription: trimmedJD,
        result,
      });
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Resume analysis failed:", error);
    return res.status(502).json({
      error: "Unable to analyze the resume right now. Please try again later.",
    });
  }
});

const port = process.env.PORT || 8080;
app.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${port}`);
});

module.exports = app;
