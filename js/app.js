// EngLearn — app principal (vanilla JS, sin build; lista para GitHub Pages).
import { DROPS, LEVELS } from "./content.js";
import * as S from "./store.js";
import { basicReview, detectUsed } from "./review.js";
import * as G from "./games.js";
import * as X from "./explore.js";
import {
  $,
  esc,
  pad,
  plural,
  I,
  haptic,
  toast,
  xpPop,
  openSheet,
  closeSheet,
  sheetHead,
  speak,
  stopSpeaking,
  englishVoices,
  voiceLabel,
  voiceQuality,
  setVoicePref,
  onVoicesReady,
  toggleDictation,
  copyText,
  markup,
  plain,
} from "./ui.js";

const app = $("#app");
const main = $("#main");
const topbar = $("#topbar");
const tabbar = $("#tabbar");
const actionbar = $("#actionbar");
const gameRoot = $("#game-root");

let state = S.load();
setVoicePref(state.settings.voice);
let view = "today";
let onboardStep = 0;
let vaultMode = "review";
let vaultQuery = "";
let exploreCat = "all";
let exploreFilter = "all";
let exploreQuery = "";
let lastMainView = "today";
let flashRevealed = false;
let reading = false; // false = portada del día; true = dentro de la cápsula
let logFormat = state.settings.logFormat || "md";
let saveTimer = null;

function persist() {
  if (!S.save(state)) toast("Couldn't save in this browser (private mode?).");
}
function persistSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 400);
}

function applyPrefs() {
  document.documentElement.dataset.size = state.settings.textSize || "m";
}

// ───────── XP, metas y celebraciones ─────────
function award(n, { silentBadges = false } = {}) {
  const res = S.addXp(state, n);
  persist();
  xpPop(n);
  if (res.goalReached) {
    confetti();
    setTimeout(() => toast("🎯 Daily goal reached!"), 400);
  }
  if (!silentBadges) res.newBadges.forEach((b, i) => setTimeout(() => toast(`${b.icon} Achievement unlocked: <b>${esc(b.name)}</b>`), 1200 + i * 2800));
  if (!G.isPlaying()) renderTopbar();
  return res;
}

function confetti() {
  const box = document.createElement("div");
  box.className = "confetti";
  const colors = ["#FF2D55", "#FF9500", "#FFCC00", "#34C759", "#5AC8FA", "#5E5CE6", "#BF5AF2"];
  box.innerHTML = Array.from({ length: 48 }, () => {
    const x = Math.random() * 100;
    const dx = (Math.random() - 0.5) * 160;
    return `<i style="left:${x}%;background:${colors[Math.floor(Math.random() * colors.length)]};--x:${dx}px;--d:${1.4 + Math.random() * 1.2}s;--r:${360 + Math.random() * 720}deg;animation-delay:${Math.random() * 0.3}s"></i>`;
  }).join("");
  document.body.appendChild(box);
  haptic("success");
  setTimeout(() => box.remove(), 3200);
}

// Anillo de progreso (estilo Actividad)
function ringSvg(rings, id) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>${rings
      .map((r, i) => (r.grad ? `<linearGradient id="${id}${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${r.grad[0]}"/><stop offset="1" stop-color="${r.grad[1]}"/></linearGradient>` : ""))
      .join("")}</defs>
    ${rings
      .map((r, i) => {
        const C = 2 * Math.PI * r.r;
        const p = Math.max(0, Math.min(1, r.pct));
        return `<circle cx="50" cy="50" r="${r.r}" fill="none" stroke-width="${r.w}" ${r.track ? `stroke="${r.track}"` : 'class="ring-track"'} />
          <circle cx="50" cy="50" r="${r.r}" fill="none" stroke="${r.grad ? `url(#${id}${i})` : r.color}" stroke-width="${r.w}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p) + (p === 0 ? 0.001 : 0)}" ${p === 0 ? 'opacity="0"' : ""}/>`;
      })
      .join("")}
  </svg>`;
}

function goalRing(size = "") {
  const xp = S.todayXp(state);
  const goal = S.dailyGoal(state);
  return `<div class="goal-ring ${size}" title="Today's XP">
    ${ringSvg([{ r: 42, w: 13, pct: xp / goal, grad: ["#FF2D55", "#FF9500"] }], "gr" + size)}
    <b>${xp}<small>/${goal}</small></b>
  </div>`;
}

// ───────── Fechas ─────────
function dateLabel(iso, opts = { weekday: "long", day: "numeric", month: "long" }) {
  const [y, m, d] = (iso || S.today()).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", opts).format(new Date(y, m - 1, d));
}

function greeting() {
  const h = new Date().getHours();
  const g = h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 19 ? "Good afternoon" : "Good evening";
  const name = (state.profile.name || "").trim();
  return name ? `${g}, ${esc(name)}` : g;
}

// ───────── Render raíz ─────────
const TITLES = { today: "Today", explore: "Explore", games: "Games", vault: "Vault", progress: "Progress", settings: "Settings" };

function render() {
  applyPrefs();
  if (!state.onboarded) return renderOnboarding();
  const inReader = view === "today" && reading && !S.dayRecord(state, state.current).completedAt && S.dropFor(state, state.current);
  app.classList.toggle("no-tabs", !!inReader);
  tabbar.hidden = !!inReader;
  setActions("");
  renderTabbar();
  if (view === "today") renderToday();
  else if (view === "explore") renderExplore();
  else if (view === "games") renderGames();
  else if (view === "vault") renderVault();
  else if (view === "progress") renderProgress();
  else renderSettings();
  onScroll();
}

function renderTopbar(opts = {}) {
  const st = S.streak(state);
  const right = `
    <span class="stat-pill fire ${st ? "" : "off"}" title="Streak">${I.flame}${st}</span>
    <span class="stat-pill xp" title="Total XP">${I.bolt}${state.xp.total}</span>`;
  if (opts.left === undefined) {
    opts.left =
      view === "settings"
        ? `<button class="nav-back" data-action="tab" data-view="${lastMainView}">${I.back}${TITLES[lastMainView] || "Back"}</button>`
        : `<button class="nav-btn" data-action="tab" data-view="settings" aria-label="Settings">${I.settings}</button>`;
  }
  topbar.classList.toggle("always", !!opts.always);
  topbar.innerHTML = `
    <div class="nav-left">${opts.left || ""}</div>
    <div class="nav-title">${opts.title ?? TITLES[view] ?? ""}</div>
    <div class="nav-right">${opts.right ?? right}</div>`;
  topbar.dataset.opts = JSON.stringify(opts);
}

function renderTabbar() {
  const due = S.dueItems(state).length;
  const tabs = [
    ["today", "Today", I.today, I.todayF],
    ["explore", "Explore", I.explore, I.exploreF],
    ["games", "Games", I.games, I.gamesF],
    ["vault", "Vault", I.vault, I.vaultF, due],
    ["progress", "Progress", I.progress, I.progressF],
  ];
  tabbar.innerHTML = `<div class="tabbar-inner">${tabs
    .map(
      ([id, label, icon, iconF, badge]) => `
      <button class="tab" data-action="tab" data-view="${id}" ${view === id ? 'aria-current="page"' : ""}>
        ${view === id ? iconF : icon}<span>${label}</span>${badge ? `<span class="badge">${badge}</span>` : ""}
      </button>`
    )
    .join("")}</div>`;
}

function setActions(html) {
  actionbar.innerHTML = html ? `<div class="actionbar-inner">${html}</div>` : "";
  actionbar.hidden = !html;
  app.classList.toggle("has-actions", !!html);
}

function largeHead(title, overline = "", aside = "") {
  return `
    <header class="large-head">
      <div class="today-head">
        <div>${overline ? `<p class="overline">${overline}</p>` : ""}<h1 class="large-title">${title}</h1></div>
        ${aside}
      </div>
    </header>`;
}

// ───────── HOY ─────────
const STEPS = ["Story", "Vault", "Watch & Listen", "Challenge", "Wrap-up"];
const TONES = { música: "music", cine: "film", arte: "art", historia: "history", mitología: "myth", ciencia: "science", diseño: "design", gastronomía: "food", sociedad: "history", lenguaje: "myth", tecnología: "tech", deporte: "sport" };
const toneOf = (drop) => TONES[(drop?.kicker || "").split("·")[0].trim().toLowerCase()] || "neutral";
// Los kickers de los datos vienen en español; se traducen solo para mostrarlos.
const KICKER_EN = {
  música: "Music",
  cine: "Film",
  arte: "Art",
  historia: "History",
  mitología: "Mythology",
  ciencia: "Science",
  diseño: "Design",
  gastronomía: "Food",
  deporte: "Sports",
  tecnología: "Tech",
  lenguaje: "Language",
  sociedad: "Society",
  teatro: "Theater",
  "detrás de cámaras": "Behind the scenes",
};
const kickerEn = (kicker) =>
  (kicker || "")
    .split("·")
    .map((w) => KICKER_EN[w.trim().toLowerCase()] || w.trim())
    .filter(Boolean)
    .join(" · ");

function rollover() {
  const rec = state.days[String(state.current)];
  if (rec?.completedAt && rec.completedAt < S.today()) {
    state.current += 1;
    persist();
  }
}

function renderToday() {
  rollover();
  const n = state.current;
  const drop = S.dropFor(state, n);
  const rec = drop ? S.dayRecord(state, n) : null;
  if (drop && reading && !rec.completedAt) return renderReader(n, drop, rec);
  renderTopbar();
  main.innerHTML = `
    ${largeHead(greeting(), esc(dateLabel()), goalRing())}
    ${weekStrip()}
    ${drop ? heroCard(n, drop, rec) : noDropCard(n)}
    ${dueCell()}
    <div class="section-title"><h2 class="title-3">Practice more</h2><button data-action="tab" data-view="games">See all</button></div>
    <div class="hscroll">${G.GAMES.map(gameTile).join("")}</div>
    ${discoverBlock(drop)}
    ${talkBlock()}
    ${
      drop && !rec.completedAt
        ? `<div class="section-title"><h2 class="title-3">Today you'll learn</h2></div>
           <div class="card"><div class="chips">${drop.vault.map((v) => `<span class="chip tint" lang="en">${esc(v.term)}</span>`).join("")}</div>
           <p class="footnote" style="margin-top:12px">Phrasal verbs and expressions native speakers really use. When you finish, they go to your Vault.</p></div>`
        : ""
    }`;
}

function weekStrip() {
  const t = S.today();
  const dow = (new Date().getDay() + 6) % 7;
  const monday = S.addDays(t, -dow);
  const done = new Set(S.completedDays(state).map((d) => d.completedAt));
  const labels = ["M", "T", "W", "T", "F", "S", "S"];
  return `<ol class="week" aria-label="This week">${labels
    .map((l, i) => {
      const iso = S.addDays(monday, i);
      const cls = [done.has(iso) ? "done" : "", iso === t ? "today" : "", iso > t ? "future" : ""].join(" ");
      return `<li class="${cls}"><span class="wd">${l}</span><span class="dot">${done.has(iso) ? I.check : ""}</span></li>`;
    })
    .join("")}</ol>`;
}

function heroCard(n, drop, rec) {
  const level = S.levelForDay(state, n);
  const done = !!rec.completedAt;
  const step = rec.step || 0;
  const started = step > 0 || !!(rec.answer || "").trim();
  return `
    <article class="hero tone-${toneOf(drop)}">
      <span class="hero-num" aria-hidden="true">${pad(n)}</span>
      <div class="hero-top">
        <span class="hero-kicker">Day ${pad(n)} · ${esc(kickerEn(drop.kicker))}</span>
        ${done ? `<span class="hero-tag done-pill">${I.check} Done</span>` : `<span class="hero-tag">${drop.minutes} min</span>`}
      </div>
      <div class="hero-body">
        <h2 class="hero-title" lang="en">${esc(drop.title)}</h2>
        ${drop.forYou ? `<p class="hero-for">${I.sparkle}${esc(drop.forYou)}</p>` : ""}
        <div class="hero-meta">
          <span>Level ${esc(level)}</span>
          <span>${done ? "+50 XP earned" : started ? `Step ${step + 1} of 5` : "5 steps · +50 XP"}</span>
          ${drop.generated ? "<span>AI</span>" : ""}
        </div>
        ${started && !done ? `<div class="hero-progress"><i style="width:${Math.round((step / 5) * 100)}%"></i></div>` : ""}
        <div class="hero-cta">
          ${
            done
              ? `<button class="btn btn-block" data-action="open-log" data-day="${n}">${I.commit} View Daily Log</button>
                 <p class="hero-sub">Day ${pad(n + 1)} unlocks tomorrow · <button data-action="advance">Start it now</button></p>`
              : `<button class="btn btn-block" data-action="start">${started ? `Continue · ${STEPS[step]}` : "Start"} ${I.arrowR}</button>`
          }
        </div>
      </div>
    </article>`;
}

function dueCell() {
  const due = S.dueItems(state).length;
  if (!due) return "";
  return `
    <div class="group" style="margin-top:16px">
      <button class="cell has-icon" data-action="tab" data-view="vault">
        <span class="cell-icon ic-orange">${I.vaultF}</span>
        <span class="cell-main"><b class="strong">${plural(due, "expression", "expressions")} to review</b><small>2 minutes · +3 XP each</small></span>
        ${I.chevron}
      </button>
    </div>`;
}

function gameTile(gm) {
  return `
    <button class="game-tile ${gm.grad}" data-action="game" data-id="${gm.id}">
      <span class="gt-icon">${gm.icon}</span>
      <span><b>${gm.name}</b><small>${gm.meta.split(" · ")[0]}</small></span>
    </button>`;
}

function talkCard(talk, title) {
  return `
    <article class="card talk">
      <div class="row-between">
        <p class="eyebrow tint">${title}</p>
        <button class="round-btn tint" data-action="speak" data-text="${esc(talk.en)}" data-speak-key="talk" aria-label="Listen to the line">${I.speaker}</button>
      </div>
      <p class="talk-q" lang="en">“${esc(talk.en)}”</p>
      <p class="footnote">${esc(talk.es)}</p>
    </article>`;
}

function talkBlock() {
  const last = S.completedDays(state).slice(-1)[0];
  const talk = last ? S.dropFor(state, last.day)?.smalltalk : null;
  return talk ? `<div class="section-title"><h2 class="title-3">Use it today</h2></div>${talkCard(talk, "Small talk line")}` : "";
}

let generating = false;
function noDropCard(n) {
  const hasAi = !!state.settings.apiKey;
  return hasAi
    ? `<article class="hero tone-neutral" style="min-height:300px">
        <div class="hero-top"><span class="hero-kicker">Day ${pad(n)} · ${esc(S.levelForDay(state, n))}</span><span class="hero-tag">AI</span></div>
        <div class="hero-body">
          <h2 class="hero-title">Your next lesson is waiting to be written</h2>
          <p class="hero-for">A new story based on your interests, recycling what you've already learned.</p>
          <div class="hero-cta"><button class="btn btn-block" data-action="generate" ${generating ? 'aria-busy="true"' : ""}>
            ${generating ? '<span class="spinner"></span> Writing… (20–60 s)' : `Create Day ${pad(n)}`}</button></div>
        </div>
      </article>`
    : `<article class="hero tone-neutral" style="min-height:300px">
        <div class="hero-top"><span class="hero-kicker">Season 1 complete</span><span class="hero-tag">🏁</span></div>
        <div class="hero-body">
          <h2 class="hero-title">You finished all ${DROPS.length} curated lessons</h2>
          <p class="hero-for">Turn on AI mode to get a new lesson every day. Meanwhile, keep playing games and reviewing your Vault.</p>
          <div class="hero-cta"><button class="btn btn-block" data-action="tab" data-view="settings">Turn on AI mode</button></div>
        </div>
      </article>`;
}

// ───────── Lector de la cápsula ─────────
function renderReader(n, drop, rec) {
  const step = rec.step || 0;
  const level = S.levelForDay(state, n);
  renderTopbar({
    always: true,
    title: `Day ${pad(n)}`,
    left: `<button class="nav-back" data-action="cover">${I.back}Today</button>`,
    right: `<button class="round-btn tint" data-action="ask" aria-label="Ask a question">${I.question}</button>`,
  });
  main.innerHTML = `
    <div class="tone-${toneOf(drop)}">
      <nav class="story-bars" aria-label="Lesson steps">
        ${STEPS.map(
          (s, i) => `<button class="${i < step ? "done" : ""} ${i === step ? "current" : ""}" data-action="step" data-step="${i}" ${i === step ? 'aria-current="step"' : ""}><i></i>${s}</button>`
        ).join("")}
      </nav>
      <h1 class="reader-title" lang="en">${esc(drop.title)}</h1>
      <div class="reader-meta">
        <span class="meta-chip grad">${esc(kickerEn(drop.kicker))}</span>
        <span class="meta-chip">Level ${esc(level)}</span>
        <span class="meta-chip">${drop.minutes} min</span>
        ${drop.generated ? '<span class="tag ai">AI</span>' : ""}
      </div>
      ${[sectionHook, sectionVault, sectionMedia, sectionChallenge, sectionClose][step](drop, rec, n)}
    </div>`;

  const back = step > 0 ? `<button class="btn" data-action="step" data-step="${step - 1}" aria-label="Previous" style="padding:0 16px">${I.back}</button>` : "";
  if (step < 3) setActions(`${back}<button class="btn btn-grad btn-grow" data-action="step" data-step="${step + 1}">Continue ${I.arrowR}</button>`);
  else if (step === 3) setActions(`${back}<button class="btn btn-grad btn-grow" data-action="step" data-step="4">Go to wrap-up ${I.arrowR}</button>`);
  else setActions(`${back}<button class="btn btn-green btn-grow" data-action="complete">${I.check} Complete · +50 XP</button>`);

  if (step === 3) {
    const ta = $("#answer");
    if (ta) {
      autosize(ta);
      updateChallengeUi(ta.value, drop);
    }
  }
}

function sectionHook(drop) {
  const storyText = drop.hook.map(plain).join(" ");
  return `
    <section>
      <div class="sec-head">
        <p class="eyebrow">1 · The story</p>
        <div class="row" style="gap:8px">
          <button class="round-btn ${state.settings.textSize === "l" ? "is-active" : ""}" data-action="text-size" aria-label="Change text size">${I.text}</button>
          <button class="round-btn tint" data-action="speak" data-text="${esc(storyText)}" data-speak-key="story" data-toggle-icon="1" aria-label="Listen to the story">${I.speaker}</button>
        </div>
      </div>
      <p class="hint">${I.tap}Tap the highlighted words to see what they mean.</p>
      <div class="story" lang="en">${drop.hook.map((p) => `<p>${markup(p)}</p>`).join("")}</div>
      <aside class="card fact" style="margin-top:6px">
        <span class="cell-icon ic-grad">${I.sparkle}</span>
        <div><p class="eyebrow">Fun fact to share</p><p>${esc(drop.fact)}</p></div>
      </aside>
    </section>`;
}

function highlight(text, patterns = []) {
  const html = esc(text);
  for (const p of patterns) {
    const re = new RegExp(p, "i");
    if (re.test(html)) return html.replace(re, (m) => `<mark>${m}</mark>`);
  }
  return html;
}

function vaultCard(item, { hideTitle = false } = {}) {
  return `
    <article class="card vault-card">
      <div class="row-between" style="align-items:flex-start">
        <div>
          ${hideTitle ? "" : `<h3 class="term-title" lang="en">${esc(item.term)}</h3>`}
          <span class="pron">${esc(item.pron)}</span>
        </div>
        <button class="round-btn tint" data-action="speak" data-text="${esc(item.term)}" data-speak-key="t-${esc(item.id)}" aria-label="Listen to pronunciation">${I.speaker}</button>
      </div>
      <p class="meaning">${esc(item.meaning)}</p>
      <ul class="examples">
        ${item.examples
          .map(
            (ex, i) => `
          <li>
            <span class="label">${ex.kind === "daily" ? "In daily life" : "In movies & music"}</span>
            <span class="ex-row"><span class="en" lang="en">${highlight(ex.en, item.match)}</span>
            <button class="round-btn sm" data-action="speak" data-text="${esc(ex.en)}" data-speak-key="e-${esc(item.id)}-${i}" aria-label="Listen to example">${I.speaker}</button></span>
          </li>`
          )
          .join("")}
      </ul>
    </article>`;
}

function sectionVault(drop) {
  const todayIds = new Set(drop.vault.map((v) => v.id));
  const recycle = S.dueItems(state).filter((v) => !todayIds.has(v.id)).slice(0, 2);
  return `
    <section class="stack">
      <div class="sec-head"><p class="eyebrow">2 · Today's Vault</p><span class="footnote">${plural(drop.vault.length, "expression", "expressions")}</span></div>
      ${drop.vault.map((v) => vaultCard(v)).join("")}
      ${
        recycle.length
          ? `<p class="eyebrow" style="margin-top:10px">Review from earlier days</p>
             ${recycle
               .map(
                 (v) => `
               <article class="card">
                 <h3 class="title-3" lang="en">${esc(v.term)}</h3>
                 <p class="meaning" style="margin-top:4px">${esc(v.meaning)}</p>
                 <div class="row" style="margin-top:12px">
                   <button class="btn btn-sm btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="0">Again</button>
                   <button class="btn btn-sm btn-primary btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="1">I remember it</button>
                 </div>
               </article>`
               )
               .join("")}`
          : ""
      }
    </section>`;
}

// Enlaces de media: Apple Music / Apple TV / Apple Podcasts + YouTube
function mediaLinks(m) {
  const t = (m.type || "").toLowerCase();
  const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(m.query)}`;
  const artist = (m.artist || "").split("·")[0].split(/\bft\.|\bfeat\./)[0].trim();
  const title = (m.title || "").split(/\s[—–]\s/)[0].trim();
  let primary;
  if (t.includes("podcast"))
    primary = { label: "Podcasts", href: `https://podcasts.apple.com/us/search?term=${encodeURIComponent(title.split(":")[0])}`, icon: I.podcast };
  else if (t.includes("película"))
    primary = { label: "Apple TV", href: `https://tv.apple.com/search?term=${encodeURIComponent(title)}`, icon: I.video };
  else primary = { label: "Apple Music", href: `https://music.apple.com/us/search?term=${encodeURIComponent(`${artist} ${title}`)}`, icon: I.music };
  return `
    <a class="btn btn-white" href="${primary.href}" target="_blank" rel="noopener">${primary.icon}${primary.label}</a>
    <a class="btn btn-glass" href="${yt}" target="_blank" rel="noopener">${I.play}YouTube</a>`;
}

// Tipo de media (dato en español) → etiqueta en inglés solo para mostrar.
const MEDIA_TYPE_EN = [
  [/banda sonora/gi, "Soundtrack"],
  [/detrás de cámaras/gi, "behind the scenes"],
  [/canción/gi, "Song"],
  [/película/gi, "Movie"],
  [/escena/gi, "scene"],
  [/comparación/gi, "comparison"],
];
const mediaTypeEn = (type) => MEDIA_TYPE_EN.reduce((s, [re, en]) => s.replace(re, en), type || "");

function mediaIcon(m) {
  const t = (m.type || "").toLowerCase();
  return t.includes("podcast") ? I.podcast : t.includes("película") ? I.video : I.music;
}

function sectionMedia(drop) {
  const m = drop.media;
  return `
    <section class="stack-lg">
      <p class="eyebrow" style="margin-bottom:-8px">3 · Watch & listen</p>
      <article class="card media-card">
        <div class="media-top">
          <span class="media-art">${mediaIcon(m)}</span>
          <div><p class="eyebrow">${esc(mediaTypeEn(m.type))}</p><h2 class="media-title" lang="en">${esc(m.title)}</h2><p class="media-by">${esc(m.artist)} · ${esc(m.year)}</p></div>
        </div>
        <p class="media-why">${esc(m.why)}</p>
        <div class="media-links">${mediaLinks(m)}</div>
      </article>
      <div class="card">
        <h3 class="headline" style="margin-bottom:14px">What to notice</h3>
        <ol class="numbered">${m.notice.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ol>
      </div>
      <div class="card">
        <div class="row-between"><p class="eyebrow tint">Quick rule</p>
          <button class="round-btn tint" data-action="speak" data-text="${esc(m.tip.example)}" data-speak-key="tip" aria-label="Listen">${I.speaker}</button></div>
        <p class="headline" style="margin-top:6px">${esc(m.tip.rule)}</p>
        <p class="en" lang="en" style="margin:10px 0 2px">${esc(m.tip.example)}</p>
        <p class="footnote">${esc(m.tip.es)}</p>
      </div>
      ${
        drop.deeper
          ? `<div class="group">
              <a class="cell has-icon" href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(drop.deeper.query)}" target="_blank" rel="noopener">
                <span class="cell-icon ic-gray">${I.search}</span>
                <span class="cell-main"><b class="strong">Dig deeper</b><small>${esc(drop.deeper.label)} · English Wikipedia</small></span>
                ${I.ext}
              </a>
            </div>`
          : ""
      }
    </section>`;
}

function sectionChallenge(drop, rec) {
  const c = drop.challenge;
  return `
    <section class="stack-lg">
      <div class="card">
        <div class="row-between"><p class="eyebrow tint">4 · Mini challenge</p>
          <button class="round-btn tint" data-action="speak" data-text="${esc(c.prompt)}" data-speak-key="prompt" aria-label="Listen to the question">${I.speaker}</button></div>
        <p class="prompt" lang="en" style="margin-top:8px">${esc(c.prompt)}</p>
      </div>
      <div class="stack">
        <div><p class="eyebrow" style="margin-bottom:8px">Use these</p>
          <div class="chips">${c.required.map((r, i) => `<span class="chip" data-req="${i}">${I.check}${esc(r.label)}</span>`).join("")}</div></div>
        ${
          c.pickOne
            ? `<div><p class="eyebrow" style="margin-bottom:8px">And at least one from today</p>
                <div class="chips">${drop.vault.map((v) => `<span class="chip" data-vid="${esc(v.id)}">${I.check}${esc(v.term)}</span>`).join("")}</div></div>`
            : ""
        }
      </div>
      <div class="composer">
        <label for="answer" class="visually-hidden">Your answer in English</label>
        <textarea id="answer" lang="en" placeholder="Write your answer here…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">${esc(rec.answer)}</textarea>
        <div class="composer-bar">
          <span id="wc">0 words</span>
          <div class="row" style="gap:8px">
            <button class="round-btn" data-action="mic" aria-label="Dictate in English">${I.mic}</button>
            <button class="btn btn-sm btn-primary" data-action="review" id="review-btn">Check · +15 XP</button>
          </div>
        </div>
      </div>
      ${c.bonus ? `<p class="bonus"><b>Bonus.</b> ${esc(c.bonus)}</p>` : ""}
      <div id="feedback">${rec.review ? feedbackHtml(rec.review) : ""}</div>
    </section>`;
}

function feedbackHtml(r) {
  const fixes = (r.corrections || [])
    .map(
      (f) => `
      <div class="fix">
        <span class="said" lang="en"><span class="lbl">You said</span><span>${esc(f.said)}</span></span>
        <span class="natural" lang="en"><span class="lbl">Natural</span><span>${esc(f.natural)}</span></span>
        <span class="why">${esc(f.why)}</span>
      </div>`
    )
    .join("");
  return `
    <article class="card stack">
      <div class="row-between"><p class="eyebrow">Feedback</p><span class="tag ${r.mode === "ai" ? "ai" : ""}">${r.mode === "ai" ? "AI" : "Basic check"}</span></div>
      <p class="verdict-text">${esc(r.verdict)}</p>
      ${r.used?.length ? `<div class="chips">${r.used.map((u) => `<span class="chip ok">${I.check}${esc(u)}</span>`).join("")}</div>` : ""}
      ${fixes ? `<div>${fixes}</div>` : ""}
      ${
        r.natural
          ? `<div class="stack" style="gap:8px">
              <div class="row-between"><p class="eyebrow">How it would sound natural</p>
              <button class="round-btn tint" data-action="speak" data-text="${esc(r.natural)}" data-speak-key="natural" aria-label="Listen to the natural version">${I.speaker}</button></div>
              <div class="natural-block" lang="en">${esc(r.natural)}</div>
            </div>`
          : ""
      }
      ${r.tips?.length ? `<ul class="tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    </article>`;
}

function sectionClose(drop, rec, n) {
  const noAnswer = !rec.answer?.trim();
  return `
    <section class="stack-lg">
      <article class="card close-hero">
        <span class="big-emoji">🎉</span>
        <h2 class="title-2">Almost done!</h2>
        <p style="margin:0;opacity:.92">Today you learned ${plural(drop.vault.length, "new expression", "new expressions")}.</p>
        <div class="chips">${drop.vault.map((v) => `<span class="chip" lang="en">${esc(v.term)}</span>`).join("")}</div>
      </article>
      ${drop.smalltalk ? talkCard(drop.smalltalk, "Use it in a conversation") : ""}
      ${
        noAnswer
          ? `<div class="note">You haven't answered the challenge yet. You can save anyway, but writing is where you learn the most.
               <div style="margin-top:10px"><button class="btn btn-sm" data-action="step" data-step="3">Go to the challenge</button></div></div>`
          : ""
      }
      <div>
        <p class="group-label" style="margin-top:0">Personal notes</p>
        <textarea class="field" id="note" data-day="${n}" placeholder="What was hard? What do you want to remember?">${esc(rec.note)}</textarea>
        <p class="group-foot">Optional. They'll appear in your Daily Log.</p>
      </div>
    </section>`;
}

// Estado del reto
function onAnswerInput(ta) {
  const n = state.current;
  const rec = S.dayRecord(state, n);
  rec.answer = ta.value;
  persistSoon();
  autosize(ta);
  updateChallengeUi(ta.value, S.dropFor(state, n));
}
function autosize(ta) {
  ta.style.height = "auto";
  ta.style.height = Math.max(150, ta.scrollHeight) + "px";
}
function updateChallengeUi(text, drop) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const wc = $("#wc");
  if (wc) wc.textContent = plural(words, "word", "words");
  drop.challenge.required.forEach((r, i) => {
    document.querySelector(`[data-req="${i}"]`)?.classList.toggle("ok", new RegExp(r.match, "i").test(text));
  });
  const used = new Set(detectUsed(text, drop.vault).map((v) => v.id));
  document.querySelectorAll("[data-vid]").forEach((el) => el.classList.toggle("ok", used.has(el.dataset.vid)));
}

async function runReview(btn) {
  const n = state.current;
  const drop = S.dropFor(state, n);
  const rec = S.dayRecord(state, n);
  const text = (rec.answer || "").trim();
  if (text.split(/\s+/).filter(Boolean).length < 5) return toast("Write at least one or two sentences.");
  const fb = $("#feedback");
  if (state.settings.apiKey) {
    btn.setAttribute("aria-busy", "true");
    btn.innerHTML = '<span class="spinner"></span>';
    try {
      const { reviewAnswer } = await import("./ai.js");
      const r = await reviewAnswer({ apiKey: state.settings.apiKey, model: state.settings.model, answer: text, drop, level: S.levelForDay(state, n) });
      rec.review = { mode: "ai", ...r };
    } catch (err) {
      toast(esc(err.message));
      rec.review = basicReview(text, drop);
    } finally {
      btn.removeAttribute("aria-busy");
      btn.textContent = "Check";
    }
  } else {
    rec.review = basicReview(text, drop);
  }
  if (!rec.reviewXp) {
    rec.reviewXp = true;
    award(15);
  }
  persist();
  fb.innerHTML = feedbackHtml(rec.review);
  fb.scrollIntoView({ behavior: "smooth", block: "start" });
}

function completeDay() {
  const n = state.current;
  const rec = S.dayRecord(state, n);
  const note = $("#note");
  if (note) rec.note = note.value;
  rec.completedAt = S.today();
  rec.level = S.levelForDay(state, n);
  S.dropFor(state, n).vault.forEach((v) => S.addToVault(state, v, n));
  reading = false;
  stopSpeaking();
  persist();
  render();
  window.scrollTo({ top: 0 });
  confetti();
  award(50);
  setTimeout(() => openLog(n, true), 600);
}

async function generate() {
  if (generating) return;
  generating = true;
  render();
  const n = state.current;
  try {
    const { generateDrop } = await import("./ai.js");
    const pastTitles = [];
    for (let i = 1; i < n; i++) {
      const d = S.dropFor(state, i);
      if (d) pastTitles.push(d.title);
    }
    const recycle = Object.values(state.vault)
      .sort((a, b) => a.box - b.box)
      .slice(0, 6)
      .map((v) => v.term);
    const drop = await generateDrop({ apiKey: state.settings.apiKey, model: state.settings.model, profile: state.profile, dayNum: n, level: S.levelForDay(state, n), pastTitles, recycle });
    state.generated[String(n)] = drop;
    persist();
  } catch (err) {
    toast(esc(err.message || "Couldn't create the lesson."));
  } finally {
    generating = false;
    render();
  }
}

// ───────── Fichas y preguntas ─────────
function findTerm(id) {
  const drop = S.dropFor(state, state.current);
  const fromDrops = () => {
    for (const d of DROPS) {
      const v = d.vault.find((x) => x.id === id);
      if (v) return v;
    }
  };
  return drop?.vault.find((v) => v.id === id) || state.vault[id] || fromDrops();
}

function openTerm(id) {
  const item = findTerm(id);
  if (!item) return;
  haptic();
  openSheet(`
    ${sheetHead(`<span lang="en">${esc(item.term)}</span>`, "Expression")}
    ${vaultCard(item, { hideTitle: true })}
    <button class="btn btn-tinted btn-block" style="margin-top:12px" data-action="ask" data-q="${esc(`How and when do I use “${item.term}”?`)}">${I.question} I have another question</button>`);
}

function openAsk(prefill = "") {
  const hasAi = !!state.settings.apiKey;
  openSheet(`
    ${sheetHead("What didn't you understand?", "Quick question")}
    <form class="stack" data-form="ask">
      <textarea class="field" id="ask-q" rows="3" placeholder="E.g. What does “anyway” mean? (English or Spanish)">${esc(prefill)}</textarea>
      <button class="btn btn-primary btn-block" type="submit">Ask</button>
      ${hasAi ? "" : '<p class="footnote">Without AI mode, I search your Vault and today\'s lesson. For open questions, turn on AI mode in Settings.</p>'}
    </form>
    <div id="ask-answer" style="margin-top:16px"></div>`);
  setTimeout(() => $("#ask-q")?.focus(), 350);
}

async function submitAsk(form) {
  const q = $("#ask-q").value.trim();
  if (!q) return;
  const out = $("#ask-answer");
  const btn = form.querySelector("button[type=submit]");
  const drop = S.dropFor(state, state.current);
  const all = [...(drop?.vault || []), ...Object.values(state.vault)];
  const lower = q.toLowerCase();
  const local = all.find((v) => lower.includes(v.term.toLowerCase().replace(/\s*\(.*?\)/g, "").trim()));

  if (!state.settings.apiKey) {
    out.innerHTML = local ? vaultCard(local) : '<div class="note neutral">I couldn\'t find that expression in your Vault. Turn on AI mode in Settings to ask anything you want.</div>';
    return;
  }
  btn.setAttribute("aria-busy", "true");
  btn.innerHTML = '<span class="spinner"></span> Thinking…';
  try {
    const { ask } = await import("./ai.js");
    const answer = await ask({ apiKey: state.settings.apiKey, model: state.settings.model, question: q, context: drop ? drop.hook.map(plain).join(" ") : "", level: S.levelForDay(state, state.current) });
    out.innerHTML = `<div class="card"><p class="eyebrow" style="margin-bottom:8px">Answer</p><div class="answer">${esc(answer)}</div></div>`;
  } catch (err) {
    out.innerHTML = `<div class="note">${esc(err.message)}</div>`;
  } finally {
    btn.removeAttribute("aria-busy");
    btn.textContent = "Ask";
  }
}

// ───────── Daily Log (para GitHub) ─────────
function logData(n) {
  const rec = state.days[String(n)] || {};
  const drop = S.dropFor(state, n);
  const corrections = (rec.review?.corrections || []).slice(0, 4).map((c) => `${c.said} → ${c.natural} (${c.why})`);
  const tips = (rec.review?.tips || []).slice(0, 2);
  const date = rec.completedAt || S.today();
  return {
    date: date,
    day: n,
    estimated_level: rec.level || S.levelForDay(state, n),
    cultural_topic: drop ? `${drop.title} (${kickerEn(drop.kicker)})` : "",
    vocabulary_today: drop ? drop.vault.map((v) => v.term) : [],
    vocabulary_mastered: S.mastered(state).map((v) => v.term),
    small_talk: drop?.smalltalk?.en || "",
    xp_today: state.xp.byDate[date] || 0,
    challenge_answer: (rec.answer || "").trim(),
    improvement_notes: [...corrections, ...tips, ...(rec.note?.trim() ? [`Personal note: ${rec.note.trim()}`] : [])],
    explored: exploredEntries(date).map(({ e, it }) => ({
      title: it.title,
      type: X.KINDS[it.kind].label,
      area: X.catById(it.cat).name,
      understood: e.understood ? `${e.understood}%` : null,
      note: (e.note || "").trim(),
      new_words: e.words || [],
    })),
  };
}

function logText(n, fmt) {
  const d = logData(n);
  if (fmt === "json") return JSON.stringify(d, null, 2) + "\n";
  return [
    `# Day ${pad(d.day)} · ${d.date}`,
    "",
    "| Field | Value |",
    "|---|---|",
    `| Date | ${d.date} |`,
    `| Day # | ${d.day} |`,
    `| Estimated level | ${d.estimated_level} |`,
    `| Cultural topic | ${d.cultural_topic.replace(/\|/g, "/")} |`,
    `| Today's vocabulary | ${d.vocabulary_today.join(", ")} |`,
    `| Mastered vocabulary | ${d.vocabulary_mastered.length ? d.vocabulary_mastered.join(", ") : "—"} |`,
    ...(d.small_talk ? [`| Small talk line | ${d.small_talk.replace(/\|/g, "/")} |`] : []),
    `| XP today | ${d.xp_today} |`,
    "",
    "## Challenge",
    "",
    d.challenge_answer ? d.challenge_answer.split("\n").map((l) => `> ${l}`).join("\n") : "_No answer._",
    "",
    "## Notes to improve",
    "",
    d.improvement_notes.length ? d.improvement_notes.map((x) => `- ${x}`).join("\n") : "- —",
    "",
    "## Explored outside the app",
    "",
    ...exploredMd(exploredEntries(d.date)),
  ].join("\n");
}

function githubUrl(n, fmt) {
  const repo = state.settings.repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return null;
  const d = logData(n);
  const filename = `logs/${d.date}-day-${pad(n)}.${fmt === "json" ? "json" : "md"}`;
  const branch = encodeURIComponent(state.settings.branch || "main");
  return `https://github.com/${repo}/new/${branch}?filename=${encodeURIComponent(filename)}&value=${encodeURIComponent(logText(n, fmt))}`;
}

function openLog(n, justDone = false) {
  const url = githubUrl(n, logFormat);
  openSheet(`
    ${sheetHead(justDone ? "Day complete! 🎉" : "Daily Log", `Day ${pad(n)}`)}
    <div class="stack">
      <div class="segmented" role="group" aria-label="Format">
        <button data-action="log-format" data-fmt="md" data-day="${n}" aria-pressed="${logFormat === "md"}">Markdown</button>
        <button data-action="log-format" data-fmt="json" data-day="${n}" aria-pressed="${logFormat === "json"}">JSON</button>
      </div>
      <pre class="code" id="log-text">${esc(logText(n, logFormat))}</pre>
      <div class="row">
        <button class="btn btn-grow" data-action="copy-log" data-day="${n}">${I.copy} Copy</button>
        ${navigator.share ? `<button class="btn btn-grow" data-action="share-log" data-day="${n}">${I.share} Share</button>` : ""}
      </div>
      ${
        url
          ? `<a class="btn btn-primary btn-block" href="${esc(url)}" target="_blank" rel="noopener">${I.commit} Create file on GitHub</a>
             <p class="footnote">GitHub opens with the file ready in <b>logs/</b>. Just tap “Commit changes”.</p>`
          : `<div class="note neutral">Set up your repository in <button class="link" data-action="tab" data-view="settings">Settings</button> to upload the log with one tap.</div>`
      }
      ${
        justDone
          ? `<div class="group" style="margin-top:6px">
              <button class="cell has-icon" data-action="tab" data-view="games">
                <span class="cell-icon ic-pink">${I.gamesF}</span>
                <span class="cell-main"><b class="strong">Want more?</b><small>Play a mini-game and earn XP</small></span>${I.chevron}
              </button>
            </div>`
          : ""
      }
    </div>`);
}

// ───────── JUEGOS ─────────
function renderGames() {
  renderTopbar();
  const xp = S.todayXp(state);
  const goal = S.dailyGoal(state);
  main.innerHTML = `
    ${largeHead("Games", "Practice anytime")}
    <div class="card xp-banner">
      ${goalRing("big")}
      <div>
        <p class="headline">${xp >= goal ? "Today's goal reached 🎯" : `${goal - xp} XP to go for your goal`}</p>
        <p class="footnote" style="margin-top:3px">Every short game earns XP and reviews your expressions. The fun facts are new every time.</p>
      </div>
    </div>
    <div class="games-grid" style="margin-top:16px">
      ${G.GAMES.map(
        (gm) => `
        <button class="game-card ${gm.grad}" data-action="game" data-id="${gm.id}">
          <span class="gc-icon">${gm.icon}</span>
          <span><b>${gm.name}</b><p>${gm.desc}</p>
            <span class="gc-meta"><span>${gm.meta}</span>${G.bestOf(state, gm.id) ? `<span>${G.bestOf(state, gm.id)}</span>` : ""}</span></span>
        </button>`
      ).join("")}
    </div>
    <p class="group-foot center" style="margin-top:16px">Games use the expressions in your Vault. If you don't have many yet, expressions from upcoming lessons are added.</p>`;
}

function gameCtx() {
  return {
    get state() {
      return state;
    },
    persist,
    award,
    rerender: renderGameRoot,
  };
}

function renderGameRoot() {
  if (!G.isPlaying()) {
    gameRoot.innerHTML = "";
    document.body.style.overflow = "";
    return;
  }
  document.body.style.overflow = "hidden";
  G.renderGame(gameRoot);
}

function exitGame() {
  G.quitGame();
  renderGameRoot();
  render();
}

// ───────── BÓVEDA ─────────
function boxes(n) {
  return `<span class="boxes" aria-label="Memory ${n} of 6">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
}

function renderVault() {
  renderTopbar();
  const all = Object.values(state.vault);
  const due = S.dueItems(state);
  const mastered = S.mastered(state).length;
  main.innerHTML = `
    ${largeHead("Vault", `${plural(all.length, "expression", "expressions")} · ${mastered} mastered`)}
    <div class="segmented" role="group" aria-label="View" style="margin-bottom:16px">
      <button data-action="vault-mode" data-mode="review" aria-pressed="${vaultMode === "review"}">Review${due.length ? ` (${due.length})` : ""}</button>
      <button data-action="vault-mode" data-mode="all" aria-pressed="${vaultMode === "all"}">All</button>
    </div>
    <div id="vault-body">${vaultMode === "review" ? reviewHtml(due) : allHtml(all)}</div>`;
}

function reviewHtml(due) {
  if (!Object.keys(state.vault).length)
    return `<div class="empty"><div class="big-emoji">📚</div><h2 class="title-2">It's empty for now</h2><p>The expressions from each lesson land here and come back right before you forget them.</p></div>`;
  if (!due.length)
    return `<div class="empty"><div class="big-emoji">✨</div><h2 class="title-2">Nothing to review today</h2><p>Each expression comes back after 1, 2, 4, 7, 15 and 30 days as long as you remember it.</p>
      <button class="btn btn-tinted" style="margin-top:18px" data-action="game" data-id="match">Play Match against the clock</button></div>`;
  const v = due[0];
  return `
    <article class="card flash">
      <div>
        <div class="row-between"><p class="eyebrow">Day ${pad(v.day)} · ${boxes(v.box)}</p><span class="footnote">${due.length} to go</span></div>
        <h2 class="term-title" lang="en" style="margin-top:14px">${esc(v.term)}</h2>
        <span class="pron">${esc(v.pron)}</span>
      </div>
      ${
        flashRevealed
          ? `<div class="stack" style="gap:10px">
              <p class="meaning">${esc(v.meaning)}</p>
              <ul class="examples">${v.examples.map((ex) => `<li><span class="en" lang="en">${highlight(ex.en, v.match)}</span></li>`).join("")}</ul>
            </div>`
          : `<p class="secondary" style="margin:0">What does it mean? Say it out loud, make up a sentence, then check.</p>`
      }
      <div class="row">
        <button class="round-btn tint" style="width:50px;height:50px" data-action="speak" data-text="${esc(v.term)}" data-speak-key="flash" aria-label="Listen">${I.speaker}</button>
        ${
          flashRevealed
            ? `<button class="btn btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="0">Again</button>
               <button class="btn btn-green btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="1">I knew it</button>`
            : `<button class="btn btn-primary btn-grow" data-action="reveal">Show meaning</button>`
        }
      </div>
    </article>`;
}

function allHtml(all) {
  if (!all.length) return reviewHtml([]);
  return `
    <div class="search">${I.search}<input id="vault-q" type="search" placeholder="Search" value="${esc(vaultQuery)}" aria-label="Search your Vault" /></div>
    <div id="vault-list">${allList(all)}</div>`;
}

function allList(all) {
  const q = vaultQuery.trim().toLowerCase();
  const items = all
    .filter((v) => !q || v.term.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q))
    .sort((a, b) => b.day - a.day || a.term.localeCompare(b.term));
  if (!items.length) return `<p class="secondary center" style="padding:16px 0">No results.</p>`;
  return `<div class="group">${items
    .map(
      (v) => `
      <button class="cell" data-action="term" data-id="${esc(v.id)}">
        <span class="cell-main"><b class="strong" lang="en">${esc(v.term)}</b><small>${esc(v.meaning)}</small></span>
        ${boxes(v.box)}
      </button>`
    )
    .join("")}</div>`;
}


// ───────── EXPLORAR ─────────
// Dificultad de los ítems de Explorar (los datos vienen en español).
const X_LEVEL_EN = { Fácil: "Easy", Medio: "Medium", Reto: "Challenging" };
const KIND_ICON = { video: () => I.video, music: () => I.music, podcast: () => I.podcast, wiki: () => I.globe, read: () => I.book, free: () => I.gift };

function exploreLink(it, cls = "btn btn-sm") {
  const k = X.KINDS[it.kind];
  return `<a class="${cls}" href="${esc(X.linkFor(it))}" target="_blank" rel="noopener noreferrer">${KIND_ICON[it.kind]()} ${esc(k.action)} ${I.ext}</a>`;
}

function exploreDoneBtn(it) {
  const e = state.explored?.[it.id];
  if (!e) return `<button class="btn btn-sm btn-plain" data-action="x-reflect" data-id="${esc(it.id)}">${I.check} Seen it · +5 XP</button>`;
  const has = !!(e.note || "").trim();
  return `<button class="chip ok x-seen" data-action="x-reflect" data-id="${esc(it.id)}">${I.check} Seen · ${has ? "View note" : "Add note"}</button>`;
}

function recCard(it, reason = "") {
  const c = X.catById(it.cat);
  const k = X.KINDS[it.kind];
  const done = !!state.explored?.[it.id];
  return `
    <article class="rec tone-${c.tone} ${done ? "is-done" : ""}">
      <div class="rec-top">
        <span class="rec-ic">${KIND_ICON[it.kind]()}</span>
        <span class="rec-kind">${esc(k.label)}${k.label === c.name ? "" : ` · ${esc(c.name)}`}</span>
        <span class="rec-mins">${Number(it.mins) || 5} min · ${esc(X_LEVEL_EN[it.level] || it.level || "Medium")}</span>
      </div>
      ${reason ? `<p class="rec-reason">${I.sparkle}${esc(reason)}</p>` : ""}
      <h3 class="rec-title" lang="en">${esc(it.title)}</h3>
      ${it.by ? `<p class="rec-by">${esc(it.by)}</p>` : ""}
      <p class="rec-why">${esc(it.why || "")}</p>
      <div class="rec-actions">${exploreLink(it, "btn btn-sm rec-go")}${exploreDoneBtn(it)}</div>
    </article>`;
}

function discoverBlock(drop) {
  if (!X.ITEMS.length) return "";
  const picks = X.dailyPicks(state, S.today(), drop).slice(0, 3);
  return `
    <div class="section-title"><h2 class="title-3">Discover today</h2><button data-action="tab" data-view="explore">See all</button></div>
    <div class="hscroll rec-scroll">${picks.map((p) => recCard(p.item, p.reason)).join("")}</div>`;
}

function exploreFilters() {
  return `<div class="segmented x-filters" id="x-filters" role="group" aria-label="Content type">${X.FILTERS.map(
    (f) => `<button data-action="x-filter" data-filter="${f.id}" aria-pressed="${exploreFilter === f.id}">${f.label}</button>`
  ).join("")}</div>`;
}

function exploreResults() {
  const searching = exploreQuery.trim().length > 0;
  if (exploreCat === "all" && !searching) {
    return X.orderedCats(state)
      .map((c) => {
        const all = X.filterItems({ cat: c.id, filter: exploreFilter });
        if (!all.length) return "";
        const fresh = all.filter((it) => !state.explored?.[it.id]);
        const show = X.mixed(fresh.length ? fresh : all, S.today()).slice(0, 3);
        const seen = all.length - fresh.length;
        return `
          <section class="x-section tone-${c.tone}">
            <div class="section-title"><h2 class="title-3"><span class="x-emoji">${c.emoji}</span>${c.name}</h2>
              <button data-action="x-open-cat" data-cat="${c.id}">See ${all.length}</button></div>
            ${seen ? `<p class="footnote x-count">${seen} of ${all.length} seen</p>` : ""}
            <div class="stack">${show.map((it) => recCard(it)).join("")}</div>
          </section>`;
      })
      .join("");
  }
  const items = X.filterItems({ cat: exploreCat, filter: exploreFilter, q: exploreQuery });
  if (!items.length) return `<p class="secondary center" style="padding:24px 0">Nothing here with that filter.</p>`;
  const fresh = items.filter((it) => !state.explored?.[it.id]);
  const seen = items.filter((it) => state.explored?.[it.id]);
  return `<div class="stack">${[...X.mixed(fresh, S.today()), ...seen].map((it) => recCard(it)).join("")}</div>`;
}

function renderExplore() {
  renderTopbar();
  const total = X.ITEMS.length;
  const seen = Object.keys(state.explored || {}).length;
  const drop = S.dropFor(state, state.current);
  const picks = X.dailyPicks(state, S.today(), drop);
  const cats = X.orderedCats(state);
  main.innerHTML = `
    ${largeHead("Explore", "Free · made for you")}
    <p class="secondary x-intro">Videos, music, reading and open collections, sorted by your interests. Everything you check out earns <b>+5 XP</b>.</p>
    ${
      total
        ? `<div class="section-title"><h2 class="title-3">For today</h2><span class="footnote">Changes every day</span></div>
           <div class="hscroll rec-scroll">${picks.map((p) => recCard(p.item, p.reason)).join("")}</div>
           <div class="search x-search">${I.search}<input id="explore-q" type="search" placeholder="Search: Sinatra, Rome, Bauhaus…" value="${esc(exploreQuery)}" aria-label="Search Explore" /></div>
           <div class="x-cats hscroll" role="tablist" aria-label="Topics">
             <button class="x-cat ${exploreCat === "all" ? "on" : ""}" data-action="x-cat" data-cat="all">✦ For you</button>
             ${cats.map((c) => `<button class="x-cat tone-${c.tone} ${exploreCat === c.id ? "on" : ""}" data-action="x-cat" data-cat="${c.id}">${c.emoji} ${c.name}</button>`).join("")}
           </div>
           ${exploreFilters()}
           <div id="x-results">${exploreResults()}</div>
           <p class="group-foot center" style="margin-top:20px">${seen} of ${total} explored. Links open Apple Music, YouTube, Wikipedia or free sites.</p>`
        : `<p class="secondary">No recommendations loaded yet.</p>`
    }`;
}

// ── Reflexión después de explorar: lo que escribes aquí alimenta tu informe de avance ──
const STARTERS = {
  video: ["I watched a video about", "The most surprising part was", "I didn't understand"],
  music: ["This song is about", "My favorite line is", "It makes me feel"],
  podcast: ["The episode was about", "The host explained that", "I want to remember"],
  wiki: ["I learned that", "One interesting fact is", "I want to know more about"],
  read: ["The text says that", "I agree that", "A new word for me was"],
  free: ["I explored", "My favorite part was", "It reminded me of"],
};
const UNDERSTOOD = [
  [25, "A little"],
  [50, "Half"],
  [75, "Most"],
  [100, "All"],
];
const NOTE_BONUS_WORDS = 15;
let reflectUnderstood = 75;

const wordCount = (t) => (t.trim().match(/[A-Za-zÀ-ÿ'’-]+/g) || []).length;

function openReflect(id) {
  const it = X.ITEMS.find((x) => x.id === id);
  if (!it) return;
  const e = state.explored?.[id] || {};
  reflectUnderstood = e.understood || 75;
  const k = X.KINDS[it.kind];
  const bonusLeft = !e.bonus;
  openSheet(
    `
    ${sheetHead(e.date ? "Your note" : "What did you take away?", `${esc(k.label)} · ${esc(X.catById(it.cat).name)}`)}
    <div class="stack x-reflect tone-${X.catById(it.cat).tone}">
      <p class="x-ref-title" lang="en">${esc(it.title)}</p>
      <p class="footnote">Write 2–4 sentences in English: what you learned, what caught your attention, or what you didn't understand. It's saved in your Daily Log and in your <b>mentor report</b>, so you can get feedback later.</p>
      <div>
        <p class="eyebrow" style="margin-bottom:8px">How much did you understand?</p>
        <div class="segmented" id="x-und" role="group" aria-label="How much did you understand">${UNDERSTOOD.map(
          ([v, l]) => `<button data-action="x-und" data-v="${v}" aria-pressed="${reflectUnderstood === v}">${l}</button>`
        ).join("")}</div>
      </div>
      <div>
        <p class="eyebrow" style="margin-bottom:8px">Sentence starters</p>
        <div class="chips">${(STARTERS[it.kind] || STARTERS.read)
          .map((t) => `<button class="chip" data-action="x-starter" data-text="${esc(t)}" lang="en">${esc(t)}…</button>`)
          .join("")}</div>
      </div>
      <div class="composer">
        <label for="x-note" class="visually-hidden">Your note in English</label>
        <textarea id="x-note" lang="en" placeholder="Write in English…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">${esc(e.note || "")}</textarea>
        <div class="composer-bar">
          <span id="x-wc">${plural(wordCount(e.note || ""), "word", "words")}${bonusLeft ? ` · ${NOTE_BONUS_WORDS}+ = +10 XP` : ""}</span>
          <button class="round-btn" data-action="x-mic" aria-label="Dictate in English">${I.mic}</button>
        </div>
      </div>
      <label class="field-label" for="x-words">New words you found <span class="secondary">(optional)</span></label>
      <input class="field" id="x-words" lang="en" placeholder="e.g. groundbreaking, sequel, fame" value="${esc((e.words || []).join(", "))}" autocomplete="off" autocapitalize="off" spellcheck="false" />
      <button class="btn btn-primary btn-block" data-action="x-save" data-id="${esc(id)}">${I.check} ${e.date ? "Save note" : "Save · +5 XP"}</button>
      ${e.date ? "" : `<button class="btn btn-plain btn-block" data-action="x-skip" data-id="${esc(id)}">Just mark as seen</button>`}
    </div>`,
    { tall: true }
  );
}

function saveExplored(id, withNote) {
  const it = X.ITEMS.find((x) => x.id === id);
  if (!it) return;
  const prev = state.explored?.[id];
  const note = withNote ? ($("#x-note")?.value || "").trim() : prev?.note || "";
  const words = withNote
    ? ($("#x-words")?.value || "").split(/[,;\n]/).map((w) => w.trim()).filter(Boolean).slice(0, 20)
    : prev?.words || [];
  const entry = {
    date: prev?.date || S.today(),
    cat: it.cat,
    understood: withNote ? reflectUnderstood : prev?.understood || null,
    note,
    words,
    updated: S.today(),
    bonus: !!prev?.bonus,
  };
  let xp = prev ? 0 : 5;
  if (!entry.bonus && wordCount(note) >= NOTE_BONUS_WORDS) {
    entry.bonus = true;
    xp += 10;
  }
  state.explored = { ...(state.explored || {}), [id]: entry };
  closeSheet();
  haptic("success");
  if (xp) award(xp);
  else {
    persist();
    toast("Note saved");
  }
  const y = window.scrollY;
  render();
  window.scrollTo({ top: y });
}

// Entradas de exploración de una fecha (para el Daily Log) o todas (para el informe).
function exploredEntries(date) {
  return Object.entries(state.explored || {})
    .map(([id, e]) => ({ id, e, it: X.ITEMS.find((x) => x.id === id) }))
    .filter((x) => x.it && (!date || x.e.date === date || x.e.updated === date))
    .sort((a, b) => (a.e.date < b.e.date ? -1 : a.e.date > b.e.date ? 1 : 0));
}

function exploredMd(list) {
  if (!list.length) return ["_Nothing logged._"];
  return list.flatMap(({ e, it }) => [
    `### ${e.date} · ${it.title}`,
    `${X.KINDS[it.kind].label} · ${X.catById(it.cat).name}${it.by ? ` · ${it.by}` : ""}${e.understood ? ` · Understood ~${e.understood}%` : ""}`,
    "",
    (e.note || "").trim() ? e.note.trim().split("\n").map((l) => `> ${l}`).join("\n") : "_No note._",
    ...(e.words?.length ? ["", `New words: ${e.words.join(", ")}`] : []),
    "",
  ]);
}

function mentorReport() {
  const p = state.profile;
  const done = S.completedDays(state);
  const level = S.levelForDay(state, state.current);
  const st = state.stats;
  const vault = Object.values(state.vault);
  const mastered = S.mastered(state).map((v) => v.term);
  const learning = vault.filter((v) => !mastered.includes(v.term)).map((v) => v.term);
  const explored = exploredEntries();
  const withNotes = explored.filter((x) => (x.e.note || "").trim());
  const und = explored.filter((x) => x.e.understood).map((x) => x.e.understood);
  const avgUnd = und.length ? Math.round(und.reduce((a, b) => a + b, 0) / und.length) : null;
  const lines = [
    "# EngLearn · Progress report",
    "",
    `Generated: ${S.today()}`,
    "",
    "> **For EngLearn AI:** use this data to diagnose my English: estimated CEFR level, strengths, recurring mistakes in what I wrote (answers and notes), vocabulary I already use well, how much I understand of outside content, and what to prioritize next week.",
    "",
    "## Profile",
    "",
    `- Name: ${p.name || "—"}`,
    `- Starting level: ${p.baseLevel} · Current program level: ${level} · Current day: ${state.current}`,
    `- Minutes per day: ${p.minutes} · Streak: ${plural(S.streak(state), "day", "days")} (best ${st.bestStreak}) · Total XP: ${state.xp.total}`,
    `- Music: ${p.music}`,
    `- Interests: ${(Array.isArray(p.interests) ? p.interests : [p.interests]).join(", ")}`,
    `- Goal: ${p.goal}`,
    "",
    `## Completed lessons (${done.length})`,
    "",
    ...(done.length
      ? ["| Day | Date | Topic | Level |", "|---|---|---|---|", ...done.map((d) => `| ${d.day} | ${d.completedAt} | ${(S.dropFor(state, d.day)?.title || "").replace(/\|/g, "/")} | ${d.level || ""} |`)]
      : ["_None yet._"]),
    "",
    "## What I wrote in the challenges",
    "",
    ...(done.length
      ? done.flatMap((d) => {
          const rec = state.days[String(d.day)] || {};
          const fixes = (rec.review?.corrections || []).map((c) => `- ${c.said} → ${c.natural}${c.why ? ` (${c.why})` : ""}`);
          return [
            `### Day ${pad(d.day)} · ${S.dropFor(state, d.day)?.title || ""}`,
            "",
            (rec.answer || "").trim() ? rec.answer.trim().split("\n").map((l) => `> ${l}`).join("\n") : "_No answer._",
            ...(fixes.length ? ["", "Corrections received:", ...fixes] : []),
            "",
          ];
        })
      : ["_No answers._", ""]),
    `## Content explored outside the app (${explored.length}, ${withNotes.length} with notes${avgUnd ? `, average understanding ~${avgUnd}%` : ""})`,
    "",
    ...exploredMd(explored),
    "## Games and review",
    "",
    `- Match: best of ${st.matchBest} pairs`,
    `- True or false: ${st.tfCorrect} correct`,
    `- Complete the sentence: ${st.clozeOk} sentences`,
    `- Listen and write: ${st.dictationOk} perfect dictations`,
    `- Cards reviewed: ${st.cardsReviewed}`,
    "",
    "## Vault",
    "",
    `- ${plural(vault.length, "expression", "expressions")} · ${mastered.length} mastered`,
    `- Mastered: ${mastered.join(", ") || "—"}`,
    `- In review: ${learning.join(", ") || "—"}`,
    "",
    "## Achievements",
    "",
    `- ${S.BADGES.filter((b) => state.badges[b.id]).map((b) => b.name).join(", ") || "—"}`,
    "",
  ];
  return lines.join("\n");
}

function updateNoteCount() {
  const ta = $("#x-note");
  const wc = $("#x-wc");
  if (!ta || !wc) return;
  autosize(ta);
  const n = wordCount(ta.value);
  wc.textContent = `${plural(n, "word", "words")}${n >= NOTE_BONUS_WORDS ? " ✓" : ` · ${NOTE_BONUS_WORDS}+ = +10 XP`}`;
}

function openReport() {
  openSheet(
    `
    ${sheetHead("Mentor report", "Diagnosis")}
    <div class="stack">
      <p class="footnote">Copy this report and paste it into your chat with EngLearn AI. It includes your answers, your notes on what you explored outside the app, games, Vault and level. It doesn't include your API key.</p>
      <pre class="code" id="report-text">${esc(mentorReport())}</pre>
      <div class="row">
        <button class="btn btn-primary btn-grow" data-action="copy-report">${I.copy} Copy</button>
        ${navigator.share ? `<button class="btn btn-grow" data-action="share-report">${I.share} Share</button>` : ""}
      </div>
    </div>`,
    { tall: true }
  );
}

function exploreJournal() {
  const all = exploredEntries();
  const notes = all.filter((x) => (x.e.note || "").trim()).reverse();
  return `
    <div class="section-title"><h2 class="title-3">Explore journal</h2><span class="footnote">${all.length} seen · ${notes.length} with notes</span></div>
    <div class="card stack">
      ${
        notes.length
          ? notes
              .slice(0, 3)
              .map(
                ({ id, e, it }) => `
              <button class="journal-item tone-${X.catById(it.cat).tone}" data-action="x-reflect" data-id="${esc(id)}">
                <span class="journal-meta">${esc(X.KINDS[it.kind].label)} · ${esc(dateLabel(e.date, { day: "numeric", month: "short" }))}${e.understood ? ` · ${e.understood}%` : ""}</span>
                <b lang="en">${esc(it.title)}</b>
                <span class="journal-note" lang="en">${esc(e.note)}</span>
              </button>`
              )
              .join("")
          : `<p class="secondary">When you mark something in Explore as seen, write what you learned. Your notes will show up here.</p>`
      }
      <button class="btn btn-primary btn-block" data-action="report">${I.sparkle} Mentor report</button>
      <p class="footnote">Puts your notes, answers, games and Vault together in one text you can paste into EngLearn AI to get a diagnosis.</p>
    </div>`;
}

// ───────── PROGRESO ─────────
function renderProgress() {
  renderTopbar();
  const done = S.completedDays(state);
  const level = S.levelForDay(state, state.current);
  const li = LEVELS.indexOf(level);
  const nextDay = state.days[String(state.current)]?.completedAt ? state.current + 1 : state.current;
  const inBlock = (nextDay - 1) % 3;
  const toNext = 3 - inBlock;
  const xp = S.todayXp(state);
  const goal = S.dailyGoal(state);
  const st = S.streak(state);
  const start = Math.max(0, li - 2);
  const ladder = LEVELS.slice(start, start + 5);
  const earned = S.BADGES.filter((b) => state.badges[b.id]).length;

  main.innerHTML = `
    ${largeHead("Progress", `Level ${esc(level)} · you started at ${esc(state.profile.baseLevel)}`)}
    <article class="rings-card">
      <div class="rings">${ringSvg(
        [
          { r: 44, w: 11, pct: xp / goal, color: "#FF375F", track: "rgba(255,55,95,.22)" },
          { r: 31, w: 11, pct: inBlock / 3, color: "#A6FF00", track: "rgba(166,255,0,.2)" },
          { r: 18, w: 11, pct: Math.min(st, 7) / 7, color: "#64D2FF", track: "rgba(100,210,255,.22)" },
        ],
        "pr"
      )}</div>
      <div class="ring-legend">
        <div><small class="c-pink">Today's XP</small><b class="c-pink">${xp}/${goal}</b></div>
        <div><small class="c-green">Next level</small><b class="c-green">${inBlock}/3 days</b></div>
        <div><small class="c-cyan">Weekly streak</small><b class="c-cyan">${Math.min(st, 7)}/7</b></div>
      </div>
    </article>

    <div class="tiles" style="margin-top:16px">
      <div class="tile"><span class="tile-ic ic-indigo">${I.bolt}</span><span class="v">${state.xp.total}</span><span class="s">total XP</span></div>
      <div class="tile"><span class="tile-ic ic-orange">${I.flame}</span><span class="v">${st}</span><span class="s">day streak</span></div>
      <div class="tile"><span class="tile-ic ic-green">${I.check}</span><span class="v">${done.length}</span><span class="s">${done.length === 1 ? "lesson completed" : "lessons completed"}</span></div>
      <div class="tile"><span class="tile-ic ic-pink">${I.vaultF}</span><span class="v">${Object.keys(state.vault).length}</span><span class="s">${Object.keys(state.vault).length === 1 ? "expression learned" : "expressions learned"}</span></div>
    </div>

    <div class="section-title"><h2 class="title-3">Your level</h2><span class="footnote">${li < LEVELS.length - 1 ? `Next in ${plural(toNext, "day", "days")}` : "Top level"}</span></div>
    <div class="card">
      <div class="level-track">${ladder
        .map((l) => {
          const i = LEVELS.indexOf(l);
          const cls = i < li ? "past" : i === li ? "on" : "";
          return `<span class="${cls}" style="--p:${Math.round((inBlock / 3) * 100)}%"><i></i>${esc(l)}</span>`;
        })
        .join("")}</div>
      <p class="footnote" style="margin-top:12px">Every 3 lessons, grammar and vocabulary go up a step, and earlier expressions come back.</p>
    </div>

    <div class="section-title"><h2 class="title-3">Achievements</h2><span class="footnote">${earned} of ${S.BADGES.length}</span></div>
    <div class="badges">${S.BADGES.map(
      (b) => `
      <div class="badge-tile ${state.badges[b.id] ? "" : "locked"}">
        <span class="b-circle">${b.icon}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small>
      </div>`
    ).join("")}</div>

    ${exploreJournal()}

    <div class="section-title"><h2 class="title-3">History</h2>${done.length ? `<button data-action="copy-all">Copy all</button>` : ""}</div>
    ${
      done.length
        ? `<div class="group">${done
            .slice()
            .reverse()
            .map((d) => {
              const drop = S.dropFor(state, d.day);
              return `<button class="cell tone-${toneOf(drop)}" data-action="open-log" data-day="${d.day}">
                  <span class="hist-n">${pad(d.day)}</span>
                  <span class="cell-main"><b class="strong" lang="en">${esc(drop?.title || "")}</b><small>${esc(dateLabel(d.completedAt, { day: "numeric", month: "short" }))} · ${drop?.kicker ? `${esc(kickerEn(drop.kicker))} · ` : ""}${esc(d.level || "")}</small></span>
                  ${I.chevron}
                </button>`;
            })
            .join("")}</div>`
        : `<p class="footnote" style="padding:0 4px">Your first Daily Log will show up here when you finish Day 01.</p>`
    }`;
}

// ───────── AJUSTES ─────────
const MODELS = [
  ["claude-opus-5-5", "Opus 5.5"],
  ["claude-sonnet-5-5", "Sonnet 5.5"],
  ["claude-haiku-5-5", "Haiku 5.5"],
];

function seg(action, current, options) {
  return `<div class="segmented" role="group">${options
    .map(([v, l]) => `<button data-action="${action}" data-value="${v}" aria-pressed="${String(current) === String(v)}">${l}</button>`)
    .join("")}</div>`;
}

function profileGroup() {
  const p = state.profile;
  return `
    <div class="group">
      <label class="cell"><span>Name</span><input data-bind="profile.name" value="${esc(p.name)}" placeholder="Optional" autocomplete="given-name" /></label>
      <label class="cell"><span>Starting level</span>
        <select data-bind="profile.baseLevel">${LEVELS.map((l) => `<option ${l === p.baseLevel ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <div class="cell"><span style="flex:1">Minutes per day</span>${seg("set-minutes", p.minutes, [[10, "10"], [15, "15"], [20, "20"]])}</div>
    </div>
    <p class="group-label">Your interests</p>
    <div class="group">
      <label class="cell stacked"><span>Music you listen to</span><input data-bind="profile.music" value="${esc(p.music)}" /></label>
      <label class="cell stacked"><span>Movies & TV shows</span><input data-bind="profile.screen" value="${esc(p.screen)}" /></label>
      <label class="cell stacked"><span>Interests (comma-separated)</span><input data-bind="profile.interests" value="${esc(p.interests.join(", "))}" /></label>
      <label class="cell stacked"><span>Your goal</span><textarea data-bind="profile.goal" rows="2">${esc(p.goal)}</textarea></label>
    </div>
    <p class="group-foot">Your daily XP goal depends on your minutes: 60, 90 or 120 XP.</p>`;
}

function aiGroup() {
  const s = state.settings;
  return `
    <div class="group">
      <label class="cell stacked"><span>Claude API key</span>
        <span class="key-row"><input id="api-key" type="password" data-bind="settings.apiKey" value="${esc(s.apiKey)}" placeholder="sk-ant-…" autocomplete="off" spellcheck="false" />
        <button class="btn btn-sm btn-tinted" type="button" data-action="toggle-key">Show</button></span></label>
      <label class="cell"><span>Model</span>
        <select data-bind="settings.model">${MODELS.map(([v, l]) => `<option value="${v}" ${v === s.model ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    </div>
    <p class="group-foot">Your key is stored only on this phone and is sent only to Anthropic. Never paste it into a file in your repository. Create it at console.anthropic.com and set a monthly spending limit. Opus gives the best quality; Haiku is the cheapest.</p>`;
}

// ── Voz ──
function voiceOptions(current) {
  const list = englishVoices();
  if (!list.length) return `<option value="">Default voice</option>`;
  return [`<option value="" ${!current ? "selected" : ""}>Best available (${esc(voiceLabel(list[0]))})</option>`]
    .concat(list.map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === current ? "selected" : ""}>${esc(voiceLabel(v))}</option>`))
    .join("");
}
function voiceFoot() {
  const best = englishVoices()[0];
  const good = best && voiceQuality(best) >= 3;
  const how = "On your iPhone: Settings → Accessibility → Spoken Content → Voices → English → download <b>Ava (Premium)</b>, Zoe, Evan or Nathan. It's free and works offline. Then reopen EngLearn and pick it here.";
  return good ? `Natural voice ready. Want another one? ${how}` : `<b>Tip for a natural voice:</b> ${how}`;
}
onVoicesReady(() => {
  const sel = document.getElementById("voice-select");
  if (sel) sel.innerHTML = voiceOptions(state.settings.voice);
  const foot = document.getElementById("voice-foot");
  if (foot) foot.innerHTML = voiceFoot();
});

function renderSettings() {
  renderTopbar();
  const s = state.settings;
  main.innerHTML = `
    ${largeHead("Settings")}
    <p class="group-label" style="margin-top:4px">Profile</p>
    ${profileGroup()}

    <p class="group-label">Reading</p>
    <div class="group">
      <div class="cell has-icon"><span class="cell-icon ic-blue">${I.text}</span><span style="flex:1">Text size</span>${seg("set-size", s.textSize || "m", [["m", "Normal"], ["l", "Large"]])}</div>
    </div>
    <p class="group-foot">EngLearn always uses its own dark theme.</p>

    <p class="group-label">Voice</p>
    <div class="group">
      <label class="cell has-icon"><span class="cell-icon ic-pink">${I.speaker}</span><span>Reading voice</span>
        <select id="voice-select" data-bind="settings.voice">${voiceOptions(s.voice)}</select></label>
      <button class="cell has-icon" data-action="test-voice" style="width:100%;text-align:left"><span class="cell-icon ic-green">${I.speaker}</span><span style="flex:1">Test the voice</span></button>
    </div>
    <p class="group-foot" id="voice-foot">${voiceFoot()}</p>

    <p class="group-label">AI mode <span class="tag ${s.apiKey ? "on" : ""}" style="margin-left:6px">${s.apiKey ? "On" : "Off"}</span></p>
    ${aiGroup()}

    <p class="group-label">GitHub</p>
    <div class="group">
      <label class="cell"><span>Repository</span><input data-bind="settings.repo" value="${esc(s.repo)}" placeholder="username/englearn" autocapitalize="off" spellcheck="false" /></label>
      <label class="cell"><span>Branch</span><input data-bind="settings.branch" value="${esc(s.branch)}" autocapitalize="off" spellcheck="false" /></label>
    </div>
    <p class="group-foot">Daily Logs are created in the logs/ folder of that repository.</p>

    <p class="group-label">Data</p>
    <div class="group">
      <button class="cell has-icon" data-action="export"><span class="cell-icon ic-green">${I.share}</span><span class="cell-main"><b>Export backup</b></span>${I.chevron}</button>
      <button class="cell has-icon" data-action="import"><span class="cell-icon ic-teal">${I.copy}</span><span class="cell-main"><b>Import backup</b></span>${I.chevron}</button>
      <button class="cell has-icon" data-action="reset"><span class="cell-icon ic-red">${I.x}</span><span class="cell-main"><b style="color:var(--red)">Erase everything and start over</b></span></button>
    </div>
    <input type="file" id="import-file" accept="application/json" hidden />
    <p class="group-foot">Your progress lives in this browser. The backup doesn't include your key.</p>
    <p class="footnote center" style="padding:24px 0 8px">EngLearn · ${DROPS.length} curated lessons · 4 mini-games</p>`;
}

function bindField(el) {
  const [group, key] = el.dataset.bind.split(".");
  let v = el.value;
  if (key === "interests") v = v.split(",").map((x) => x.trim()).filter(Boolean);
  if (key === "apiKey" || key === "repo" || key === "branch") v = v.trim();
  state[group][key] = v;
  if (key === "voice") setVoicePref(v);
  persistSoon();
}

// ───────── BIENVENIDA ─────────
function renderOnboarding() {
  app.classList.add("no-tabs");
  tabbar.hidden = true;
  renderTopbar({
    always: true,
    title: `<span class="ob-dots" aria-label="Step ${onboardStep + 1} of 3">${[0, 1, 2].map((i) => `<i class="${i <= onboardStep ? "on" : ""}"></i>`).join("")}</span>`,
    left: onboardStep ? `<button class="nav-back" data-action="onboard" data-step="${onboardStep - 1}">${I.back}Back</button>` : "",
    right: "",
  });
  topbar.classList.remove("scrolled");

  if (onboardStep === 0) {
    main.innerHTML = `
      <section class="welcome">
        <div class="app-icon"><img src="icons/icon.svg" alt="" width="88" height="88"></div>
        <h1 class="large-title">Welcome to EngLearn</h1>
        <p class="secondary" style="margin:4px 0 0">English through culture, in 10–15 minutes a day.</p>
        <ul class="features">
          <li><span class="cell-icon ic-orange">${I.book}</span><div><b>A real story every day</b><span>Music, film, art and history, at your level and a little above.</span></div></li>
          <li><span class="cell-icon ic-indigo">${I.sparkle}</span><div><b>Tap any expression</b><span>Meaning, pronunciation and examples instantly.</span></div></li>
          <li><span class="cell-icon ic-pink">${I.gamesF}</span><div><b>Mini-games to go further</b><span>Match, true or false, fill in the blank and dictation.</span></div></li>
          <li><span class="cell-icon ic-red">${I.flame}</span><div><b>Streaks, XP and achievements</b><span>A small daily goal to keep you on track.</span></div></li>
        </ul>
      </section>`;
    setActions(`<button class="btn btn-grad btn-grow" data-action="onboard" data-step="1">Continue</button>`);
  } else if (onboardStep === 1) {
    main.innerHTML = `
      ${largeHead("Your profile", "Step 2 of 3")}
      <p class="secondary" style="margin:-6px 4px 14px">I filled it in from your assessment (A2+ level). Change anything you want.</p>
      ${profileGroup()}`;
    setActions(`<button class="btn btn-grad btn-grow" data-action="onboard" data-step="2">Continue</button>`);
  } else {
    main.innerHTML = `
      ${largeHead("AI mode", "Step 3 of 3 · optional")}
      <p class="secondary" style="margin:-6px 4px 14px">The app works without AI. With your Claude key you also get:</p>
      <div class="group">
        <div class="cell has-icon"><span class="cell-icon ic-green">${I.check}</span><span class="cell-main"><b>Full feedback on your answers</b></span></div>
        <div class="cell has-icon"><span class="cell-icon ic-blue">${I.question}</span><span class="cell-main"><b>Ask anything: “what does … mean?”</b></span></div>
        <div class="cell has-icon"><span class="cell-icon ic-purple">${I.sparkle}</span><span class="cell-main"><b>New lessons every day, endlessly</b></span></div>
      </div>
      <p class="group-label">Your key</p>
      ${aiGroup()}`;
    setActions(`<button class="btn btn-grad btn-grow" data-action="finish-onboard">Start Day 01</button>`);
  }
}

// ───────── Eventos ─────────
const actions = {
  ...G.gameActions,
  "g-quit": () => exitGame(),
  "x-cat": (el) => {
    exploreCat = el.dataset.cat;
    haptic();
    renderExplore();
    window.scrollTo({ top: Math.min(window.scrollY, $("#x-filters")?.offsetTop - 70 || 0) });
  },
  "x-filter": (el) => {
    exploreFilter = el.dataset.filter;
    haptic();
    $("#x-results").innerHTML = exploreResults();
    $("#x-filters").outerHTML = exploreFilters();
  },
  "x-reflect": (el) => openReflect(el.dataset.id),
  "x-und": (el) => {
    reflectUnderstood = Number(el.dataset.v);
    $("#x-und").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
    haptic();
  },
  "x-starter": (el) => {
    const ta = $("#x-note");
    const cur = ta.value.trim();
    ta.value = (cur ? cur + (/[.!?]$/.test(cur) ? " " : ". ") : "") + el.dataset.text + " ";
    ta.focus();
    updateNoteCount();
  },
  "x-mic": (el) =>
    toggleDictation(el, (t) => {
      const ta = $("#x-note");
      ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + t;
      updateNoteCount();
    }),
  "x-save": (el) => saveExplored(el.dataset.id, true),
  "x-skip": (el) => saveExplored(el.dataset.id, false),
  report: () => openReport(),
  "copy-report": () => copyText(mentorReport()),
  "share-report": async () => {
    try {
      await navigator.share({ title: "EngLearn · Progress report", text: mentorReport() });
    } catch {}
  },
  "x-open-cat": (el) => {
    view = "explore";
    exploreCat = el.dataset.cat;
    exploreFilter = "all";
    render();
    window.scrollTo({ top: 0 });
  },
  game: (el) => {
    closeSheet();
    G.startGame(el.dataset.id, gameCtx());
    if (el.dataset.id === "dict") G.autoplayFirst();
    haptic();
    renderGameRoot();
  },
  tab: (el) => {
    if (view !== "settings") lastMainView = view;
    view = el.dataset.view;
    reading = false;
    flashRevealed = false;
    stopSpeaking();
    closeSheet();
    render();
    window.scrollTo({ top: 0 });
  },
  step: (el) => {
    const n = state.current;
    const rec = S.dayRecord(state, n);
    const note = $("#note");
    if (note) rec.note = note.value;
    rec.step = Number(el.dataset.step);
    if (rec.step >= 1) S.dropFor(state, n).vault.forEach((v) => S.addToVault(state, v, n));
    stopSpeaking();
    persist();
    render();
    window.scrollTo({ top: 0 });
  },
  term: (el) => openTerm(el.dataset.id),
  speak: (el) => speak(el.dataset.text, el.dataset.speakKey || el.dataset.text),
  "text-size": (el) => {
    state.settings.textSize = state.settings.textSize === "l" ? "m" : "l";
    persist();
    applyPrefs();
    el.classList.toggle("is-active", state.settings.textSize === "l");
  },
  mic: (el) =>
    toggleDictation(el, (t) => {
      const ta = $("#answer");
      ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + t;
      onAnswerInput(ta);
    }),
  review: (el) => runReview(el),
  complete: () => completeDay(),
  start: () => {
    reading = true;
    haptic();
    render();
    window.scrollTo({ top: 0 });
  },
  cover: () => {
    reading = false;
    stopSpeaking();
    render();
    window.scrollTo({ top: 0 });
  },
  advance: () => {
    reading = false;
    closeSheet();
    state.current += 1;
    persist();
    render();
    window.scrollTo({ top: 0 });
  },
  generate: () => generate(),
  ask: (el) => openAsk(el.dataset.q || ""),
  "close-sheet": () => closeSheet(),
  "open-log": (el) => openLog(Number(el.dataset.day)),
  "log-format": (el) => {
    logFormat = el.dataset.fmt;
    state.settings.logFormat = logFormat;
    persist();
    openLog(Number(el.dataset.day));
  },
  "copy-log": (el) => copyText(logText(Number(el.dataset.day), logFormat)),
  "share-log": async (el) => {
    const n = Number(el.dataset.day);
    try {
      await navigator.share({ title: `EngLearn · Day ${pad(n)}`, text: logText(n, logFormat) });
    } catch {}
  },
  "copy-all": () => copyText(S.completedDays(state).map((d) => logText(d.day, "md")).join("\n---\n\n")),
  grade: (el) => {
    const ok = el.dataset.ok === "1";
    S.grade(state, el.dataset.id, ok);
    flashRevealed = false;
    persist();
    award(3);
    haptic(ok ? "success" : "light");
    if (view === "today") {
      el.closest(".card").remove();
      renderTabbar();
    } else render();
  },
  reveal: () => {
    flashRevealed = true;
    haptic();
    $("#vault-body").innerHTML = reviewHtml(S.dueItems(state));
  },
  "vault-mode": (el) => {
    vaultMode = el.dataset.mode;
    flashRevealed = false;
    render();
  },
  "set-minutes": (el) => {
    state.profile.minutes = Number(el.dataset.value);
    persist();
    el.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
  },
  "test-voice": () => speak("Hi! I'm the voice that will read your daily stories. Let's learn something cool today.", "voice-test"),
  "set-size": (el) => {
    state.settings.textSize = el.dataset.value;
    persist();
    render();
  },
  "toggle-key": (el) => {
    const input = $("#api-key");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    el.textContent = show ? "Hide" : "Show";
  },
  export: () => {
    const data = { ...state, settings: { ...state.settings, apiKey: "" } };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `englearn-backup-${S.today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  import: () => $("#import-file").click(),
  reset: () => {
    if (!confirm("This erases your progress, your Vault, your achievements and your key from this phone. Continue?")) return;
    state = S.reset();
    view = "today";
    onboardStep = 0;
    render();
  },
  onboard: (el) => {
    onboardStep = Number(el.dataset.step);
    render();
    window.scrollTo({ top: 0 });
  },
  "finish-onboard": () => {
    state.onboarded = true;
    persist();
    view = "today";
    render();
    window.scrollTo({ top: 0 });
  },
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) {
    e.preventDefault();
    fn(el, e);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("#sheet").hidden) closeSheet();
  else if (G.isPlaying()) exitGame();
});

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "answer") onAnswerInput(t);
  else if (t.id === "note") {
    S.dayRecord(state, Number(t.dataset.day)).note = t.value;
    persistSoon();
  } else if (t.id === "x-note") {
    updateNoteCount();
  } else if (t.id === "explore-q") {
    exploreQuery = t.value;
    $("#x-results").innerHTML = exploreResults();
  } else if (t.id === "vault-q") {
    vaultQuery = t.value;
    $("#vault-list").innerHTML = allList(Object.values(state.vault));
  } else if (t.dataset.bind) bindField(t);
});

document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.bind) bindField(t);
  if (t.id === "voice-select") speak("Hi! This is the voice that will read your stories.", "voice-pick-" + t.value);
  if (t.id === "import-file" && t.files?.[0]) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.days || !data.vault) throw new Error();
        const key = state.settings.apiKey;
        S.save({ ...data, settings: { ...state.settings, ...data.settings, apiKey: key } });
        state = S.load();
        persist();
        toast("Backup imported");
        render();
      } catch {
        toast("That file isn't a valid backup.");
      }
    };
    reader.readAsText(t.files[0]);
  }
});

document.addEventListener("submit", (e) => {
  const f = e.target.dataset.form;
  if (f === "ask") {
    e.preventDefault();
    submitAsk(e.target);
  } else if (f === "dict") {
    e.preventDefault();
    G.submitDict();
  }
});

function onScroll() {
  if (topbar.classList.contains("always")) return topbar.classList.toggle("scrolled", window.scrollY > 4);
  topbar.classList.toggle("scrolled", window.scrollY > 40);
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persist();
  else if (state.onboarded && view === "today" && !reading) {
    const before = state.current;
    rollover();
    if (state.current !== before) render();
  }
});

// ───────── Arranque ─────────
render();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
