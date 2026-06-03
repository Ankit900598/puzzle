# Install on your phone

## Live app

**https://ankit900598.github.io/puzzle/**

(After GitHub Pages deploy finishes — usually 1–3 minutes after push to `main`.)

## First-time setup on phone

1. Open the link in **Chrome** (Android) or **Safari** (iPhone).
2. Tap **⚙️ Settings** (top right) and paste your **OpenAI** and **Deepgram** keys → **Save**.
3. Start an interview.

## Install like an app

### Android (Chrome)

1. Open the site.
2. Menu (⋮) → **Install app** or **Add to Home screen**.
3. Open from home screen — full screen, works offline for puzzles.

### iPhone (Safari)

1. Open the site in Safari (not Chrome).
2. **Share** → **Add to Home Screen** → Add.
3. Open from home screen.

## Local test

```bash
python -m http.server 8000
```

Open http://localhost:8000

## API keys

- **Deployed site:** use ⚙️ Settings (stored in browser only).
- **Development:** optional `app_local.js` (gitignored).
