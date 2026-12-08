import { useRef, useState } from "react";
import "./App.css";

const MAX_LENGTH = 10000;
const MIN_LENGTH = 50;

function CharacterCount({ value, id }) {
  return (
    <span id={id} className="character-count">
      {value.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()}
    </span>
  );
}

function SkillCard({ title, description, items, variant }) {
  return (
    <section className={`result-card skill-card ${variant}`}>
      <div className="result-card-heading">
        <span className="result-icon" aria-hidden="true">
          {variant === "matching" ? "✓" : "↗"}
        </span>
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>
      {items.length > 0 ? (
        <ul className="skill-list">
          {items.slice(0, 3).map((skill, index) => (
            <li key={`${skill}-${index}`}>{skill}</li>
          ))}
        </ul>
      ) : (
        <p className="empty-list">No items to show.</p>
      )}
    </section>
  );
}

function App() {
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const requestInFlight = useRef(false);

  function updateText(setValue, value) {
    setValue(value);
    setError("");
    setResult(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (requestInFlight.current) return;

    const trimmedResume = resumeText.trim();
    const trimmedJobDescription = jobDescription.trim();

    if (!trimmedResume || !trimmedJobDescription) {
      setError("Add both your resume and the target job description.");
      return;
    }

    if (resumeText.length > MAX_LENGTH || jobDescription.length > MAX_LENGTH) {
      setError("Each text field must be no longer than 10,000 characters.");
      return;
    }

    if (
      trimmedResume.length < MIN_LENGTH ||
      trimmedJobDescription.length < MIN_LENGTH
    ) {
      setError("Both text fields must contain at least 50 non-whitespace characters.");
      return;
    }

    requestInFlight.current = true;
    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: trimmedResume,
          jobDescription: trimmedJobDescription,
        }),
      });

      let responseData;
      try {
        responseData = await response.json();
      } catch {
        throw new Error("The server returned an unreadable response. Please try again.");
      }

      if (!response.ok) {
        throw new Error(
          responseData?.error || "Analysis failed. Please try again."
        );
      }

      setResult(responseData);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to complete the analysis. Please try again."
      );
    } finally {
      requestInFlight.current = false;
      setIsLoading(false);
    }
  }

  const score =
    typeof result?.matchScore === "number" &&
    Number.isFinite(result.matchScore)
      ? Math.max(0, Math.min(100, Math.round(result.matchScore)))
      : null;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Rolewise home">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span>rolewise</span>
        </a>
        <span className="topbar-note">
          <span className="status-dot" aria-hidden="true" />
          Resume insights, made clear
        </span>
      </header>

      <section className="hero">
        <p className="eyebrow">
          <span aria-hidden="true">✳</span> YOUR NEXT ROLE, IN FOCUS
        </p>
        <h1>Make your experience<br className="desktop-break" /> match the opportunity.</h1>
        <p className="hero-copy">
          Compare your resume with a job description and get focused, practical
          suggestions for your next application.
        </p>
      </section>

      <form className="analysis-form" onSubmit={handleSubmit} noValidate>
        <div className="input-grid">
          <div className="input-card">
            <div className="field-heading">
              <label htmlFor="resumeText">
                <span className="field-number">01</span>
                Resume Text
              </label>
              <CharacterCount value={resumeText} id="resumeCount" />
            </div>
            <textarea
              id="resumeText"
              name="resumeText"
              value={resumeText}
              onChange={(event) =>
                updateText(setResumeText, event.target.value)
              }
              placeholder="Paste your resume here — include your experience, skills, and achievements."
              maxLength={MAX_LENGTH}
              aria-describedby="resumeHint resumeCount"
              spellCheck="false"
            />
            <p className="field-hint" id="resumeHint">
              Include your work history, skills, and accomplishments.
            </p>
          </div>

          <div className="input-card">
            <div className="field-heading">
              <label htmlFor="jobDescription">
                <span className="field-number">02</span>
                Target Job Description
              </label>
              <CharacterCount value={jobDescription} id="jobCount" />
            </div>
            <textarea
              id="jobDescription"
              name="jobDescription"
              value={jobDescription}
              onChange={(event) =>
                updateText(setJobDescription, event.target.value)
              }
              placeholder="Paste the role description you want to compare against."
              maxLength={MAX_LENGTH}
              aria-describedby="jobHint jobCount"
              spellCheck="false"
            />
            <p className="field-hint" id="jobHint">
              Add the full listing for a more useful comparison.
            </p>
          </div>
        </div>

        <div className="form-actions">
          <p className="input-guidance">
            Both fields need at least 50 characters.
          </p>
          <button
            id="analyzeBtn"
            className="analyze-button"
            type="submit"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Analyzing…
              </>
            ) : (
              <>
                Analyze Match <span aria-hidden="true">↗</span>
              </>
            )}
          </button>
        </div>
        <div
          id="errorBox"
          className="error-box"
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      </form>

      {result ? (
        <section className="results-section" aria-labelledby="resultsTitle">
          <div className="results-heading">
            <div>
              <p className="eyebrow">YOUR MATCH REPORT</p>
              <h2 id="resultsTitle">A good place to start.</h2>
            </div>
            <span className="report-label">PERSONALIZED INSIGHTS</span>
          </div>

          <div className="results-grid">
            <section className="result-card score-card">
              <div>
                <p className="card-overline">OVERALL ALIGNMENT</p>
                <h3>Match Score</h3>
                <p className="score-description">
                  How closely your experience aligns with this role.
                </p>
              </div>
              <div
                className="score-ring"
                style={{ "--score": `${score ?? 0}%` }}
                aria-label={
                  score === null ? "Match score unavailable" : `${score}% match`
                }
              >
                <span>{score === null ? "—" : `${score}%`}</span>
              </div>
            </section>

            <SkillCard
              title="Top Matching Skills"
              description="Strengths that show up in both."
              items={Array.isArray(result.matchingSkills) ? result.matchingSkills : []}
              variant="matching"
            />

            <SkillCard
              title="Missing Skills / Gaps"
              description="Areas to address or strengthen."
              items={Array.isArray(result.missingSkills) ? result.missingSkills : []}
              variant="gaps"
            />

            <section className="result-card bullets-card">
              <div className="result-card-heading">
                <span className="result-icon bullet-icon" aria-hidden="true">
                  ↗
                </span>
                <div>
                  <h3>Improved Resume Bullets</h3>
                  <p>Role-tailored ways to frame your experience.</p>
                </div>
              </div>
              {Array.isArray(result.improvedBullets) &&
              result.improvedBullets.length > 0 ? (
                <ol className="bullet-list">
                  {result.improvedBullets.slice(0, 3).map((bullet, index) => (
                    <li key={`${bullet}-${index}`}>
                      <span className="bullet-index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty-list">No bullet suggestions were returned.</p>
              )}
            </section>
          </div>
        </section>
      ) : (
        <section className="results-placeholder" aria-live="polite">
          <span className="placeholder-spark" aria-hidden="true">
            ✳
          </span>
          <p>Your match report will appear here</p>
          <span>Skills, gaps, and tailored bullet suggestions — all in one place.</span>
        </section>
      )}

      <footer className="footer">
        <span>ROLEWISE <span aria-hidden="true">·</span> CAREER TOOLS</span>
        <span>Make your next move with intention.</span>
      </footer>
    </main>
  );
}

export default App;
