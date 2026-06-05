# AGENTS.md

## Cursor Cloud specific instructions

### What this repo is

Single static web app (HTML/CSS/vanilla JS). No `package.json`, Docker, database, or build step. Question data lives in `questions.js`.

### Run the app (required for browser testing)

From repo root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` via `file://` can work for basic UI, but a local HTTP server is preferred (matches README).

Alternative: `npx --yes http-server -p 8000` (Node is available on the VM).

### External APIs (optional for UI-only work)

Voice (Deepgram) and AI chat (OpenAI) call third-party APIs from the browser using keys in `app.js` (`DEEPGRAM_API_KEY`, `OPENAI_API_KEY`). Placeholder keys allow full puzzle UI (start interview, hints, answers, next question) without those services. Full voice/AI features need valid keys set in `app.js` or a future env-based setup.

### Lint / test / build

There is no configured linter, test runner, or production build in this repository. Validation is manual: serve locally and exercise the interview flow in a browser.

### Gotchas

- **Next question**: The UI expects you to reveal the answer before advancing in normal use; the interview flow still loads the next puzzle once you use "Next Question".
- **No hot reload**: Edits to `app.js` / `index.html` require a browser refresh; restart the HTTP server only if you change the port or working directory.
