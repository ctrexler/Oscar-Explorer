# Oscars Explorer (AwardDB)

Lightweight, mobile-first single-page web app for browsing Academy Awards (Oscars) data from [AwardDB](https://awarddb.com) with tap-friendly, animated transitions.

## Features

- **Decade & Ceremony Rails**: Jump to any decade (1920s–2020s) and tap any of the 98 ceremonies (1929–2026).
- **Instant Filtering**: Filter by **Winners Only**, search films/people/categories in real time, or tap any category pill.
- **Smooth Animations**: Staggered card entrances and accordion-style tap-to-expand details (`prefers-reduced-motion` respected).
- **Direct Browser API + Caching**: AwardDB supports CORS, so the app fetches directly from `https://awarddb.com/api/v1` and caches ceremonies in memory.
