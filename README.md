# Oscars Explorer (AwardDB)

Lightweight, mobile-first single-page web app for browsing Academy Awards (Oscars) data from [AwardDB](https://awarddb.com) with tap-friendly, animated transitions.

## Features

- **Decade & Ceremony Rails**: Jump to any decade (1920s–2020s) and tap any of the 98 ceremonies (1929–2026).
- **Instant Filtering**: Filter by **Winners Only**, search films/people/categories in real time, or tap any category pill.
- **Smooth Animations**: Staggered card entrances and accordion-style tap-to-expand details (`prefers-reduced-motion` respected).
- **Direct Browser API + Caching**: AwardDB supports CORS, so the app fetches directly from `https://awarddb.com/api/v1` and caches ceremonies in memory.

## Deploying to GitHub Pages (`ctrexler.github.io`)

1. Create a new public GitHub repository (for example, `oscars-explorer`).
2. Push this folder to `main`:
   ```powershell
   git init
   git add .
   git commit -m "Initial Oscars Explorer app"
   git branch -M main
   git remote add origin https://github.com/ctrexler/oscars-explorer.git
   git push -u origin main
   ```
3. In your GitHub repo, go to **Settings → Pages → Build and deployment**:
   - **Source**: Deploy from a branch
   - **Branch**: `main` / `/ (root)`
4. Your app will be live at `https://ctrexler.github.io/oscars-explorer/`.
5. Open it on your phone, tap **API Key**, and paste your `awdb_...` key (stored locally in your browser so you don't expose it in public GitHub source code).
