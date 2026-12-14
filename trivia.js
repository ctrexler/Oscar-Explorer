const TRIVIA_STATS_KEY = "oscars_trivia_stats";

const ERA_PRESETS = [
  { id: "all", label: "All Time", min: 1929, max: 2026 },
  { id: "modern", label: "2000s–2020s", min: 2000, max: 2026 },
  { id: "retro", label: "80s–90s", min: 1980, max: 1999 },
  { id: "classic", label: "Classic (1929–1979)", min: 1929, max: 1979 },
];

const CATEGORY_FOCUSES = [
  { id: "all", label: "All Categories" },
  { id: "big5", label: "Big 5" },
  { id: "acting", label: "Acting Only" },
  { id: "craft", label: "Music & Craft" },
];

const MODES = [
  { id: "pick_winner", label: "Pick the Winner" },
  { id: "guess_year", label: "Guess the Year" },
  { id: "name_creative", label: "Name the Creative" },
  { id: "most_noms", label: "Most Nominations" },
  { id: "credit_match", label: "TMDB Credit Match" },
  { id: "true_false", label: "Fact or Fiction" },
];

const LENGTH_OPTIONS = [
  { id: "5", label: "5 Questions", count: 5 },
  { id: "10", label: "10 Questions", count: 10 },
  { id: "20", label: "20 Questions", count: 20 },
  { id: "endless", label: "Sudden Death", count: Infinity },
];

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function matchesFocus(categoryName, focusId) {
  if (focusId === "all") return true;
  if (focusId === "big5") {
    return /^(best picture|directing|actor in a leading role|actress in a leading role|writing)/i.test(
      categoryName
    );
  }
  if (focusId === "acting") {
    return /\b(actor|actress|performer)\b/i.test(categoryName);
  }
  if (focusId === "craft") {
    return /\b(music|score|song|cinematography|editing|visual effects|sound|costume|production design|art direction|makeup)\b/i.test(
      categoryName
    );
  }
  return true;
}

function loadStats() {
  try {
    const raw = localStorage.getItem(TRIVIA_STATS_KEY);
    return raw ? JSON.parse(raw) : { bestScore: 0, bestStreak: 0, gamesPlayed: 0 };
  } catch {
    return { bestScore: 0, bestStreak: 0, gamesPlayed: 0 };
  }
}

function saveStats(stats) {
  try {
    localStorage.setItem(TRIVIA_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function createTriviaController({ container, getCeremonies, getFilmCreditsMap }) {
  const triviaState = {
    screen: "setup", // "setup" | "play" | "summary"
    selectedModes: new Set(MODES.map((m) => m.id)),
    eraId: "all",
    yearMin: 1929,
    yearMax: 2026,
    focusId: "all",
    lengthId: "10",
    questions: [],
    currentIndex: 0,
    score: 0,
    streak: 0,
    sessionBestStreak: 0,
    answered: false,
    selectedAnswerIndex: null,
    history: [],
    stats: loadStats(),
  };

  function getPool() {
    const ceremonies = getCeremonies().filter(
      (c) => c.year >= triviaState.yearMin && c.year <= triviaState.yearMax
    );
    const items = [];
    for (const c of ceremonies) {
      for (const g of c.results || []) {
        if (!matchesFocus(g.category, triviaState.focusId)) continue;
        const winners = (g.entries || []).filter((e) => e.winner);
        if (!winners.length) continue;
        items.push({
          ceremony: c,
          category: g.category,
          entries: g.entries || [],
          winners,
        });
      }
    }
    return { ceremonies, items };
  }

  function buildQuestion(mode, pool) {
    const { ceremonies, items } = pool;
    if (!items.length) return null;

    if (mode === "pick_winner") {
      const candidates = items.filter((it) => it.entries.length >= 2 && it.winners.length === 1);
      if (!candidates.length) return null;
      const chosen = pickRandom(candidates);
      const options = shuffle(chosen.entries).slice(0, 6);
      if (!options.some((o) => o.winner)) {
        options[0] = chosen.winners[0];
      }
      const finalOpts = shuffle(options);
      const correctIdx = finalOpts.findIndex((o) => o.winner);
      const winner = finalOpts[correctIdx];
      const noms = winner.relatedCategories?.length || 1;
      const wins = winner.relatedCategories?.filter((r) => r.winner).length || 1;
      return {
        modeLabel: "Pick the Winner",
        badge: `${chosen.ceremony.label} • ${chosen.category}`,
        prompt: `Who won ${chosen.category} at the ${chosen.ceremony.label}?`,
        choices: finalOpts.map((o) => ({
          title: o.title,
          sub: o.subtitle || (o.people?.length && !o.subtitle ? o.people.join(", ") : ""),
        })),
        correctIndex: correctIdx,
        fact: winner.workTitle
          ? `${winner.workTitle} won ${wins} of ${noms} Oscar nomination${noms === 1 ? "" : "s"} that night.`
          : `${winner.title} took home the trophy in ${chosen.category}.`,
      };
    }

    if (mode === "guess_year") {
      const chosen = pickRandom(items);
      const winner = chosen.winners[0];
      const correctYear = chosen.ceremony.year;
      const validYears = [...new Set(ceremonies.map((c) => c.year))].filter((y) => y !== correctYear);
      if (validYears.length < 3) return null;
      const nearby = validYears.sort((a, b) => Math.abs(a - correctYear) - Math.abs(b - correctYear));
      const decoys = shuffle(nearby.slice(0, Math.min(12, nearby.length))).slice(0, 3);
      const yearOpts = shuffle([correctYear, ...decoys]);
      return {
        modeLabel: "Guess the Year",
        badge: chosen.category,
        prompt: `Which Oscar year did "${winner.title}" win ${chosen.category}?`,
        choices: yearOpts.map((y) => ({ title: String(y), sub: "" })),
        correctIndex: yearOpts.indexOf(correctYear),
        fact: `${winner.title} won ${chosen.category} at the ${chosen.ceremony.label}.`,
      };
    }

    if (mode === "name_creative") {
      const creativeItems = items.filter(
        (it) =>
          /\b(actor|actress|directing|director|writing|screenplay|music|score|song|cinematography)\b/i.test(
            it.category
          ) &&
          it.winners[0]?.workTitle &&
          it.winners[0]?.people?.length
      );
      if (!creativeItems.length) return null;
      const chosen = pickRandom(creativeItems);
      const winner = chosen.winners[0];
      const correctPerson = winner.people[0];

      const decoyPeople = new Set();
      for (const e of chosen.entries) {
        for (const p of e.people || []) {
          if (p !== correctPerson) decoyPeople.add(p);
        }
      }
      let attempts = 0;
      while (decoyPeople.size < 3 && attempts < 40) {
        attempts++;
        const other = pickRandom(creativeItems);
        for (const p of other.winners[0]?.people || []) {
          if (p !== correctPerson) decoyPeople.add(p);
        }
      }
      if (decoyPeople.size < 3) return null;
      const opts = shuffle([correctPerson, ...shuffle([...decoyPeople]).slice(0, 3)]);
      return {
        modeLabel: "Name the Creative",
        badge: `${chosen.ceremony.label} • ${chosen.category}`,
        prompt: `Who won ${chosen.category} for "${winner.workTitle}"?`,
        choices: opts.map((p) => ({ title: p, sub: "" })),
        correctIndex: opts.indexOf(correctPerson),
        fact: `${correctPerson} won ${chosen.category} for ${winner.workTitle} (${chosen.ceremony.year}).`,
      };
    }

    if (mode === "most_noms") {
      const validCeremonies = ceremonies.filter((c) => {
        const bp = (c.results || []).find((g) => g.category === "Best Picture") || c.results?.[0];
        return bp && bp.entries.length >= 4;
      });
      if (!validCeremonies.length) return null;
      const c = pickRandom(validCeremonies);
      const filmsMap = new Map();
      for (const g of c.results || []) {
        for (const e of g.entries || []) {
          if (e.workTitle && e.relatedCategories?.length && !filmsMap.has(e.workTitle)) {
            filmsMap.set(e.workTitle, {
              title: e.workTitle,
              noms: e.relatedCategories.length,
              wins: e.relatedCategories.filter((r) => r.winner).length,
            });
          }
        }
      }
      const filmList = [...filmsMap.values()].sort((a, b) => b.noms - a.noms);
      if (filmList.length < 4 || filmList[0].noms === filmList[1].noms) return null;
      const topFilm = filmList[0];
      const decoys = shuffle(filmList.slice(1).filter((f) => f.noms < topFilm.noms)).slice(0, 3);
      if (decoys.length < 3) return null;
      const opts = shuffle([topFilm, ...decoys]);
      return {
        modeLabel: "Most Nominations",
        badge: `${c.label} • Big Night`,
        prompt: `Which film led the ${c.label} with the most Oscar nominations?`,
        choices: opts.map((f) => ({ title: f.title, sub: "" })),
        correctIndex: opts.indexOf(topFilm),
        fact: `${topFilm.title} led with ${topFilm.noms} nominations and won ${topFilm.wins}.`,
      };
    }

    if (mode === "credit_match") {
      const creditsMap = getFilmCreditsMap();
      if (!creditsMap || creditsMap.size === 0) return null;

      const eraFilms = new Set();
      for (const it of items) {
        for (const e of it.entries) {
          if (e.workTitle) eraFilms.add(e.workTitle);
        }
      }
      const eraFilmList = [...eraFilms].filter((f) => creditsMap.has(f));
      if (eraFilmList.length < 4) return null;

      for (let tries = 0; tries < 25; tries++) {
        const sampleFilm = pickRandom(eraFilmList);
        const creds = creditsMap.get(sampleFilm) || [];
        if (!creds.length) continue;
        const person = pickRandom(creds);
        const nonMatches = eraFilmList.filter((f) => {
          const fc = creditsMap.get(f) || [];
          return !fc.some((entry) => entry.nameLower === person.nameLower);
        });
        if (nonMatches.length < 3) continue;
        const decoys = shuffle(nonMatches).slice(0, 3);
        const opts = shuffle([sampleFilm, ...decoys]);
        return {
          modeLabel: "TMDB Credit Match",
          badge: `${triviaState.yearMin}–${triviaState.yearMax}`,
          prompt: `Which of these Oscar-nominated films did ${person.name} work on?`,
          choices: opts.map((f) => ({ title: f, sub: "" })),
          correctIndex: opts.indexOf(sampleFilm),
          fact: `${person.name} was credited as ${person.role || "Cast/Crew"} on ${sampleFilm}.`,
        };
      }
      return null;
    }

    if (mode === "true_false") {
      const candidates = items.filter((it) => it.entries.length >= 2);
      if (!candidates.length) return null;
      const chosen = pickRandom(candidates);
      const isTrue = Math.random() < 0.5;
      const target = isTrue
        ? chosen.winners[0]
        : pickRandom(chosen.entries.filter((e) => !e.winner)) || chosen.winners[0];
      const actuallyWon = Boolean(target.winner);
      return {
        modeLabel: "Fact or Fiction",
        badge: `${chosen.ceremony.label} • ${chosen.category}`,
        prompt: `True or False: "${target.title}" won ${chosen.category} at the ${chosen.ceremony.label}.`,
        choices: [
          { title: "True", sub: "" },
          { title: "False", sub: "" },
        ],
        correctIndex: actuallyWon ? 0 : 1,
        fact: actuallyWon
          ? `True! ${target.title} won ${chosen.category} in ${chosen.ceremony.year}.`
          : `False! ${target.title} was nominated, while ${chosen.winners[0].title} won.`,
      };
    }

    return null;
  }

  function generateNextQuestion(pool) {
    const enabledModes = [...triviaState.selectedModes];
    for (let i = 0; i < 30; i++) {
      const mode = pickRandom(enabledModes);
      const q = buildQuestion(mode, pool);
      if (q) return q;
    }
    return null;
  }

  function startQuiz() {
    const pool = getPool();
    const lenOpt = LENGTH_OPTIONS.find((l) => l.id === triviaState.lengthId) || LENGTH_OPTIONS[1];
    const targetCount = Number.isFinite(lenOpt.count) ? lenOpt.count : 1;

    const questions = [];
    for (let i = 0; i < targetCount; i++) {
      const q = generateNextQuestion(pool);
      if (q) questions.push(q);
    }

    if (!questions.length) {
      container.innerHTML = `
        <div class="status-box">
          Not enough matching questions for that combination of modes/years/categories. Try widening your era or modes!
          <div style="margin-top:12px;">
            <button type="button" class="btn btn-primary" id="trivia-back-setup">Back to Setup</button>
          </div>
        </div>
      `;
      container.querySelector("#trivia-back-setup")?.addEventListener("click", () => {
        triviaState.screen = "setup";
        render();
      });
      return;
    }

    triviaState.screen = "play";
    triviaState.questions = questions;
    triviaState.currentIndex = 0;
    triviaState.score = 0;
    triviaState.streak = 0;
    triviaState.sessionBestStreak = 0;
    triviaState.answered = false;
    triviaState.selectedAnswerIndex = null;
    triviaState.history = [];
    render();
  }

  function handleAnswer(idx) {
    if (triviaState.answered) return;
    const q = triviaState.questions[triviaState.currentIndex];
    const isCorrect = idx === q.correctIndex;

    triviaState.answered = true;
    triviaState.selectedAnswerIndex = idx;

    if (isCorrect) {
      triviaState.score += 1;
      triviaState.streak += 1;
      if (triviaState.streak > triviaState.sessionBestStreak) {
        triviaState.sessionBestStreak = triviaState.streak;
      }
    } else {
      triviaState.streak = 0;
    }

    triviaState.history.push({
      prompt: q.prompt,
      picked: q.choices[idx].title,
      correct: q.choices[q.correctIndex].title,
      isCorrect,
      fact: q.fact,
    });

    render();
  }

  function advanceQuestion() {
    const isEndless = triviaState.lengthId === "endless";
    const lastCorrect = triviaState.history[triviaState.history.length - 1]?.isCorrect;

    if (isEndless) {
      if (!lastCorrect) {
        finishQuiz();
        return;
      }
      const nextQ = generateNextQuestion(getPool());
      if (!nextQ) {
        finishQuiz();
        return;
      }
      triviaState.questions.push(nextQ);
      triviaState.currentIndex += 1;
      triviaState.answered = false;
      triviaState.selectedAnswerIndex = null;
      render();
      return;
    }

    if (triviaState.currentIndex + 1 >= triviaState.questions.length) {
      finishQuiz();
    } else {
      triviaState.currentIndex += 1;
      triviaState.answered = false;
      triviaState.selectedAnswerIndex = null;
      render();
    }
  }

  function finishQuiz() {
    triviaState.screen = "summary";
    const stats = triviaState.stats;
    stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
    if (triviaState.score > (stats.bestScore || 0)) {
      stats.bestScore = triviaState.score;
    }
    if (triviaState.sessionBestStreak > (stats.bestStreak || 0)) {
      stats.bestStreak = triviaState.sessionBestStreak;
    }
    saveStats(stats);
    render();
  }

  function renderSetup() {
    const { stats } = triviaState;
    container.innerHTML = `
      <div class="trivia-setup-card">
        <div class="trivia-hero">
          <h2>Oscars Trivia</h2>
          <p class="subtitle">Test your Academy Awards knowledge across 98 ceremonies</p>
        </div>

        <div class="trivia-stats-row">
          <div class="trivia-stat">
            <span class="trivia-stat-val">${stats.bestScore || 0}</span>
            <span class="trivia-stat-lbl">Best Score</span>
          </div>
          <div class="trivia-stat">
            <span class="trivia-stat-val">🔥 ${stats.bestStreak || 0}</span>
            <span class="trivia-stat-lbl">Best Streak</span>
          </div>
          <div class="trivia-stat">
            <span class="trivia-stat-val">${stats.gamesPlayed || 0}</span>
            <span class="trivia-stat-lbl">Games</span>
          </div>
        </div>

        <div class="trivia-group">
          <div class="rail-header">
            <span class="rail-title">Question Modes</span>
            <button type="button" class="trivia-mini-link" id="trivia-all-modes">
              ${triviaState.selectedModes.size === MODES.length ? "Pick Winner Only" : "Select All"}
            </button>
          </div>
          <div class="trivia-grid">
            ${MODES.map(
              (m) => `
                <button
                  type="button"
                  class="pill${triviaState.selectedModes.has(m.id) ? " active" : ""}"
                  data-mode="${m.id}"
                >${m.label}</button>
              `
            ).join("")}
          </div>
        </div>

        <div class="trivia-group">
          <div class="rail-header">
            <span class="rail-title">Era</span>
            <span class="range-readout">${triviaState.yearMin} – ${triviaState.yearMax}</span>
          </div>
          <div class="trivia-grid">
            ${ERA_PRESETS.map(
              (e) => `
                <button
                  type="button"
                  class="pill${triviaState.eraId === e.id ? " active" : ""}"
                  data-era="${e.id}"
                >${e.label}</button>
              `
            ).join("")}
          </div>
        </div>

        <div class="trivia-group">
          <div class="rail-header">
            <span class="rail-title">Category Focus</span>
          </div>
          <div class="trivia-grid">
            ${CATEGORY_FOCUSES.map(
              (f) => `
                <button
                  type="button"
                  class="pill${triviaState.focusId === f.id ? " active" : ""}"
                  data-focus="${f.id}"
                >${f.label}</button>
              `
            ).join("")}
          </div>
        </div>

        <div class="trivia-group">
          <div class="rail-header">
            <span class="rail-title">Quiz Length</span>
          </div>
          <div class="trivia-grid">
            ${LENGTH_OPTIONS.map(
              (l) => `
                <button
                  type="button"
                  class="pill${triviaState.lengthId === l.id ? " active" : ""}"
                  data-length="${l.id}"
                >${l.label}</button>
              `
            ).join("")}
          </div>
        </div>

        <button type="button" id="trivia-start-btn" class="trivia-start-btn">
          Start Trivia Quiz ★
        </button>
      </div>
    `;

    container.querySelector("#trivia-all-modes")?.addEventListener("click", () => {
      if (triviaState.selectedModes.size === MODES.length) {
        triviaState.selectedModes = new Set(["pick_winner"]);
      } else {
        triviaState.selectedModes = new Set(MODES.map((m) => m.id));
      }
      render();
    });

    for (const btn of container.querySelectorAll("[data-mode]")) {
      btn.addEventListener("click", () => {
        const id = btn.dataset.mode;
        if (triviaState.selectedModes.has(id)) {
          if (triviaState.selectedModes.size > 1) triviaState.selectedModes.delete(id);
        } else {
          triviaState.selectedModes.add(id);
        }
        render();
      });
    }

    for (const btn of container.querySelectorAll("[data-era]")) {
      btn.addEventListener("click", () => {
        const preset = ERA_PRESETS.find((e) => e.id === btn.dataset.era);
        if (preset) {
          triviaState.eraId = preset.id;
          triviaState.yearMin = preset.min;
          triviaState.yearMax = preset.max;
          render();
        }
      });
    }

    for (const btn of container.querySelectorAll("[data-focus]")) {
      btn.addEventListener("click", () => {
        triviaState.focusId = btn.dataset.focus;
        render();
      });
    }

    for (const btn of container.querySelectorAll("[data-length]")) {
      btn.addEventListener("click", () => {
        triviaState.lengthId = btn.dataset.length;
        render();
      });
    }

    container.querySelector("#trivia-start-btn")?.addEventListener("click", startQuiz);
  }

  function renderPlay() {
    const q = triviaState.questions[triviaState.currentIndex];
    const isEndless = triviaState.lengthId === "endless";
    const total = triviaState.questions.length;
    const pct = isEndless ? 100 : Math.round(((triviaState.currentIndex + (triviaState.answered ? 1 : 0)) / total) * 100);

    container.innerHTML = `
      <div class="trivia-play">
        <div class="trivia-hud">
          <span class="trivia-hud-item">
            ${isEndless ? `Question ${triviaState.currentIndex + 1}` : `Question ${triviaState.currentIndex + 1} / ${total}`}
          </span>
          <div class="trivia-hud-right">
            <span class="trivia-pill-stat">Score: ${triviaState.score}</span>
            <span class="trivia-pill-stat">🔥 ${triviaState.streak}</span>
          </div>
        </div>

        <div class="trivia-progress-track">
          <div class="trivia-progress-fill" style="width:${pct}%"></div>
        </div>

        <div class="trivia-question-card">
          <div class="card-eyebrow">
            <span class="card-year">${escapeHtml(q.badge)}</span>
            <span class="badge">${escapeHtml(q.modeLabel)}</span>
          </div>
          <h2 class="trivia-prompt">${escapeHtml(q.prompt)}</h2>
        </div>

        <div class="trivia-options">
          ${q.choices
            .map((c, idx) => {
              let cls = "trivia-option";
              if (triviaState.answered) {
                if (idx === q.correctIndex) cls += " correct";
                else if (idx === triviaState.selectedAnswerIndex) cls += " wrong";
                else cls += " dimmed";
              }
              return `
                <button type="button" class="${cls}" data-choice="${idx}" ${triviaState.answered ? "disabled" : ""}>
                  <div class="trivia-option-title">${escapeHtml(c.title)}</div>
                  ${c.sub ? `<div class="trivia-option-sub">${escapeHtml(c.sub)}</div>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>

        ${
          triviaState.answered
            ? `
              <div class="trivia-feedback">
                <p class="trivia-fact">${escapeHtml(q.fact)}</p>
                <button type="button" id="trivia-next-btn" class="trivia-start-btn">
                  ${
                    isEndless && triviaState.selectedAnswerIndex !== q.correctIndex
                      ? "See Final Score →"
                      : !isEndless && triviaState.currentIndex + 1 >= total
                        ? "See Results →"
                        : "Next Question →"
                  }
                </button>
              </div>
            `
            : ""
        }
      </div>
    `;

    for (const btn of container.querySelectorAll("[data-choice]")) {
      btn.addEventListener("click", () => handleAnswer(Number(btn.dataset.choice)));
    }
    container.querySelector("#trivia-next-btn")?.addEventListener("click", advanceQuestion);
  }

  function renderSummary() {
    const total = triviaState.history.length;
    const acc = total ? Math.round((triviaState.score / total) * 100) : 0;

    container.innerHTML = `
      <div class="trivia-summary-card">
        <div class="trivia-hero">
          <span class="card-year">Quiz Complete</span>
          <h2 class="trivia-final-score">${triviaState.score} / ${total}</h2>
          <p class="subtitle">${acc}% Accuracy • Best Streak: 🔥 ${triviaState.sessionBestStreak}</p>
        </div>

        <div class="sheet-actions">
          <button type="button" id="trivia-change-setup" class="btn btn-ghost">Change Setup</button>
          <button type="button" id="trivia-play-again" class="btn btn-primary">Play Again ★</button>
        </div>

        <div class="trivia-review-list">
          <div class="rail-header"><span class="rail-title">Review Answers</span></div>
          ${triviaState.history
            .map(
              (h) => `
                <div class="trivia-review-item ${h.isCorrect ? "correct" : "wrong"}">
                  <div class="trivia-review-q">${escapeHtml(h.prompt)}</div>
                  <div class="trivia-review-a">
                    ${
                      h.isCorrect
                        ? `✓ ${escapeHtml(h.correct)}`
                        : `✗ You picked: ${escapeHtml(h.picked)} • Answer: ${escapeHtml(h.correct)}`
                    }
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    `;

    container.querySelector("#trivia-play-again")?.addEventListener("click", startQuiz);
    container.querySelector("#trivia-change-setup")?.addEventListener("click", () => {
      triviaState.screen = "setup";
      render();
    });
  }

  function render() {
    if (triviaState.screen === "setup") renderSetup();
    else if (triviaState.screen === "play") renderPlay();
    else renderSummary();
  }

  return {
    open() {
      triviaState.screen = "setup";
      render();
    },
  };
}
