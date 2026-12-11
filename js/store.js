// Estado local de la app. Todo vive en el navegador del teléfono (localStorage).
// Nada se envía a ningún servidor salvo las llamadas opcionales a la API de Claude.
import { DROPS, LEVELS } from "./content.js";

const KEY = "culturefluent:v1";
const INTERVALS = [1, 2, 4, 7, 15, 30]; // días entre repasos según la «caja» (1–6)

const DEFAULT_STATE = {
  onboarded: false,
  profile: {
    name: "",
    music: "Frank Sinatra, Kygo, Twenty One Pilots",
    screen: "Cine en general",
    interests: ["Historia", "Arte", "Cine", "Tecnología", "Ciencia", "Mitología", "Diseño", "Gastronomía", "Sociedad"],
    minutes: 15,
    goal: "Ser culto, hablar bien y sostener conversaciones fluidas.",
    baseLevel: "A2+",
  },
  current: 1,
  days: {},
  vault: {},
  generated: {},
  xp: { total: 0, byDate: {} },
  stats: { matchBest: 0, tfCorrect: 0, clozeOk: 0, dictationOk: 0, cardsReviewed: 0, bestStreak: 0, goalDays: [] },
  badges: {},
  explored: {},
  settings: { apiKey: "", model: "claude-opus-5-5", repo: "", branch: "main", logFormat: "md", textSize: "m" },
};

let memoryFallback = null;

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...clone(DEFAULT_STATE),
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...parsed.profile },
      settings: { ...DEFAULT_STATE.settings, ...parsed.settings },
      xp: { ...clone(DEFAULT_STATE.xp), ...parsed.xp },
      stats: { ...clone(DEFAULT_STATE.stats), ...parsed.stats },
      badges: { ...parsed.badges },
      explored: { ...parsed.explored },
    };
  } catch {
    return memoryFallback ? clone(memoryFallback) : clone(DEFAULT_STATE);
  }
}

export function save(state) {
  memoryFallback = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function reset() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  memoryFallback = null;
  return clone(DEFAULT_STATE);
}

// ── Fechas (zona horaria local del teléfono) ──
export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  const p = (x) => String(x).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}

// ── Nivel: sube un escalón cada 3 días completados ──
export function levelForDay(state, dayNum) {
  const base = Math.max(0, LEVELS.indexOf(state.profile.baseLevel));
  const idx = Math.min(LEVELS.length - 1, base + Math.floor((dayNum - 1) / 3));
  return LEVELS[idx];
}

// ── Cápsula de un día: banco curado o generada por IA ──
export function dropFor(state, dayNum) {
  if (dayNum <= DROPS.length) return DROPS[dayNum - 1];
  return state.generated[String(dayNum)] || null;
}

export function dayRecord(state, dayNum) {
  const k = String(dayNum);
  if (!state.days[k]) {
    state.days[k] = { step: 0, answer: "", review: null, note: "", startedAt: today(), completedAt: null };
  }
  return state.days[k];
}

export function completedDays(state) {
  return Object.entries(state.days)
    .filter(([, d]) => d.completedAt)
    .map(([k, d]) => ({ day: Number(k), ...d }))
    .sort((a, b) => a.day - b.day);
}

// Racha: días calendario consecutivos (hasta hoy o ayer) con al menos una cápsula completada.
export function streak(state) {
  const dates = new Set(completedDays(state).map((d) => d.completedAt));
  let cursor = today();
  if (!dates.has(cursor)) cursor = addDays(cursor, -1);
  let n = 0;
  while (dates.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

// ── Bóveda con repaso espaciado (sistema Leitner simple) ──
export function addToVault(state, item, dayNum) {
  if (state.vault[item.id]) return;
  state.vault[item.id] = {
    id: item.id,
    term: item.term,
    pron: item.pron,
    meaning: item.meaning,
    examples: item.examples,
    match: item.match || [],
    day: dayNum,
    box: 1,
    due: addDays(today(), 1),
    reviews: 0,
  };
}

export function grade(state, id, knewIt) {
  const v = state.vault[id];
  if (!v) return;
  v.reviews += 1;
  v.box = knewIt ? Math.min(6, v.box + 1) : 1;
  v.due = addDays(today(), INTERVALS[v.box - 1]);
  state.stats.cardsReviewed += 1;
}

export function dueItems(state) {
  const t = today();
  return Object.values(state.vault)
    .filter((v) => v.due <= t)
    .sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box);
}

export function mastered(state) {
  return Object.values(state.vault).filter((v) => v.box >= 3);
}

// Expresiones para practicar en juegos: primero las aprendidas; si son pocas,
// se completan con las de las próximas cápsulas (así también aprendes cosas nuevas).
export function practicePool(state, min = 8) {
  const pool = Object.values(state.vault);
  const seen = new Set(pool.map((v) => v.id));
  for (let d = 1; pool.length < min && d <= Math.max(DROPS.length, state.current + 2); d++) {
    const drop = dropFor(state, d);
    if (!drop) continue;
    for (const v of drop.vault) {
      if (!seen.has(v.id)) {
        seen.add(v.id);
        pool.push({ ...v, preview: !state.vault[v.id] });
      }
    }
  }
  return pool;
}

// ── XP y meta diaria ──
export function dailyGoal(state) {
  return { 10: 60, 15: 90, 20: 120 }[state.profile.minutes] || 90;
}

export function todayXp(state) {
  return state.xp.byDate[today()] || 0;
}

// Devuelve { goalReached, newBadges } para que la interfaz celebre.
export function addXp(state, amount) {
  const t = today();
  const before = state.xp.byDate[t] || 0;
  state.xp.byDate[t] = before + amount;
  state.xp.total += amount;
  const goal = dailyGoal(state);
  let goalReached = false;
  if (before < goal && before + amount >= goal && !state.stats.goalDays.includes(t)) {
    state.stats.goalDays.push(t);
    goalReached = true;
  }
  return { goalReached, newBadges: checkBadges(state) };
}

// ── Logros ──
function categoryCount(state, word) {
  return completedDays(state).filter((d) => (dropFor(state, d.day)?.kicker || "").toLowerCase().includes(word)).length;
}

export const BADGES = [
  { id: "first", icon: "🌱", name: "Primer paso", desc: "Completa tu primera cápsula.", test: (s) => completedDays(s).length >= 1 },
  { id: "goal1", icon: "🎯", name: "Meta cumplida", desc: "Llega a tu meta diaria de XP.", test: (s) => s.stats.goalDays.length >= 1 },
  { id: "streak3", icon: "🔥", name: "En racha", desc: "3 días seguidos.", test: (s) => s.stats.bestStreak >= 3 },
  { id: "streak7", icon: "⚡️", name: "Imparable", desc: "7 días seguidos.", test: (s) => s.stats.bestStreak >= 7 },
  { id: "melo", icon: "🎧", name: "Melómano", desc: "3 cápsulas de música.", test: (s) => categoryCount(s, "música") >= 3 },
  { id: "cine", icon: "🎬", name: "Cinéfilo", desc: "Una cápsula de cine.", test: (s) => categoryCount(s, "cine") >= 1 },
  { id: "curator", icon: "🖼️", name: "Curador", desc: "Cápsulas de arte e historia.", test: (s) => categoryCount(s, "arte") >= 1 && categoryCount(s, "historia") >= 1 },
  { id: "match", icon: "⏱️", name: "Mente rápida", desc: "12 parejas en un Match.", test: (s) => s.stats.matchBest >= 12 },
  { id: "tf", icon: "🧠", name: "Detective cultural", desc: "20 aciertos en Verdadero o falso.", test: (s) => s.stats.tfCorrect >= 20 },
  { id: "cloze", icon: "🧩", name: "Rompecabezas", desc: "15 frases completadas.", test: (s) => s.stats.clozeOk >= 15 },
  { id: "ear", icon: "👂", name: "Oído fino", desc: "10 dictados perfectos.", test: (s) => s.stats.dictationOk >= 10 },
  { id: "goal5", icon: "🏆", name: "Constante", desc: "Cumple tu meta 5 días.", test: (s) => s.stats.goalDays.length >= 5 },
  { id: "vault25", icon: "📚", name: "Coleccionista", desc: "25 expresiones en la bóveda.", test: (s) => Object.keys(s.vault).length >= 25 },
  { id: "b1", icon: "🚀", name: "Nivel B1", desc: "Alcanza el nivel B1.", test: (s) => LEVELS.indexOf(levelForDay(s, s.current)) >= LEVELS.indexOf("B1") },
  { id: "explorer", icon: "🧭", name: "Explorador", desc: "Explora 10 recomendaciones.", test: (s) => Object.keys(s.explored || {}).length >= 10 },
  { id: "polymath", icon: "🌍", name: "Mente curiosa", desc: "Explora 6 áreas distintas.", test: (s) => new Set(Object.values(s.explored || {}).map((v) => v.cat)).size >= 6 },
  { id: "xp1000", icon: "💎", name: "1.000 XP", desc: "Suma mil puntos de experiencia.", test: (s) => s.xp.total >= 1000 },
];

export function checkBadges(state) {
  state.stats.bestStreak = Math.max(state.stats.bestStreak, streak(state));
  const fresh = [];
  for (const b of BADGES) {
    if (!state.badges[b.id] && b.test(state)) {
      state.badges[b.id] = today();
      fresh.push(b);
    }
  }
  return fresh;
}
