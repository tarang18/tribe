# Contributing to TRIBE

Thanks for taking an interest in **TRIBE**!

## How to Contribute

1. Fork the repository and create a focused branch from `main`.
2. Install dependencies and run the local stack:
   ```bash
   npm install
   npm start     # REST API on http://localhost:5050
   npm run dev   # Frontend on http://localhost:5173
   ```
3. Keep changes clean, small, and aligned with the existing Sunrise Light / Night Ember design language.
4. Run verification before opening a pull request:
   ```bash
   npm test      # Must pass all unit & API lifecycle tests
   npm run build # Must build cleanly with zero errors
   ```
5. Open a pull request describing *what* changed, *why*, and screenshots for any UI change.

## Ground Rules

- Never commit secrets, `.env` files, keystores, `*.apk` / `*.aab` binaries, or runtime `data/accounts/` files.
- Keep user-facing wording simple and friendly — no unnecessary developer jargon in the app UI.
- Preserve offline-first persistence and `requireApkRedownload: false` for normal web/UI releases.
