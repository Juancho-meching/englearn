// CultureFluent — app principal (vanilla JS, sin build; lista para GitHub Pages).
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
  if (!S.save(state)) toast("No se pudo guardar en este navegador (¿modo privado?).");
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
    setTimeout(() => toast("🎯 ¡Meta diaria cumplida!"), 400);
  }
  if (!silentBadges) res.newBadges.forEach((b, i) => setTimeout(() => toast(`${b.icon} Logro desbloqueado: <b>${esc(b.name)}</b>`), 1200 + i * 2800));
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
  return `<div class="goal-ring ${size}" title="XP de hoy">
    ${ringSvg([{ r: 42, w: 13, pct: xp / goal, grad: ["#FF2D55", "#FF9500"] }], "gr" + size)}
    <b>${xp}<small>/${goal}</small></b>
  </div>`;
}

// ───────── Fechas ─────────
function dateLabel(iso, opts = { weekday: "long", day: "numeric", month: "long" }) {
  const [y, m, d] = (iso || S.today()).split("-").map(Number);
  return new Intl.DateTimeFormat("es", opts).format(new Date(y, m - 1, d)).replace(",", "");
}

function greeting() {
  const h = new Date().getHours();
  const g = h < 5 ? "Buenas noches" : h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  const name = (state.profile.name || "").trim();
  return name ? `${g}, ${esc(name)}` : g;
}

// ───────── Render raíz ─────────
const TITLES = { today: "Hoy", explore: "Explorar", games: "Juegos", vault: "Bóveda", progress: "Progreso", settings: "Ajustes" };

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
    <span class="stat-pill fire ${st ? "" : "off"}" title="Racha">${I.flame}${st}</span>
    <span class="stat-pill xp" title="XP total">${I.bolt}${state.xp.total}</span>`;
  if (opts.left === undefined) {
    opts.left =
      view === "settings"
        ? `<button class="nav-back" data-action="tab" data-view="${lastMainView}">${I.back}${TITLES[lastMainView] || "Atrás"}</button>`
        : `<button class="nav-btn" data-action="tab" data-view="settings" aria-label="Ajustes">${I.settings}</button>`;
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
    ["today", "Hoy", I.today, I.todayF],
    ["explore", "Explorar", I.explore, I.exploreF],
    ["games", "Juegos", I.games, I.gamesF],
    ["vault", "Bóveda", I.vault, I.vaultF, due],
    ["progress", "Progreso", I.progress, I.progressF],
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
const STEPS = ["Historia", "Bóveda", "Media", "Reto", "Cierre"];
const TONES = { música: "music", cine: "film", arte: "art", historia: "history", mitología: "myth", ciencia: "science", diseño: "design", gastronomía: "food", sociedad: "history", lenguaje: "myth", tecnología: "tech", deporte: "sport" };
const toneOf = (drop) => TONES[(drop?.kicker || "").split("·")[0].trim().toLowerCase()] || "neutral";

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
    <div class="section-title"><h2 class="title-3">Practica más</h2><button data-action="tab" data-view="games">Ver todo</button></div>
    <div class="hscroll">${G.GAMES.map(gameTile).join("")}</div>
    ${discoverBlock(drop)}
    ${talkBlock()}
    ${
      drop && !rec.completedAt
        ? `<div class="section-title"><h2 class="title-3">Hoy te llevas</h2></div>
           <div class="card"><div class="chips">${drop.vault.map((v) => `<span class="chip tint" lang="en">${esc(v.term)}</span>`).join("")}</div>
           <p class="footnote" style="margin-top:12px">Phrasal verbs y expresiones que usan los nativos. Al terminar pasan a tu bóveda.</p></div>`
        : ""
    }`;
}

function weekStrip() {
  const t = S.today();
  const dow = (new Date().getDay() + 6) % 7;
  const monday = S.addDays(t, -dow);
  const done = new Set(S.completedDays(state).map((d) => d.completedAt));
  const labels = ["L", "M", "M", "J", "V", "S", "D"];
  return `<ol class="week" aria-label="Esta semana">${labels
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
        <span class="hero-kicker">Día ${pad(n)} · ${esc(drop.kicker)}</span>
        ${done ? `<span class="hero-tag done-pill">${I.check} Hecho</span>` : `<span class="hero-tag">${drop.minutes} min</span>`}
      </div>
      <div class="hero-body">
        <h2 class="hero-title" lang="en">${esc(drop.title)}</h2>
        ${drop.forYou ? `<p class="hero-for">${I.sparkle}${esc(drop.forYou)}</p>` : ""}
        <div class="hero-meta">
          <span>Nivel ${esc(level)}</span>
          <span>${done ? "+50 XP ganados" : started ? `Paso ${step + 1} de 5` : "5 pasos · +50 XP"}</span>
          ${drop.generated ? "<span>IA</span>" : ""}
        </div>
        ${started && !done ? `<div class="hero-progress"><i style="width:${Math.round((step / 5) * 100)}%"></i></div>` : ""}
        <div class="hero-cta">
          ${
            done
              ? `<button class="btn btn-block" data-action="open-log" data-day="${n}">${I.commit} Ver Daily Log</button>
                 <p class="hero-sub">El Día ${pad(n + 1)} se abre mañana · <button data-action="advance">Adelantarlo</button></p>`
              : `<button class="btn btn-block" data-action="start">${started ? `Continuar · ${STEPS[step]}` : "Empezar"} ${I.arrowR}</button>`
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
        <span class="cell-main"><b class="strong">${plural(due, "expresión", "expresiones")} para repasar</b><small>2 minutos · +3 XP cada una</small></span>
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
        <button class="round-btn tint" data-action="speak" data-text="${esc(talk.en)}" data-speak-key="talk" aria-label="Escuchar la frase">${I.speaker}</button>
      </div>
      <p class="talk-q" lang="en">“${esc(talk.en)}”</p>
      <p class="footnote">${esc(talk.es)}</p>
    </article>`;
}

function talkBlock() {
  const last = S.completedDays(state).slice(-1)[0];
  const talk = last ? S.dropFor(state, last.day)?.smalltalk : null;
  return talk ? `<div class="section-title"><h2 class="title-3">Úsalo hoy</h2></div>${talkCard(talk, "Frase para conversar")}` : "";
}

let generating = false;
function noDropCard(n) {
  const hasAi = !!state.settings.apiKey;
  return hasAi
    ? `<article class="hero tone-neutral" style="min-height:300px">
        <div class="hero-top"><span class="hero-kicker">Día ${pad(n)} · ${esc(S.levelForDay(state, n))}</span><span class="hero-tag">IA</span></div>
        <div class="hero-body">
          <h2 class="hero-title">Tu próxima cápsula está por escribirse</h2>
          <p class="hero-for">Una historia nueva según tus gustos, reciclando lo que ya aprendiste.</p>
          <div class="hero-cta"><button class="btn btn-block" data-action="generate" ${generating ? 'aria-busy="true"' : ""}>
            ${generating ? '<span class="spinner"></span> Escribiendo… (20–60 s)' : `Crear el Día ${pad(n)}`}</button></div>
        </div>
      </article>`
    : `<article class="hero tone-neutral" style="min-height:300px">
        <div class="hero-top"><span class="hero-kicker">Temporada 1 completada</span><span class="hero-tag">🏁</span></div>
        <div class="hero-body">
          <h2 class="hero-title">Terminaste las ${DROPS.length} cápsulas curadas</h2>
          <p class="hero-for">Activa el modo IA para tener cápsulas nuevas cada día. Mientras, sigue con los juegos y tu bóveda.</p>
          <div class="hero-cta"><button class="btn btn-block" data-action="tab" data-view="settings">Activar modo IA</button></div>
        </div>
      </article>`;
}

// ───────── Lector de la cápsula ─────────
function renderReader(n, drop, rec) {
  const step = rec.step || 0;
  const level = S.levelForDay(state, n);
  renderTopbar({
    always: true,
    title: `Día ${pad(n)}`,
    left: `<button class="nav-back" data-action="cover">${I.back}Hoy</button>`,
    right: `<button class="round-btn tint" data-action="ask" aria-label="Hacer una pregunta">${I.question}</button>`,
  });
  main.innerHTML = `
    <div class="tone-${toneOf(drop)}">
      <nav class="story-bars" aria-label="Partes de la cápsula">
        ${STEPS.map(
          (s, i) => `<button class="${i < step ? "done" : ""} ${i === step ? "current" : ""}" data-action="step" data-step="${i}" ${i === step ? 'aria-current="step"' : ""}><i></i>${s}</button>`
        ).join("")}
      </nav>
      <h1 class="reader-title" lang="en">${esc(drop.title)}</h1>
      <div class="reader-meta">
        <span class="meta-chip grad">${esc(drop.kicker)}</span>
        <span class="meta-chip">Nivel ${esc(level)}</span>
        <span class="meta-chip">${drop.minutes} min</span>
        ${drop.generated ? '<span class="tag ai">IA</span>' : ""}
      </div>
      ${[sectionHook, sectionVault, sectionMedia, sectionChallenge, sectionClose][step](drop, rec, n)}
    </div>`;

  const back = step > 0 ? `<button class="btn" data-action="step" data-step="${step - 1}" aria-label="Anterior" style="padding:0 16px">${I.back}</button>` : "";
  if (step < 3) setActions(`${back}<button class="btn btn-grad btn-grow" data-action="step" data-step="${step + 1}">Continuar ${I.arrowR}</button>`);
  else if (step === 3) setActions(`${back}<button class="btn btn-grad btn-grow" data-action="step" data-step="4">Ir al cierre ${I.arrowR}</button>`);
  else setActions(`${back}<button class="btn btn-green btn-grow" data-action="complete">${I.check} Completar · +50 XP</button>`);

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
        <p class="eyebrow">1 · La historia</p>
        <div class="row" style="gap:8px">
          <button class="round-btn ${state.settings.textSize === "l" ? "is-active" : ""}" data-action="text-size" aria-label="Cambiar tamaño de letra">${I.text}</button>
          <button class="round-btn tint" data-action="speak" data-text="${esc(storyText)}" data-speak-key="story" data-toggle-icon="1" aria-label="Escuchar la historia">${I.speaker}</button>
        </div>
      </div>
      <p class="hint">${I.tap}Toca las palabras resaltadas para ver qué significan.</p>
      <div class="story" lang="en">${drop.hook.map((p) => `<p>${markup(p)}</p>`).join("")}</div>
      <aside class="card fact" style="margin-top:6px">
        <span class="cell-icon ic-grad">${I.sparkle}</span>
        <div><p class="eyebrow">Dato para conversar</p><p>${esc(drop.fact)}</p></div>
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
        <button class="round-btn tint" data-action="speak" data-text="${esc(item.term)}" data-speak-key="t-${esc(item.id)}" aria-label="Escuchar pronunciación">${I.speaker}</button>
      </div>
      <p class="meaning">${esc(item.meaning)}</p>
      <ul class="examples">
        ${item.examples
          .map(
            (ex, i) => `
          <li>
            <span class="label">${ex.kind === "daily" ? "En la vida diaria" : "En cine y música"}</span>
            <span class="ex-row"><span class="en" lang="en">${highlight(ex.en, item.match)}</span>
            <button class="round-btn sm" data-action="speak" data-text="${esc(ex.en)}" data-speak-key="e-${esc(item.id)}-${i}" aria-label="Escuchar ejemplo">${I.speaker}</button></span>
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
      <div class="sec-head"><p class="eyebrow">2 · Tu bóveda de hoy</p><span class="footnote">${drop.vault.length} expresiones</span></div>
      ${drop.vault.map((v) => vaultCard(v)).join("")}
      ${
        recycle.length
          ? `<p class="eyebrow" style="margin-top:10px">Repaso de días anteriores</p>
             ${recycle
               .map(
                 (v) => `
               <article class="card">
                 <h3 class="title-3" lang="en">${esc(v.term)}</h3>
                 <p class="meaning" style="margin-top:4px">${esc(v.meaning)}</p>
                 <div class="row" style="margin-top:12px">
                   <button class="btn btn-sm btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="0">Otra vez</button>
                   <button class="btn btn-sm btn-primary btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="1">La recuerdo</button>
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

function mediaIcon(m) {
  const t = (m.type || "").toLowerCase();
  return t.includes("podcast") ? I.podcast : t.includes("película") ? I.video : I.music;
}

function sectionMedia(drop) {
  const m = drop.media;
  return `
    <section class="stack-lg">
      <p class="eyebrow" style="margin-bottom:-8px">3 · Para escuchar y ver</p>
      <article class="card media-card">
        <div class="media-top">
          <span class="media-art">${mediaIcon(m)}</span>
          <div><p class="eyebrow">${esc(m.type)}</p><h2 class="media-title" lang="en">${esc(m.title)}</h2><p class="media-by">${esc(m.artist)} · ${esc(m.year)}</p></div>
        </div>
        <p class="media-why">${esc(m.why)}</p>
        <div class="media-links">${mediaLinks(m)}</div>
      </article>
      <div class="card">
        <h3 class="headline" style="margin-bottom:14px">Qué notar exactamente</h3>
        <ol class="numbered">${m.notice.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ol>
      </div>
      <div class="card">
        <div class="row-between"><p class="eyebrow tint">Mini-regla</p>
          <button class="round-btn tint" data-action="speak" data-text="${esc(m.tip.example)}" data-speak-key="tip" aria-label="Escuchar">${I.speaker}</button></div>
        <p class="headline" style="margin-top:6px">${esc(m.tip.rule)}</p>
        <p class="en" lang="en" style="margin:10px 0 2px">${esc(m.tip.example)}</p>
        <p class="footnote">${esc(m.tip.es)}</p>
      </div>
      ${
        drop.deeper
          ? `<div class="group">
              <a class="cell has-icon" href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(drop.deeper.query)}" target="_blank" rel="noopener">
                <span class="cell-icon ic-gray">${I.search}</span>
                <span class="cell-main"><b class="strong">Para seguir la pista</b><small>${esc(drop.deeper.label)} · Wikipedia en inglés</small></span>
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
        <div class="row-between"><p class="eyebrow tint">4 · Micro-reto</p>
          <button class="round-btn tint" data-action="speak" data-text="${esc(c.prompt)}" data-speak-key="prompt" aria-label="Escuchar la pregunta">${I.speaker}</button></div>
        <p class="prompt" lang="en" style="margin-top:8px">${esc(c.prompt)}</p>
      </div>
      <div class="stack">
        <div><p class="eyebrow" style="margin-bottom:8px">Usa estas</p>
          <div class="chips">${c.required.map((r, i) => `<span class="chip" data-req="${i}">${I.check}${esc(r.label)}</span>`).join("")}</div></div>
        ${
          c.pickOne
            ? `<div><p class="eyebrow" style="margin-bottom:8px">Y al menos una de hoy</p>
                <div class="chips">${drop.vault.map((v) => `<span class="chip" data-vid="${esc(v.id)}">${I.check}${esc(v.term)}</span>`).join("")}</div></div>`
            : ""
        }
      </div>
      <div class="composer">
        <label for="answer" class="visually-hidden">Tu respuesta en inglés</label>
        <textarea id="answer" lang="en" placeholder="Write your answer here…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">${esc(rec.answer)}</textarea>
        <div class="composer-bar">
          <span id="wc">0 palabras</span>
          <div class="row" style="gap:8px">
            <button class="round-btn" data-action="mic" aria-label="Dictar en inglés">${I.mic}</button>
            <button class="btn btn-sm btn-primary" data-action="review" id="review-btn">Revisar · +15 XP</button>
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
        <span class="said" lang="en"><span class="lbl">Dijiste</span><span>${esc(f.said)}</span></span>
        <span class="natural" lang="en"><span class="lbl">Natural</span><span>${esc(f.natural)}</span></span>
        <span class="why">${esc(f.why)}</span>
      </div>`
    )
    .join("");
  return `
    <article class="card stack">
      <div class="row-between"><p class="eyebrow">Corrección</p><span class="tag ${r.mode === "ai" ? "ai" : ""}">${r.mode === "ai" ? "IA" : "Revisión básica"}</span></div>
      <p class="verdict-text">${esc(r.verdict)}</p>
      ${r.used?.length ? `<div class="chips">${r.used.map((u) => `<span class="chip ok">${I.check}${esc(u)}</span>`).join("")}</div>` : ""}
      ${fixes ? `<div>${fixes}</div>` : ""}
      ${
        r.natural
          ? `<div class="stack" style="gap:8px">
              <div class="row-between"><p class="eyebrow">Así sonaría natural</p>
              <button class="round-btn tint" data-action="speak" data-text="${esc(r.natural)}" data-speak-key="natural" aria-label="Escuchar versión natural">${I.speaker}</button></div>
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
        <h2 class="title-2">¡Casi listo!</h2>
        <p style="margin:0;opacity:.92">Hoy te llevas ${plural(drop.vault.length, "expresión nueva", "expresiones nuevas")}.</p>
        <div class="chips">${drop.vault.map((v) => `<span class="chip" lang="en">${esc(v.term)}</span>`).join("")}</div>
      </article>
      ${drop.smalltalk ? talkCard(drop.smalltalk, "Úsalo en una conversación") : ""}
      ${
        noAnswer
          ? `<div class="note">Todavía no respondiste el reto. Puedes guardar así, pero escribir es donde más se aprende.
               <div style="margin-top:10px"><button class="btn btn-sm" data-action="step" data-step="3">Ir al reto</button></div></div>`
          : ""
      }
      <div>
        <p class="group-label" style="margin-top:0">Notas personales</p>
        <textarea class="field" id="note" data-day="${n}" placeholder="¿Qué te costó? ¿Qué quieres recordar?">${esc(rec.note)}</textarea>
        <p class="group-foot">Opcional. Aparecerán en tu Daily Log.</p>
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
  if (wc) wc.textContent = plural(words, "palabra", "palabras");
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
  if (text.split(/\s+/).filter(Boolean).length < 5) return toast("Escribe al menos una o dos oraciones.");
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
      btn.textContent = "Revisar";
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
    toast(esc(err.message || "No se pudo crear la cápsula."));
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
    ${sheetHead(`<span lang="en">${esc(item.term)}</span>`, "Expresión")}
    ${vaultCard(item, { hideTitle: true })}
    <button class="btn btn-tinted btn-block" style="margin-top:12px" data-action="ask" data-q="${esc(`¿Cómo y cuándo se usa «${item.term}»?`)}">${I.question} Tengo otra duda sobre esto</button>`);
}

function openAsk(prefill = "") {
  const hasAi = !!state.settings.apiKey;
  openSheet(`
    ${sheetHead("¿Qué no entendiste?", "Pregunta rápida")}
    <form class="stack" data-form="ask">
      <textarea class="field" id="ask-q" rows="3" placeholder="Ej.: ¿Qué significa «anyway»?">${esc(prefill)}</textarea>
      <button class="btn btn-primary btn-block" type="submit">Preguntar</button>
      ${hasAi ? "" : '<p class="footnote">Sin modo IA busco en tu bóveda y en la cápsula de hoy. Para preguntas libres, activa el modo IA en Ajustes.</p>'}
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
    out.innerHTML = local ? vaultCard(local) : '<div class="note neutral">No encontré esa expresión en tu bóveda. Activa el modo IA en Ajustes para preguntar lo que quieras.</div>';
    return;
  }
  btn.setAttribute("aria-busy", "true");
  btn.innerHTML = '<span class="spinner"></span> Pensando…';
  try {
    const { ask } = await import("./ai.js");
    const answer = await ask({ apiKey: state.settings.apiKey, model: state.settings.model, question: q, context: drop ? drop.hook.map(plain).join(" ") : "", level: S.levelForDay(state, state.current) });
    out.innerHTML = `<div class="card"><p class="eyebrow" style="margin-bottom:8px">Respuesta</p><div class="answer">${esc(answer)}</div></div>`;
  } catch (err) {
    out.innerHTML = `<div class="note">${esc(err.message)}</div>`;
  } finally {
    btn.removeAttribute("aria-busy");
    btn.textContent = "Preguntar";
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
    fecha: date,
    dia: n,
    nivel_estimado: rec.level || S.levelForDay(state, n),
    tema_cultural: drop ? `${drop.title} (${drop.kicker})` : "",
    vocabulario_del_dia: drop ? drop.vault.map((v) => v.term) : [],
    vocabulario_dominado: S.mastered(state).map((v) => v.term),
    frase_para_conversar: drop?.smalltalk?.en || "",
    xp_del_dia: state.xp.byDate[date] || 0,
    respuesta_reto: (rec.answer || "").trim(),
    notas_de_mejora: [...corrections, ...tips, ...(rec.note?.trim() ? [`Nota personal: ${rec.note.trim()}`] : [])],
    explorado: exploredEntries(date).map(({ e, it }) => ({
      titulo: it.title,
      tipo: X.KINDS[it.kind].label,
      area: X.catById(it.cat).name,
      entendido: e.understood ? `${e.understood}%` : null,
      nota: (e.note || "").trim(),
      palabras_nuevas: e.words || [],
    })),
  };
}

function logText(n, fmt) {
  const d = logData(n);
  if (fmt === "json") return JSON.stringify(d, null, 2) + "\n";
  return [
    `# Día ${pad(d.dia)} · ${d.fecha}`,
    "",
    "| Campo | Valor |",
    "|---|---|",
    `| Fecha | ${d.fecha} |`,
    `| Día # | ${d.dia} |`,
    `| Nivel estimado | ${d.nivel_estimado} |`,
    `| Tema cultural | ${d.tema_cultural.replace(/\|/g, "/")} |`,
    `| Vocabulario del día | ${d.vocabulario_del_dia.join(", ")} |`,
    `| Vocabulario dominado | ${d.vocabulario_dominado.length ? d.vocabulario_dominado.join(", ") : "—"} |`,
    ...(d.frase_para_conversar ? [`| Frase para conversar | ${d.frase_para_conversar.replace(/\|/g, "/")} |`] : []),
    `| XP del día | ${d.xp_del_dia} |`,
    "",
    "## Reto",
    "",
    d.respuesta_reto ? d.respuesta_reto.split("\n").map((l) => `> ${l}`).join("\n") : "_Sin respuesta._",
    "",
    "## Notas de mejora",
    "",
    d.notas_de_mejora.length ? d.notas_de_mejora.map((x) => `- ${x}`).join("\n") : "- —",
    "",
    "## Explorado fuera de la app",
    "",
    ...exploredMd(exploredEntries(d.fecha)),
  ].join("\n");
}

function githubUrl(n, fmt) {
  const repo = state.settings.repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return null;
  const d = logData(n);
  const filename = `logs/${d.fecha}-dia-${pad(n)}.${fmt === "json" ? "json" : "md"}`;
  const branch = encodeURIComponent(state.settings.branch || "main");
  return `https://github.com/${repo}/new/${branch}?filename=${encodeURIComponent(filename)}&value=${encodeURIComponent(logText(n, fmt))}`;
}

function openLog(n, justDone = false) {
  const url = githubUrl(n, logFormat);
  openSheet(`
    ${sheetHead(justDone ? "¡Día completado! 🎉" : "Daily Log", `Día ${pad(n)}`)}
    <div class="stack">
      <div class="segmented" role="group" aria-label="Formato">
        <button data-action="log-format" data-fmt="md" data-day="${n}" aria-pressed="${logFormat === "md"}">Markdown</button>
        <button data-action="log-format" data-fmt="json" data-day="${n}" aria-pressed="${logFormat === "json"}">JSON</button>
      </div>
      <pre class="code" id="log-text">${esc(logText(n, logFormat))}</pre>
      <div class="row">
        <button class="btn btn-grow" data-action="copy-log" data-day="${n}">${I.copy} Copiar</button>
        ${navigator.share ? `<button class="btn btn-grow" data-action="share-log" data-day="${n}">${I.share} Compartir</button>` : ""}
      </div>
      ${
        url
          ? `<a class="btn btn-primary btn-block" href="${esc(url)}" target="_blank" rel="noopener">${I.commit} Crear archivo en GitHub</a>
             <p class="footnote">Se abre GitHub con el archivo listo en <b>logs/</b>. Solo toca «Commit changes».</p>`
          : `<div class="note neutral">Configura tu repositorio en <button class="link" data-action="tab" data-view="settings">Ajustes</button> para subir el log con un toque.</div>`
      }
      ${
        justDone
          ? `<div class="group" style="margin-top:6px">
              <button class="cell has-icon" data-action="tab" data-view="games">
                <span class="cell-icon ic-pink">${I.gamesF}</span>
                <span class="cell-main"><b class="strong">¿Te quedaste con ganas?</b><small>Sigue con un minijuego y suma XP</small></span>${I.chevron}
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
    ${largeHead("Juegos", "Practica cuando quieras")}
    <div class="card xp-banner">
      ${goalRing("big")}
      <div>
        <p class="headline">${xp >= goal ? "Meta de hoy cumplida 🎯" : `Te faltan ${goal - xp} XP para tu meta`}</p>
        <p class="footnote" style="margin-top:3px">Cada partida corta suma XP y repasa tus expresiones. Los datos curiosos son nuevos cada vez.</p>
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
    <p class="group-foot center" style="margin-top:16px">Los juegos usan las expresiones de tu bóveda. Si aún tienes pocas, se suman las de las próximas cápsulas.</p>`;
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
  return `<span class="boxes" aria-label="Memoria ${n} de 6">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
}

function renderVault() {
  renderTopbar();
  const all = Object.values(state.vault);
  const due = S.dueItems(state);
  const mastered = S.mastered(state).length;
  main.innerHTML = `
    ${largeHead("Bóveda", `${plural(all.length, "expresión", "expresiones")} · ${mastered} dominadas`)}
    <div class="segmented" role="group" aria-label="Vista" style="margin-bottom:16px">
      <button data-action="vault-mode" data-mode="review" aria-pressed="${vaultMode === "review"}">Repasar${due.length ? ` (${due.length})` : ""}</button>
      <button data-action="vault-mode" data-mode="all" aria-pressed="${vaultMode === "all"}">Todas</button>
    </div>
    <div id="vault-body">${vaultMode === "review" ? reviewHtml(due) : allHtml(all)}</div>`;
}

function reviewHtml(due) {
  if (!Object.keys(state.vault).length)
    return `<div class="empty"><div class="big-emoji">📚</div><h2 class="title-2">Aún está vacía</h2><p>Las expresiones de cada cápsula llegan aquí y vuelven justo antes de que las olvides.</p></div>`;
  if (!due.length)
    return `<div class="empty"><div class="big-emoji">✨</div><h2 class="title-2">Nada pendiente hoy</h2><p>Cada expresión vuelve en 1, 2, 4, 7, 15 y 30 días mientras la recuerdes.</p>
      <button class="btn btn-tinted" style="margin-top:18px" data-action="game" data-id="match">Jugar Match contrarreloj</button></div>`;
  const v = due[0];
  return `
    <article class="card flash">
      <div>
        <div class="row-between"><p class="eyebrow">Día ${pad(v.day)} · ${boxes(v.box)}</p><span class="footnote">${due.length} pendientes</span></div>
        <h2 class="term-title" lang="en" style="margin-top:14px">${esc(v.term)}</h2>
        <span class="pron">${esc(v.pron)}</span>
      </div>
      ${
        flashRevealed
          ? `<div class="stack" style="gap:10px">
              <p class="meaning">${esc(v.meaning)}</p>
              <ul class="examples">${v.examples.map((ex) => `<li><span class="en" lang="en">${highlight(ex.en, v.match)}</span></li>`).join("")}</ul>
            </div>`
          : `<p class="secondary" style="margin:0">¿Qué significa? Dilo en voz alta, inventa una frase y luego compruébalo.</p>`
      }
      <div class="row">
        <button class="round-btn tint" style="width:50px;height:50px" data-action="speak" data-text="${esc(v.term)}" data-speak-key="flash" aria-label="Escuchar">${I.speaker}</button>
        ${
          flashRevealed
            ? `<button class="btn btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="0">Otra vez</button>
               <button class="btn btn-green btn-grow" data-action="grade" data-id="${esc(v.id)}" data-ok="1">La sabía</button>`
            : `<button class="btn btn-primary btn-grow" data-action="reveal">Mostrar significado</button>`
        }
      </div>
    </article>`;
}

function allHtml(all) {
  if (!all.length) return reviewHtml([]);
  return `
    <div class="search">${I.search}<input id="vault-q" type="search" placeholder="Buscar" value="${esc(vaultQuery)}" aria-label="Buscar en la bóveda" /></div>
    <div id="vault-list">${allList(all)}</div>`;
}

function allList(all) {
  const q = vaultQuery.trim().toLowerCase();
  const items = all
    .filter((v) => !q || v.term.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q))
    .sort((a, b) => b.day - a.day || a.term.localeCompare(b.term));
  if (!items.length) return `<p class="secondary center" style="padding:16px 0">Sin resultados.</p>`;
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
const KIND_ICON = { video: () => I.video, music: () => I.music, podcast: () => I.podcast, wiki: () => I.globe, read: () => I.book, free: () => I.gift };

function exploreLink(it, cls = "btn btn-sm") {
  const k = X.KINDS[it.kind];
  return `<a class="${cls}" href="${esc(X.linkFor(it))}" target="_blank" rel="noopener noreferrer">${KIND_ICON[it.kind]()} ${esc(k.action)} ${I.ext}</a>`;
}

function exploreDoneBtn(it) {
  const e = state.explored?.[it.id];
  if (!e) return `<button class="btn btn-sm btn-plain" data-action="x-reflect" data-id="${esc(it.id)}">${I.check} Ya lo vi · +5 XP</button>`;
  const has = !!(e.note || "").trim();
  return `<button class="chip ok x-seen" data-action="x-reflect" data-id="${esc(it.id)}">${I.check} Visto · ${has ? "Ver nota" : "Añadir nota"}</button>`;
}

function recCard(it, reason = "") {
  const c = X.catById(it.cat);
  const k = X.KINDS[it.kind];
  const done = !!state.explored?.[it.id];
  return `
    <article class="rec tone-${c.tone} ${done ? "is-done" : ""}">
      <div class="rec-top">
        <span class="rec-ic">${KIND_ICON[it.kind]()}</span>
        <span class="rec-kind">${esc(k.label)} · ${esc(c.name)}</span>
        <span class="rec-mins">${Number(it.mins) || 5} min · ${esc(it.level || "Medio")}</span>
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
    <div class="section-title"><h2 class="title-3">Descubre hoy</h2><button data-action="tab" data-view="explore">Ver todo</button></div>
    <div class="hscroll rec-scroll">${picks.map((p) => recCard(p.item, p.reason)).join("")}</div>`;
}

function exploreFilters() {
  return `<div class="segmented x-filters" id="x-filters" role="group" aria-label="Tipo de contenido">${X.FILTERS.map(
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
              <button data-action="x-open-cat" data-cat="${c.id}">Ver ${all.length}</button></div>
            ${seen ? `<p class="footnote x-count">${seen} de ${all.length} vistos</p>` : ""}
            <div class="stack">${show.map((it) => recCard(it)).join("")}</div>
          </section>`;
      })
      .join("");
  }
  const items = X.filterItems({ cat: exploreCat, filter: exploreFilter, q: exploreQuery });
  if (!items.length) return `<p class="secondary center" style="padding:24px 0">Nada por aquí con ese filtro.</p>`;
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
    ${largeHead("Explorar", "Gratis · a tu medida")}
    <p class="secondary x-intro">Videos, música, lecturas y colecciones abiertas, ordenados según tus gustos. Cada cosa que veas suma <b>+5 XP</b>.</p>
    ${
      total
        ? `<div class="section-title"><h2 class="title-3">Para hoy</h2><span class="footnote">Cambia cada día</span></div>
           <div class="hscroll rec-scroll">${picks.map((p) => recCard(p.item, p.reason)).join("")}</div>
           <div class="search x-search">${I.search}<input id="explore-q" type="search" placeholder="Buscar: Sinatra, Roma, Bauhaus…" value="${esc(exploreQuery)}" aria-label="Buscar en Explorar" /></div>
           <div class="x-cats hscroll" role="tablist" aria-label="Áreas">
             <button class="x-cat ${exploreCat === "all" ? "on" : ""}" data-action="x-cat" data-cat="all">✦ Para ti</button>
             ${cats.map((c) => `<button class="x-cat tone-${c.tone} ${exploreCat === c.id ? "on" : ""}" data-action="x-cat" data-cat="${c.id}">${c.emoji} ${c.name}</button>`).join("")}
           </div>
           ${exploreFilters()}
           <div id="x-results">${exploreResults()}</div>
           <p class="group-foot center" style="margin-top:20px">${seen} de ${total} explorados. Los enlaces abren Apple Music, YouTube, Wikipedia o sitios gratuitos.</p>`
        : `<p class="secondary">Aún no hay recomendaciones cargadas.</p>`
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
  [25, "Poco"],
  [50, "La mitad"],
  [75, "Casi todo"],
  [100, "Todo"],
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
    ${sheetHead(e.date ? "Tu nota" : "¿Qué te dejó?", `${esc(k.label)} · ${esc(X.catById(it.cat).name)}`)}
    <div class="stack x-reflect tone-${X.catById(it.cat).tone}">
      <p class="x-ref-title" lang="en">${esc(it.title)}</p>
      <p class="footnote">Escribe en inglés 2–4 frases: qué aprendiste, qué te llamó la atención o qué no entendiste. Se guarda en tu Daily Log y en tu <b>informe para el mentor</b>, para que te diagnostique después.</p>
      <div>
        <p class="eyebrow" style="margin-bottom:8px">¿Cuánto entendiste?</p>
        <div class="segmented" id="x-und" role="group" aria-label="Cuánto entendiste">${UNDERSTOOD.map(
          ([v, l]) => `<button data-action="x-und" data-v="${v}" aria-pressed="${reflectUnderstood === v}">${l}</button>`
        ).join("")}</div>
      </div>
      <div>
        <p class="eyebrow" style="margin-bottom:8px">Para empezar</p>
        <div class="chips">${(STARTERS[it.kind] || STARTERS.read)
          .map((t) => `<button class="chip" data-action="x-starter" data-text="${esc(t)}" lang="en">${esc(t)}…</button>`)
          .join("")}</div>
      </div>
      <div class="composer">
        <label for="x-note" class="visually-hidden">Tu nota en inglés</label>
        <textarea id="x-note" lang="en" placeholder="Write in English…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">${esc(e.note || "")}</textarea>
        <div class="composer-bar">
          <span id="x-wc">${plural(wordCount(e.note || ""), "palabra", "palabras")}${bonusLeft ? ` · ${NOTE_BONUS_WORDS}+ = +10 XP` : ""}</span>
          <button class="round-btn" data-action="x-mic" aria-label="Dictar en inglés">${I.mic}</button>
        </div>
      </div>
      <label class="field-label" for="x-words">Palabras nuevas que encontraste <span class="secondary">(opcional)</span></label>
      <input class="field" id="x-words" lang="en" placeholder="e.g. groundbreaking, sequel, fame" value="${esc((e.words || []).join(", "))}" autocomplete="off" autocapitalize="off" spellcheck="false" />
      <button class="btn btn-primary btn-block" data-action="x-save" data-id="${esc(id)}">${I.check} ${e.date ? "Guardar nota" : "Guardar · +5 XP"}</button>
      ${e.date ? "" : `<button class="btn btn-plain btn-block" data-action="x-skip" data-id="${esc(id)}">Solo marcar como visto</button>`}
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
    toast("Nota guardada");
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
  if (!list.length) return ["_Nada registrado._"];
  return list.flatMap(({ e, it }) => [
    `### ${e.date} · ${it.title}`,
    `${X.KINDS[it.kind].label} · ${X.catById(it.cat).name}${it.by ? ` · ${it.by}` : ""}${e.understood ? ` · Entendí ~${e.understood}%` : ""}`,
    "",
    (e.note || "").trim() ? e.note.trim().split("\n").map((l) => `> ${l}`).join("\n") : "_Sin nota._",
    ...(e.words?.length ? ["", `Palabras nuevas: ${e.words.join(", ")}`] : []),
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
    "# CultureFluent · Informe de avance",
    "",
    `Generado: ${S.today()}`,
    "",
    "> **Para CultureFluent AI:** con estos datos, haz un diagnóstico de mi inglés: nivel MCER estimado, fortalezas, errores que se repiten en lo que escribí (respuestas y notas), vocabulario que ya uso bien, cuánto estoy entendiendo del contenido externo y qué debo priorizar la próxima semana.",
    "",
    "## Perfil",
    "",
    `- Nombre: ${p.name || "—"}`,
    `- Nivel inicial: ${p.baseLevel} · Nivel actual del programa: ${level} · Día actual: ${state.current}`,
    `- Minutos al día: ${p.minutes} · Racha: ${plural(S.streak(state), "día", "días")} (récord ${st.bestStreak}) · XP total: ${state.xp.total}`,
    `- Música: ${p.music}`,
    `- Intereses: ${(Array.isArray(p.interests) ? p.interests : [p.interests]).join(", ")}`,
    `- Meta: ${p.goal}`,
    "",
    `## Cápsulas completadas (${done.length})`,
    "",
    ...(done.length
      ? ["| Día | Fecha | Tema | Nivel |", "|---|---|---|---|", ...done.map((d) => `| ${d.day} | ${d.completedAt} | ${(S.dropFor(state, d.day)?.title || "").replace(/\|/g, "/")} | ${d.level || ""} |`)]
      : ["_Ninguna todavía._"]),
    "",
    "## Lo que escribí en los retos",
    "",
    ...(done.length
      ? done.flatMap((d) => {
          const rec = state.days[String(d.day)] || {};
          const fixes = (rec.review?.corrections || []).map((c) => `- ${c.said} → ${c.natural}${c.why ? ` (${c.why})` : ""}`);
          return [
            `### Día ${pad(d.day)} · ${S.dropFor(state, d.day)?.title || ""}`,
            "",
            (rec.answer || "").trim() ? rec.answer.trim().split("\n").map((l) => `> ${l}`).join("\n") : "_Sin respuesta._",
            ...(fixes.length ? ["", "Correcciones recibidas:", ...fixes] : []),
            "",
          ];
        })
      : ["_Sin respuestas._", ""]),
    `## Contenido explorado fuera de la app (${explored.length}, ${withNotes.length} con nota${avgUnd ? `, comprensión media ~${avgUnd}%` : ""})`,
    "",
    ...exploredMd(explored),
    "## Juegos y repaso",
    "",
    `- Match: récord de ${st.matchBest} parejas`,
    `- Verdadero o falso: ${st.tfCorrect} aciertos`,
    `- Completa la frase: ${st.clozeOk} frases`,
    `- Escucha y escribe: ${st.dictationOk} dictados perfectos`,
    `- Tarjetas repasadas: ${st.cardsReviewed}`,
    "",
    "## Bóveda",
    "",
    `- ${vault.length} expresiones · ${mastered.length} dominadas`,
    `- Dominadas: ${mastered.join(", ") || "—"}`,
    `- En repaso: ${learning.join(", ") || "—"}`,
    "",
    "## Logros",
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
  wc.textContent = `${plural(n, "palabra", "palabras")}${n >= NOTE_BONUS_WORDS ? " ✓" : ` · ${NOTE_BONUS_WORDS}+ = +10 XP`}`;
}

function openReport() {
  openSheet(
    `
    ${sheetHead("Informe para tu mentor", "Diagnóstico")}
    <div class="stack">
      <p class="footnote">Copia este informe y pégalo en tu conversación con CultureFluent AI. Incluye tus respuestas, tus notas sobre lo que viste fuera de la app, juegos, bóveda y nivel. No incluye tu clave de API.</p>
      <pre class="code" id="report-text">${esc(mentorReport())}</pre>
      <div class="row">
        <button class="btn btn-primary btn-grow" data-action="copy-report">${I.copy} Copiar</button>
        ${navigator.share ? `<button class="btn btn-grow" data-action="share-report">${I.share} Compartir</button>` : ""}
      </div>
    </div>`,
    { tall: true }
  );
}

function exploreJournal() {
  const all = exploredEntries();
  const notes = all.filter((x) => (x.e.note || "").trim()).reverse();
  return `
    <div class="section-title"><h2 class="title-3">Diario de exploración</h2><span class="footnote">${all.length} vistos · ${notes.length} con nota</span></div>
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
          : `<p class="secondary">Cuando marques algo de Explorar como visto, escribe qué aprendiste. Aquí verás tus notas.</p>`
      }
      <button class="btn btn-primary btn-block" data-action="report">${I.sparkle} Informe para tu mentor</button>
      <p class="footnote">Junta tus notas, respuestas, juegos y bóveda en un texto para pegármelo y recibir un diagnóstico.</p>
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
    ${largeHead("Progreso", `Nivel ${esc(level)} · empezaste en ${esc(state.profile.baseLevel)}`)}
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
        <div><small class="c-pink">XP de hoy</small><b class="c-pink">${xp}/${goal}</b></div>
        <div><small class="c-green">Próximo nivel</small><b class="c-green">${inBlock}/3 días</b></div>
        <div><small class="c-cyan">Racha semanal</small><b class="c-cyan">${Math.min(st, 7)}/7</b></div>
      </div>
    </article>

    <div class="tiles" style="margin-top:16px">
      <div class="tile"><span class="tile-ic ic-indigo">${I.bolt}</span><span class="v">${state.xp.total}</span><span class="s">XP en total</span></div>
      <div class="tile"><span class="tile-ic ic-orange">${I.flame}</span><span class="v">${st}</span><span class="s">días de racha</span></div>
      <div class="tile"><span class="tile-ic ic-green">${I.check}</span><span class="v">${done.length}</span><span class="s">cápsulas completadas</span></div>
      <div class="tile"><span class="tile-ic ic-pink">${I.vaultF}</span><span class="v">${Object.keys(state.vault).length}</span><span class="s">expresiones aprendidas</span></div>
    </div>

    <div class="section-title"><h2 class="title-3">Tu nivel</h2><span class="footnote">${li < LEVELS.length - 1 ? `Siguiente en ${plural(toNext, "día", "días")}` : "Nivel máximo"}</span></div>
    <div class="card">
      <div class="level-track">${ladder
        .map((l) => {
          const i = LEVELS.indexOf(l);
          const cls = i < li ? "past" : i === li ? "on" : "";
          return `<span class="${cls}" style="--p:${Math.round((inBlock / 3) * 100)}%"><i></i>${esc(l)}</span>`;
        })
        .join("")}</div>
      <p class="footnote" style="margin-top:12px">Cada 3 cápsulas la gramática y el vocabulario suben un escalón, y se reciclan expresiones anteriores.</p>
    </div>

    <div class="section-title"><h2 class="title-3">Logros</h2><span class="footnote">${earned} de ${S.BADGES.length}</span></div>
    <div class="badges">${S.BADGES.map(
      (b) => `
      <div class="badge-tile ${state.badges[b.id] ? "" : "locked"}">
        <span class="b-circle">${b.icon}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small>
      </div>`
    ).join("")}</div>

    ${exploreJournal()}

    <div class="section-title"><h2 class="title-3">Historial</h2>${done.length ? `<button data-action="copy-all">Copiar todo</button>` : ""}</div>
    ${
      done.length
        ? `<div class="group">${done
            .slice()
            .reverse()
            .map((d) => {
              const drop = S.dropFor(state, d.day);
              return `<button class="cell tone-${toneOf(drop)}" data-action="open-log" data-day="${d.day}">
                  <span class="hist-n">${pad(d.day)}</span>
                  <span class="cell-main"><b class="strong" lang="en">${esc(drop?.title || "")}</b><small>${esc(dateLabel(d.completedAt, { day: "numeric", month: "short" }))} · ${esc(d.level || "")}</small></span>
                  ${I.chevron}
                </button>`;
            })
            .join("")}</div>`
        : `<p class="footnote" style="padding:0 4px">Tu primer Daily Log aparecerá aquí al cerrar el Día 01.</p>`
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
      <label class="cell"><span>Nombre</span><input data-bind="profile.name" value="${esc(p.name)}" placeholder="Opcional" autocomplete="given-name" /></label>
      <label class="cell"><span>Nivel inicial</span>
        <select data-bind="profile.baseLevel">${LEVELS.map((l) => `<option ${l === p.baseLevel ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <div class="cell"><span style="flex:1">Minutos al día</span>${seg("set-minutes", p.minutes, [[10, "10"], [15, "15"], [20, "20"]])}</div>
    </div>
    <p class="group-label">Tus gustos</p>
    <div class="group">
      <label class="cell stacked"><span>Música que escuchas</span><input data-bind="profile.music" value="${esc(p.music)}" /></label>
      <label class="cell stacked"><span>Cine y series</span><input data-bind="profile.screen" value="${esc(p.screen)}" /></label>
      <label class="cell stacked"><span>Intereses (separados por comas)</span><input data-bind="profile.interests" value="${esc(p.interests.join(", "))}" /></label>
      <label class="cell stacked"><span>Tu meta</span><textarea data-bind="profile.goal" rows="2">${esc(p.goal)}</textarea></label>
    </div>
    <p class="group-foot">La meta diaria de XP depende de tus minutos: 60, 90 o 120 XP.</p>`;
}

function aiGroup() {
  const s = state.settings;
  return `
    <div class="group">
      <label class="cell stacked"><span>Clave de API de Claude</span>
        <span class="key-row"><input id="api-key" type="password" data-bind="settings.apiKey" value="${esc(s.apiKey)}" placeholder="sk-ant-…" autocomplete="off" spellcheck="false" />
        <button class="btn btn-sm btn-tinted" type="button" data-action="toggle-key">Ver</button></span></label>
      <label class="cell"><span>Modelo</span>
        <select data-bind="settings.model">${MODELS.map(([v, l]) => `<option value="${v}" ${v === s.model ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    </div>
    <p class="group-foot">La clave se guarda solo en este teléfono y se envía únicamente a Anthropic. Nunca la pegues en un archivo del repositorio. Créala en console.anthropic.com y ponle un límite de gasto mensual. Opus da la mejor calidad; Haiku es el más económico.</p>`;
}

function renderSettings() {
  renderTopbar();
  const s = state.settings;
  main.innerHTML = `
    ${largeHead("Ajustes")}
    <p class="group-label" style="margin-top:4px">Perfil</p>
    ${profileGroup()}

    <p class="group-label">Lectura</p>
    <div class="group">
      <div class="cell has-icon"><span class="cell-icon ic-blue">${I.text}</span><span style="flex:1">Tamaño del texto</span>${seg("set-size", s.textSize || "m", [["m", "Normal"], ["l", "Grande"]])}</div>
    </div>
    <p class="group-foot">El modo claro u oscuro sigue la configuración de tu iPhone.</p>

    <p class="group-label">Modo IA <span class="tag ${s.apiKey ? "on" : ""}" style="margin-left:6px">${s.apiKey ? "Activo" : "Apagado"}</span></p>
    ${aiGroup()}

    <p class="group-label">GitHub</p>
    <div class="group">
      <label class="cell"><span>Repositorio</span><input data-bind="settings.repo" value="${esc(s.repo)}" placeholder="usuario/culturefluent" autocapitalize="off" spellcheck="false" /></label>
      <label class="cell"><span>Rama</span><input data-bind="settings.branch" value="${esc(s.branch)}" autocapitalize="off" spellcheck="false" /></label>
    </div>
    <p class="group-foot">Los Daily Logs se crean en la carpeta logs/ de ese repositorio.</p>

    <p class="group-label">Datos</p>
    <div class="group">
      <button class="cell has-icon" data-action="export"><span class="cell-icon ic-green">${I.share}</span><span class="cell-main"><b>Exportar respaldo</b></span>${I.chevron}</button>
      <button class="cell has-icon" data-action="import"><span class="cell-icon ic-teal">${I.copy}</span><span class="cell-main"><b>Importar respaldo</b></span>${I.chevron}</button>
      <button class="cell has-icon" data-action="reset"><span class="cell-icon ic-red">${I.x}</span><span class="cell-main"><b style="color:var(--red)">Borrar todo y empezar de cero</b></span></button>
    </div>
    <input type="file" id="import-file" accept="application/json" hidden />
    <p class="group-foot">Tu progreso vive en este navegador. El respaldo no incluye tu clave.</p>
    <p class="footnote center" style="padding:24px 0 8px">CultureFluent · ${DROPS.length} cápsulas curadas · 4 minijuegos</p>`;
}

function bindField(el) {
  const [group, key] = el.dataset.bind.split(".");
  let v = el.value;
  if (key === "interests") v = v.split(",").map((x) => x.trim()).filter(Boolean);
  if (key === "apiKey" || key === "repo" || key === "branch") v = v.trim();
  state[group][key] = v;
  persistSoon();
}

// ───────── BIENVENIDA ─────────
function renderOnboarding() {
  app.classList.add("no-tabs");
  tabbar.hidden = true;
  renderTopbar({
    always: true,
    title: `<span class="ob-dots" aria-label="Paso ${onboardStep + 1} de 3">${[0, 1, 2].map((i) => `<i class="${i <= onboardStep ? "on" : ""}"></i>`).join("")}</span>`,
    left: onboardStep ? `<button class="nav-back" data-action="onboard" data-step="${onboardStep - 1}">${I.back}Atrás</button>` : "",
    right: "",
  });
  topbar.classList.remove("scrolled");

  if (onboardStep === 0) {
    main.innerHTML = `
      <section class="welcome">
        <div class="app-icon">Cf</div>
        <h1 class="large-title">Bienvenido a CultureFluent</h1>
        <p class="secondary" style="margin:4px 0 0">Inglés con cultura, en 10–15 minutos al día.</p>
        <ul class="features">
          <li><span class="cell-icon ic-orange">${I.book}</span><div><b>Una historia real cada día</b><span>Música, cine, arte e historia, a tu nivel y un poco más arriba.</span></div></li>
          <li><span class="cell-icon ic-indigo">${I.sparkle}</span><div><b>Toca cualquier expresión</b><span>Significado, pronunciación y ejemplos al instante.</span></div></li>
          <li><span class="cell-icon ic-pink">${I.gamesF}</span><div><b>Minijuegos para ir más allá</b><span>Match, verdadero o falso, completar frases y dictado.</span></div></li>
          <li><span class="cell-icon ic-red">${I.flame}</span><div><b>Racha, XP y logros</b><span>Una meta diaria pequeña para no perder el ritmo.</span></div></li>
        </ul>
      </section>`;
    setActions(`<button class="btn btn-grad btn-grow" data-action="onboard" data-step="1">Continuar</button>`);
  } else if (onboardStep === 1) {
    main.innerHTML = `
      ${largeHead("Tu perfil", "Paso 2 de 3")}
      <p class="secondary" style="margin:-6px 4px 14px">Lo completé con tu diagnóstico (nivel A2+). Ajusta lo que quieras.</p>
      ${profileGroup()}`;
    setActions(`<button class="btn btn-grad btn-grow" data-action="onboard" data-step="2">Continuar</button>`);
  } else {
    main.innerHTML = `
      ${largeHead("Modo IA", "Paso 3 de 3 · opcional")}
      <p class="secondary" style="margin:-6px 4px 14px">La app funciona sin IA. Con tu clave de Claude se activan:</p>
      <div class="group">
        <div class="cell has-icon"><span class="cell-icon ic-green">${I.check}</span><span class="cell-main"><b>Corrección completa de tus respuestas</b></span></div>
        <div class="cell has-icon"><span class="cell-icon ic-blue">${I.question}</span><span class="cell-main"><b>Preguntas libres: «¿qué significa…?»</b></span></div>
        <div class="cell has-icon"><span class="cell-icon ic-purple">${I.sparkle}</span><span class="cell-main"><b>Cápsulas nuevas cada día, sin fin</b></span></div>
      </div>
      <p class="group-label">Tu clave</p>
      ${aiGroup()}`;
    setActions(`<button class="btn btn-grad btn-grow" data-action="finish-onboard">Empezar el Día 01</button>`);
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
      await navigator.share({ title: "CultureFluent · Informe de avance", text: mentorReport() });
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
      await navigator.share({ title: `CultureFluent · Día ${pad(n)}`, text: logText(n, logFormat) });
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
  "set-size": (el) => {
    state.settings.textSize = el.dataset.value;
    persist();
    render();
  },
  "toggle-key": (el) => {
    const input = $("#api-key");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    el.textContent = show ? "Ocultar" : "Ver";
  },
  export: () => {
    const data = { ...state, settings: { ...state.settings, apiKey: "" } };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `culturefluent-respaldo-${S.today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  import: () => $("#import-file").click(),
  reset: () => {
    if (!confirm("Esto borra tu progreso, tu bóveda, tus logros y tu clave de este teléfono. ¿Continuar?")) return;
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
        toast("Respaldo importado");
        render();
      } catch {
        toast("Ese archivo no es un respaldo válido.");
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
