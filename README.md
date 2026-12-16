# Oscar Explorer

A fast, mobile-first single-page Progressive Web App (PWA) for browsing nearly a century of Academy Awards (Oscars) history (1929–2026) and playing interactive Oscar Trivia.

Live at: https://ctrexler.github.io/Oscar-Explorer/

## Features

- **All 98 Competitive Oscars Ceremonies (1929–2026):** Pre-bundled in `oscars-data.json` for instant, offline-capable browsing with zero API key required for visitors.
- **Bottom-Docked 3-Wheel Picker:** Scrollable **Decades**, **Ceremony**, and **Category** wheels with an **▲ Expand / ▼ Collapse** tab, **Winners Only** checkbox, **Clear Selections**, and a dual **Years** range slider (`Custom` mode when selecting arbitrary year spans).
- **Smart Search & Autocomplete:** Type 3+ letters for instant **People**, **Movies**, and **Franchises** dropdown suggestions.
  - **Movie vs. Franchise Switching:** Jump cleanly between a single film (e.g., *Toy Story*) and its entire Oscar-nominated franchise (*Toy Story (Franchise)*).
  - **Person Search:** Displays **Personal Nominations** first, followed by **Credited Films** (other Oscar-nominated films they worked on, with their exact credit role underneath).
- **Interactive Cards:**
  - Shows clean movie titles (plus song titles for Song categories) or **Person + Movie + Character** for Acting/Directing.
  - Expanding a card shows `Winner: # • Nominated: #` and tappable category boxes + creative-lead person chips, with **← Back** navigation history.
  - Tapping a card's year/ceremony pill jumps directly to that ceremony and category.
- **Oscar Trivia Mode:** Accessible from the top-right **Menu**, featuring 6 question modes (*Pick the Winner*, *Guess the Year*, *Name the Creative*, *Most Nominations*, *TMDB Credit Match*, and *Fact or Fiction*), era & category filters, Sudden Death mode, and local high-score/streak tracking.
- **Light & Dark Themes:** Switchable from the top-right **Menu** and saved locally.
- **Installable PWA:** Includes a Web App Manifest, 192px/512px icons, and a Service Worker (`sw.js`) for Android Chrome installation and offline support.

## Credits & Acknowledgments

- **Academy Awards Data:** Sourced from [AwardDB](https://awarddb.com) (`awarddb.com/api/v1`).
- **Franchise Collections & Film Credits:** Enriched using [The Movie Database (TMDB)](https://www.themoviedb.org/) API.
- **Built with AI ("Vibe Coded"):** Created and iterated by **ctrexler** using **Google Antigravity** (AI coding assistant).
