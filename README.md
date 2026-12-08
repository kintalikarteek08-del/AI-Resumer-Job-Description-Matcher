# Rolewise

Rolewise compares resume text with a target job description and returns a match score, shared skills, potential skill gaps, and tailored resume bullet suggestions. The interface is built with React and Vite; an Express server calls Google Gemini for the analysis and can optionally save a short analysis record to MongoDB.

## Requirements

- Node.js 20 or later
- npm
- A Google Gemini API key
- (Optional) a MongoDB connection string for saving analyses
- (Optional) Docker for containerized deployment

## Getting started

1. Install the server dependencies from the project root and the client dependencies:

   ```sh
   npm ci
   npm ci --prefix client
   ```

2. Create a local environment file from the example:

   ```sh
   cp .env.example .env
   ```

   Set `GEMINI_API_KEY` in `.env`. `MONGODB_URI` is optional; without it, analysis still works but is not saved. `PORT` defaults to `8080`.

3. Start the API server:

   ```sh
   npm start
   ```

4. In a second terminal, start the Vite development server:

   ```sh
   npm run dev --prefix client
   ```

   Open the local URL printed by Vite. Its `/api` requests are proxied to the server on `http://localhost:8080`.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes, for analysis | API key used by the server to call Google Gemini. |
| `MONGODB_URI` | No | MongoDB connection string. When configured and connected, the server saves analysis results and up to 500 characters of each input text. |
| `PORT` | No | Server port; defaults to `8080`. |

Keep secrets in your local `.env` file and do not commit them. The repository's `.gitignore` excludes `.env`.

## Usage and API

Paste a resume and a job description into the app and select **Analyze Match**. Each input must contain between 50 and 10,000 characters after trimming.

- `GET /api/health` returns `{ "status": "ok" }`.
- `POST /api/analyze` accepts JSON with `resumeText` and `jobDescription` strings. It returns a JSON result containing `matchScore` (0–100), `matchingSkills`, `missingSkills`, and `improvedBullets`.

The inputs are sent to Google Gemini to generate the analysis. Avoid submitting sensitive personal information unless you are comfortable with the applicable service and data-handling policies.

## Build and run in production

Build the client and check the server JavaScript:

```sh
npm run build
```

Set `NODE_ENV=production` when starting the server so it also serves the built client from `client/dist`. For example:

```sh
# macOS/Linux
NODE_ENV=production npm start

# PowerShell
$env:NODE_ENV = "production"; npm start
```

Alternatively, build and run the Docker image:

```sh
docker build -t rolewise .
docker run --rm -p 8080:8080 --env-file .env rolewise
```

Then open `http://localhost:8080`.

## Project structure

```text
client/       React and Vite frontend
server/       Express API, Gemini integration, and optional MongoDB persistence
Dockerfile    Multi-stage production image
```
