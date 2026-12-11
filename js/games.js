// Minijuegos: práctica extra para profundizar después (o antes) de la cápsula.
// Todos mezclan inglés con datos culturales y reciclan lo que ya aprendiste.
import * as S from "./store.js";
import { TRIVIA } from "./trivia.js";
import { DROPS } from "./content.js";
import { I, esc, shuffle, speak, stopSpeaking, haptic, toggleDictation, plain } from "./ui.js";

export const GAMES = [
  {
    id: "match",
    name: "Match contrarreloj",
    desc: "Une cada expresión con su significado antes de que se acabe el tiempo.",
    meta: "60 s · 2 XP por pareja",
    icon: I.timer,
    grad: "g-match",
  },
  {
    id: "tf",
    name: "¿Verdadero o falso?",
    desc: "Datos de historia, arte, cine y ciencia en inglés. Toca las palabras para entenderlas.",
    meta: "8 datos · 5 XP por acierto",
    icon: I.sparkle,
    grad: "g-tf",
  },
  {
    id: "cloze",
    name: "Completa la frase",
    desc: "Frases reales con un hueco. Elige la expresión que encaja.",
    meta: "8 frases · 5 XP por acierto",
    icon: I.quote,
    grad: "g-cloze",
  },
  {
    id: "dict",
    name: "Escucha y escribe",
    desc: "Escucha una frase y escríbela, o repítela con tu voz.",
    meta: "5 frases · hasta 8 XP cada una",
    icon: I.podcast,
    grad: "g-dict",
  },
];

let g = null; // partida en curso
let ctx = null; // { state, persist, award, exit, rerender }

export function bestOf(state, id) {
  const st = state.stats;
  return { match: st.matchBest ? `Récord: ${st.matchBest} parejas` : "", tf: st.tfCorrect ? `${st.tfCorrect} aciertos` : "", cloze: st.clozeOk ? `${st.clozeOk} frases` : "", dict: st.dictationOk ? `${st.dictationOk} perfectas` : "" }[id];
}

export function isPlaying() {
  return !!g;
}

export function startGame(id, context) {
  ctx = context;
  stopTimer();
  const pool = S.practicePool(ctx.state, 8);
  if (id === "match") g = { id, pool, ...newMatch(pool) };
  if (id === "tf") g = { id, items: pickTrivia(ctx.state), i: 0, score: 0, picked: null, gloss: null, xp: 0 };
  if (id === "cloze") g = { id, items: buildCloze(pool), i: 0, score: 0, picked: null, xp: 0 };
  if (id === "dict") g = { id, items: buildDictation(ctx.state, pool), i: 0, score: 0, checked: null, input: "", xp: 0, perfect: 0 };
  g.badges = [];
}

export function quitGame() {
  stopTimer();
  stopSpeaking();
  g = null;
}

const meta = (id) => GAMES.find((x) => x.id === id);

// ───────── Render ─────────
export function renderGame(root) {
  if (!g) return;
  const m = meta(g.id);
  let body = "";
  if (g.done) body = results();
  else if (g.id === "match") body = matchView();
  else if (g.id === "tf") body = tfView();
  else if (g.id === "cloze") body = clozeView();
  else body = dictView();
  root.innerHTML = `
    <div class="game ${m.grad}">
      <header class="game-bar">
        <button class="round-btn" data-action="g-quit" aria-label="Salir del juego">${I.x}</button>
        <div class="game-title">${m.name}</div>
        <div class="game-progress">${progressLabel()}</div>
      </header>
      ${g.done ? "" : progressBar()}
      <div class="game-body">${body}</div>
    </div>`;
  if (g.id === "match" && !g.done) startTimer();
  if (g.id === "dict" && !g.done && !g.checked) {
    const inp = document.getElementById("dict-in");
    if (inp && g.autoplay) {
      g.autoplay = false;
      setTimeout(() => speak(g.items[g.i].en, "dict"), 250);
    }
  }
}

function progressLabel() {
  if (g.done) return "";
  if (g.id === "match") return `<span class="pill-dark" aria-label="${g.pairs} parejas">${I.check}${g.pairs}</span>`;
  return `<span class="pill-dark">${g.i + 1}/${g.items.length}</span>`;
}

function progressBar() {
  const pct = g.id === "match" ? (g.left / 60) * 100 : (g.i / g.items.length) * 100;
  return `<div class="game-track"><i id="game-fill" style="width:${pct}%"></i></div>`;
}

// ───────── Resultados ─────────
function results() {
  const m = meta(g.id);
  let big, line;
  if (g.id === "match") {
    big = g.pairs;
    line = g.pairs >= 12 ? "¡Mente rápida! 🔥" : g.pairs >= 6 ? "Muy bien, vas entrando en calor." : "Cada partida te hace más rápido.";
  } else if (g.id === "dict") {
    big = `${g.perfect}/${g.items.length}`;
    line = g.perfect >= 4 ? "Tienes oído de nativo. 👂" : "Escuchar todos los días entrena el oído más que nada.";
  } else {
    big = `${g.score}/${g.items.length}`;
    const r = g.score / g.items.length;
    line = r === 1 ? "¡Perfecto! 🏆" : r >= 0.75 ? "¡Muy bien! Ya lo dominas." : r >= 0.5 ? "Bien. Repite para fijarlo." : "Así se aprende: ahora ya lo sabes.";
  }
  return `
    <section class="results">
      <div class="results-badge">${m.icon}</div>
      <p class="results-big">${big}</p>
      <p class="results-sub">${g.id === "match" ? "parejas en 60 segundos" : g.id === "dict" ? "frases perfectas" : "aciertos"}</p>
      <p class="results-line">${line}</p>
      <div class="results-xp">${I.bolt}+${g.xp} XP</div>
      ${
        g.badges.length
          ? `<div class="results-badges">${g.badges
              .map((b) => `<div class="badge-pop"><span class="b-ico">${b.icon}</span><span><b>Logro desbloqueado</b><br>${esc(b.name)}</span></div>`)
              .join("")}</div>`
          : ""
      }
      <div class="results-actions">
        <button class="btn btn-white btn-block" data-action="g-again">Jugar otra vez</button>
        <button class="btn btn-glass btn-block" data-action="g-quit">Volver a juegos</button>
      </div>
    </section>`;
}

function finish() {
  stopTimer();
  stopSpeaking();
  g.done = true;
  const st = ctx.state.stats;
  if (g.id === "match") st.matchBest = Math.max(st.matchBest || 0, g.pairs);
  const fresh = S.checkBadges(ctx.state);
  g.badges.push(...fresh);
  ctx.persist();
  haptic("success");
  ctx.rerender();
}

function award(n) {
  if (n <= 0) return;
  g.xp += n;
  const res = ctx.award(n, { silentBadges: true });
  if (res?.newBadges?.length) g.badges.push(...res.newBadges);
}

// ───────── 1. MATCH ─────────
function shortMeaning(m) {
  let s = m.split(/[:.;(]/)[0].trim();
  if (s.length < 6) s = m.replace(/\.$/, "");
  if (s.length > 58) s = s.slice(0, 55).replace(/[ ,]+\S*$/, "") + "…";
  return s;
}

function newMatch(pool) {
  const queue = shuffle(pool);
  const take = () => {
    if (!g?.queue?.length && !queue.length) return null;
    return queue.shift();
  };
  const board = [];
  for (let i = 0; i < Math.min(4, queue.length); i++) board.push(take());
  return {
    queue,
    left: 60,
    pairs: 0,
    xp: 0,
    sel: null, // { side, id }
    L: shuffle(board.map((v) => v.id)),
    R: shuffle(board.map((v) => v.id)),
    byId: Object.fromEntries(pool.map((v) => [v.id, v])),
    cleared: new Set(),
  };
}

function matchView() {
  const cell = (side, id) => {
    if (!id) return `<span class="m-cell empty"></span>`;
    const v = g.byId[id];
    const sel = g.sel?.side === side && g.sel?.id === id;
    const txt = side === "L" ? `<span lang="en">${esc(v.term)}</span>` : esc(shortMeaning(v.meaning));
    return `<button class="m-cell ${side === "L" ? "m-term" : "m-def"} ${sel ? "sel" : ""}" data-action="g-pick" data-side="${side}" data-id="${esc(id)}">${txt}</button>`;
  };
  return `
    <div class="m-timer"><span id="m-left">${Math.ceil(g.left)}</span><small>s</small></div>
    <p class="game-hint">Toca una expresión y luego su significado.</p>
    <div class="m-board" id="m-board">
      <div class="m-col">${g.L.map((id) => cell("L", id)).join("")}</div>
      <div class="m-col">${g.R.map((id) => cell("R", id)).join("")}</div>
    </div>`;
}

function refillSlot(idx, side) {
  // Saca la siguiente expresión que no esté ya en el tablero.
  const onBoard = new Set([...g.L, ...g.R].filter(Boolean));
  if (!g.queue.length) g.queue = shuffle(g.pool.filter((v) => !onBoard.has(v.id)));
  const next = g.queue.find((v) => !onBoard.has(v.id));
  if (!next) return null;
  g.queue = g.queue.filter((v) => v.id !== next.id);
  return next.id;
}

function matchPick(el) {
  const side = el.dataset.side;
  const id = el.dataset.id;
  if (!g.sel || g.sel.side === side) {
    g.sel = { side, id };
    haptic();
    if (side === "L") speak(g.byId[id].term, "m-" + id, 0.95);
    return updateBoard();
  }
  if (g.sel.id === id) {
    // ¡pareja!
    g.pairs += 1;
    award(2);
    haptic("success");
    const li = g.L.indexOf(id);
    const ri = g.R.indexOf(id);
    g.sel = null;
    document.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach((b) => b.classList.add("ok"));
    setTimeout(() => {
      if (!g || g.done) return;
      const nid = refillSlot();
      g.L[li] = nid;
      // el significado nuevo entra en un lugar distinto para que no sea obvio
      g.R[ri] = null;
      const empty = g.R.map((x, i) => (x ? null : i)).filter((x) => x !== null);
      g.R[empty[Math.floor(Math.random() * empty.length)]] = nid;
      updateBoard();
      const pr = document.querySelector(".game-progress");
      if (pr) pr.innerHTML = progressLabel();
    }, 260);
  } else {
    haptic("error");
    g.left = Math.max(0, g.left - 2);
    el.classList.add("bad");
    const other = document.querySelector(`.m-cell.sel`);
    other?.classList.add("bad");
    g.sel = null;
    setTimeout(updateBoard, 380);
  }
}

function updateBoard() {
  const b = document.getElementById("m-board");
  if (!b || !g) return;
  const tmp = document.createElement("div");
  tmp.innerHTML = matchView();
  b.replaceWith(tmp.querySelector("#m-board"));
}

let timer = null;
let lastT = 0;
function startTimer() {
  if (timer) return;
  lastT = performance.now();
  timer = setInterval(() => {
    if (!g || g.id !== "match" || g.done) return stopTimer();
    const now = performance.now();
    g.left -= (now - lastT) / 1000;
    lastT = now;
    const l = document.getElementById("m-left");
    const f = document.getElementById("game-fill");
    if (l) l.textContent = Math.max(0, Math.ceil(g.left));
    if (f) f.style.width = `${Math.max(0, (g.left / 60) * 100)}%`;
    if (g.left <= 10) document.querySelector(".m-timer")?.classList.add("hurry");
    if (g.left <= 0) finish();
  }, 100);
}
function stopTimer() {
  clearInterval(timer);
  timer = null;
}

// ───────── 2. VERDADERO O FALSO ─────────
function pickTrivia(state) {
  state.stats.tfSeen ||= [];
  const seen = new Set(state.stats.tfSeen);
  const idx = TRIVIA.map((_, i) => i);
  let fresh = shuffle(idx.filter((i) => !seen.has(i)));
  if (fresh.length < 8) {
    state.stats.tfSeen = [];
    fresh = [...fresh, ...shuffle(idx.filter((i) => !fresh.includes(i)))];
  }
  return fresh.slice(0, 8).map((i) => ({ ...TRIVIA[i], n: i }));
}

function glossMarkup(s) {
  return esc(s).replace(/\[\[([\w-]+)\|([^\]]+)\]\]/g, (_, k, t) => `<button class="gloss ${g.gloss === k ? "on" : ""}" data-action="g-gloss" data-k="${k}">${t}</button>`);
}

function glossWord(s, key) {
  const m = s.match(/\[\[([\w-]+)\|([^\]]+)\]\]/g) || [];
  for (const x of m) {
    const [, k, t] = x.match(/\[\[([\w-]+)\|([^\]]+)\]\]/);
    if (k === key) return t;
  }
  return key;
}

function tfView() {
  const q = g.items[g.i];
  const answered = g.picked !== null;
  const right = answered && g.picked === q.answer;
  const gl = g.gloss && q.gloss[g.gloss];
  return `
    <article class="q-card">
      <div class="q-head"><span class="q-tag">${esc(q.tag)}</span>
        <button class="round-btn sm" data-action="speak" data-text="${esc(plain(q.s))}" data-speak-key="tf" aria-label="Escuchar">${I.speaker}</button></div>
      <p class="q-text" lang="en">${glossMarkup(q.s)}</p>
      ${
        gl
          ? `<div class="gloss-pop"><b lang="en">${esc(glossWord(q.s, g.gloss))}</b><span>${esc(gl)}</span></div>`
          : Object.keys(q.gloss).length
          ? `<p class="q-tip">${I.tap} Toca las palabras subrayadas si no las conoces.</p>`
          : ""
      }
    </article>
    ${
      answered
        ? `<div class="verdict ${right ? "ok" : "bad"}">
            <p class="v-head">${right ? I.check : I.x}${right ? "¡Correcto!" : "No exactamente"} · <b>${q.answer ? "Verdadero" : "Falso"}</b></p>
            <p class="v-why">${esc(q.why)}</p>
          </div>
          <button class="btn btn-white btn-block" data-action="g-next">${g.i + 1 < g.items.length ? "Siguiente" : "Ver resultado"} ${I.arrowR}</button>`
        : `<div class="tf-btns">
            <button class="tf-btn true" data-action="g-tf" data-v="1">${I.check}<span>Verdadero</span></button>
            <button class="tf-btn false" data-action="g-tf" data-v="0">${I.x}<span>Falso</span></button>
          </div>`
    }`;
}

function tfAnswer(v) {
  const q = g.items[g.i];
  g.picked = v;
  ctx.state.stats.tfSeen.push(q.n);
  if (v === q.answer) {
    g.score++;
    ctx.state.stats.tfCorrect = (ctx.state.stats.tfCorrect || 0) + 1;
    award(5);
    haptic("success");
  } else haptic("error");
  ctx.persist();
  ctx.rerender();
}

// ───────── 3. COMPLETA LA FRASE ─────────
function buildCloze(pool) {
  const qs = [];
  for (const item of shuffle(pool)) {
    for (const ex of shuffle(item.examples || [])) {
      for (const p of item.match || []) {
        const m = ex.en.match(new RegExp(p, "i"));
        if (m) {
          qs.push({ item, before: ex.en.slice(0, m.index), answer: m[0], after: ex.en.slice(m.index + m[0].length), full: ex.en });
          break;
        }
      }
      if (qs.length && qs[qs.length - 1].item === item) break;
    }
    if (qs.length >= 8) break;
  }
  return qs.map((q) => {
    const others = shuffle(pool.filter((v) => v.id !== q.item.id)).slice(0, 3);
    return { ...q, options: shuffle([q.item, ...others]) };
  });
}

function clozeView() {
  if (!g.items.length) return `<p class="game-hint">Aún no hay frases. Completa una cápsula primero.</p>`;
  const q = g.items[g.i];
  const answered = g.picked !== null;
  const right = answered && g.picked === q.item.id;
  return `
    <article class="q-card">
      <div class="q-head"><span class="q-tag">${q.item.preview ? "Expresión nueva" : "De tu bóveda"}</span>
        ${answered ? `<button class="round-btn sm" data-action="speak" data-text="${esc(q.full)}" data-speak-key="cz" aria-label="Escuchar">${I.speaker}</button>` : ""}</div>
      <p class="q-text" lang="en">${esc(q.before)}${answered ? `<mark class="fill ${right ? "ok" : "bad"}">${esc(q.answer)}</mark>` : `<span class="blank">　　　　</span>`}${esc(q.after)}</p>
    </article>
    <div class="opts">
      ${q.options
        .map((o) => {
          let cls = "";
          if (answered) cls = o.id === q.item.id ? "ok" : o.id === g.picked ? "bad" : "dim";
          return `<button class="opt ${cls}" data-action="g-cloze" data-id="${esc(o.id)}" ${answered ? "disabled" : ""} lang="en">${esc(o.term)}</button>`;
        })
        .join("")}
    </div>
    ${
      answered
        ? `<div class="verdict ${right ? "ok" : "bad"}">
            <p class="v-head">${right ? I.check : I.x}${right ? "¡Exacto!" : "Era otra"} · <b lang="en">${esc(q.item.term)}</b></p>
            <p class="v-why">${esc(q.item.meaning)}</p>
          </div>
          <button class="btn btn-white btn-block" data-action="g-next">${g.i + 1 < g.items.length ? "Siguiente" : "Ver resultado"} ${I.arrowR}</button>`
        : ""
    }`;
}

function clozeAnswer(id) {
  const q = g.items[g.i];
  g.picked = id;
  if (id === q.item.id) {
    g.score++;
    ctx.state.stats.clozeOk = (ctx.state.stats.clozeOk || 0) + 1;
    award(5);
    haptic("success");
  } else haptic("error");
  ctx.persist();
  ctx.rerender();
}

// ───────── 4. ESCUCHA Y ESCRIBE ─────────
function buildDictation(state, pool) {
  const out = [];
  for (const v of pool) for (const ex of v.examples || []) out.push({ en: ex.en, src: v.term });
  for (let d = 1; d <= Math.min(DROPS.length, state.current); d++) {
    const t = S.dropFor(state, d)?.smalltalk;
    if (t) out.push({ en: t.en, es: t.es, src: "Frase para conversar" });
  }
  for (const t of TRIVIA) {
    const s = plain(t.s);
    if (s.split(" ").length <= 12) out.push({ en: s, src: "Dato curioso" });
  }
  return shuffle(out).slice(0, 5);
}

const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

// Alineación por subsecuencia común más larga: qué palabras del original acertaste.
function align(target, typed) {
  const a = norm(target);
  const b = norm(typed);
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Array(a.length).fill(false);
  let i = 0,
    j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      hit[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  // Palabras originales (con puntuación) para mostrarlas
  const words = target.split(/\s+/);
  let k = 0;
  const marked = words.map((w) => {
    const n = norm(w);
    if (!n.length) return { w, ok: true };
    const ok = n.every(() => hit[k++]);
    return { w, ok };
  });
  const acc = a.length ? hit.filter(Boolean).length / a.length : 0;
  return { marked, acc };
}

function dictView() {
  const q = g.items[g.i];
  const c = g.checked;
  return `
    <div class="dict-stage">
      <button class="play-big" data-action="g-play" aria-label="Escuchar la frase">${I.play}</button>
      <div class="row center-row">
        <button class="chip-btn" data-action="g-slow">🐢 Más lento</button>
        <button class="chip-btn" data-action="g-play">↻ Repetir</button>
      </div>
      ${q.src ? `<p class="game-hint">${esc(q.src)}</p>` : ""}
    </div>
    ${
      c
        ? `<article class="q-card">
            <div class="q-head"><span class="q-tag">${Math.round(c.acc * 100)}% de precisión</span></div>
            <p class="q-text dict-result" lang="en">${c.marked.map((m) => `<span class="${m.ok ? "w-ok" : "w-miss"}">${esc(m.w)}</span>`).join(" ")}</p>
            ${q.es ? `<p class="v-why" style="margin-top:8px">${esc(q.es)}</p>` : ""}
            <p class="you-wrote"><span>Escribiste:</span> <span lang="en">${esc(g.input || "—")}</span></p>
          </article>
          <button class="btn btn-white btn-block" data-action="g-next">${g.i + 1 < g.items.length ? "Siguiente" : "Ver resultado"} ${I.arrowR}</button>`
        : `<form class="dict-form" data-form="dict">
            <div class="dict-input">
              <input id="dict-in" lang="en" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Escribe lo que oyes…" value="${esc(g.input)}" />
              <button type="button" class="round-btn sm" data-action="g-mic" aria-label="Decirlo con tu voz">${I.mic}</button>
            </div>
            <button class="btn btn-white btn-block" type="submit">Comprobar</button>
          </form>`
    }`;
}

function dictCheck() {
  const inp = document.getElementById("dict-in");
  g.input = (inp?.value || "").trim();
  if (!g.input) return;
  const q = g.items[g.i];
  const r = align(q.en, g.input);
  g.checked = r;
  const xp = Math.round(r.acc * 8);
  if (r.acc >= 0.9) {
    g.perfect++;
    ctx.state.stats.dictationOk = (ctx.state.stats.dictationOk || 0) + 1;
    haptic("success");
  }
  award(xp);
  ctx.persist();
  ctx.rerender();
}

// ───────── Acciones ─────────
export const gameActions = {
  "g-pick": (el) => matchPick(el),
  "g-tf": (el) => tfAnswer(el.dataset.v === "1"),
  "g-gloss": (el) => {
    g.gloss = g.gloss === el.dataset.k ? null : el.dataset.k;
    haptic();
    ctx.rerender();
  },
  "g-cloze": (el) => clozeAnswer(el.dataset.id),
  "g-play": () => speak(g.items[g.i].en, "dict-" + g.i, 0.9),
  "g-slow": () => speak(g.items[g.i].en, "dict-slow-" + g.i, 0.62),
  "g-mic": (el) =>
    toggleDictation(el, (t) => {
      const inp = document.getElementById("dict-in");
      if (inp) inp.value = (inp.value.trim() ? inp.value.trim() + " " : "") + t;
    }),
  "g-next": () => {
    stopSpeaking();
    if (g.i + 1 >= g.items.length) return finish();
    g.i++;
    g.picked = null;
    g.gloss = null;
    g.checked = null;
    g.input = "";
    if (g.id === "dict") g.autoplay = true;
    ctx.rerender();
    window.scrollTo({ top: 0 });
  },
  "g-again": () => {
    const id = g.id;
    startGame(id, ctx);
    if (id === "dict") g.autoplay = true;
    ctx.rerender();
  },
};

export function submitDict() {
  dictCheck();
}

export function autoplayFirst() {
  if (g?.id === "dict") g.autoplay = true;
}
