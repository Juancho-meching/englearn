// Explorar: recomendaciones gratuitas por área de interés y una selección del día.
// El catálogo vive en explore-a.js y explore-b.js; aquí están las reglas.
import { EXPLORE_A } from "./explore-a.js";
import { EXPLORE_B } from "./explore-b.js";

export const CATS = [
  { id: "cine", name: "Film", emoji: "🎬", tone: "film", match: ["cine", "series", "película", "film", "movie", "cinema"] },
  { id: "musica", name: "Music", emoji: "🎧", tone: "music", match: ["música", "musica", "music"] },
  { id: "historia", name: "History", emoji: "🏛️", tone: "history", match: ["historia", "history"] },
  { id: "arte", name: "Art", emoji: "🎨", tone: "art", match: ["arte", "art"] },
  { id: "tecnologia", name: "Tech", emoji: "💻", tone: "tech", match: ["tecnología", "tecnologia", "tech", "technology"] },
  { id: "ciencia", name: "Science", emoji: "🔭", tone: "science", match: ["ciencia", "science"] },
  { id: "mitologia", name: "Mythology", emoji: "⚡", tone: "myth", match: ["mitología", "mitologia", "myth", "mythology"] },
  { id: "diseno", name: "Design", emoji: "✏️", tone: "design", match: ["diseño", "diseno", "design"] },
  { id: "deporte", name: "Sports", emoji: "⚽", tone: "sport", match: ["deporte", "deportes", "fútbol", "sport", "sports", "football", "soccer"] },
  { id: "gastronomia", name: "Food", emoji: "🍝", tone: "food", match: ["gastronomía", "gastronomia", "comida", "food", "cooking", "gastronomy"] },
  { id: "sociedad", name: "Society", emoji: "🌍", tone: "society", match: ["sociedad", "lenguaje", "society", "language"] },
  { id: "ingles", name: "English", emoji: "🗣️", tone: "english", match: ["inglés", "ingles", "english"] },
];

export const KINDS = {
  video: { label: "Video", action: "YouTube", verb: "Watch" },
  music: { label: "Music", action: "Apple Music", verb: "Listen" },
  podcast: { label: "Podcast", action: "Podcasts", verb: "Listen" },
  wiki: { label: "Wikipedia", action: "Wikipedia", verb: "Read" },
  read: { label: "Reading", action: "Read", verb: "Read" },
  free: { label: "Collection", action: "Open", verb: "Collections" },
};

export const FILTERS = [
  { id: "all", label: "All", kinds: null },
  { id: "watch", label: "Watch", kinds: ["video"] },
  { id: "listen", label: "Listen", kinds: ["music", "podcast"] },
  { id: "read", label: "Read", kinds: ["wiki", "read"] },
  { id: "free", label: "Collections", kinds: ["free"] },
];

function valid(it) {
  if (!it || !it.id || !it.cat || !KINDS[it.kind] || !it.title) return false;
  if (["music", "video", "podcast"].includes(it.kind)) return !!it.q;
  return typeof it.url === "string" && /^https:\/\//.test(it.url);
}

export const ITEMS = [...EXPLORE_A, ...EXPLORE_B].filter(valid);

export const catById = (id) => CATS.find((c) => c.id === id) || CATS[CATS.length - 1];

export function linkFor(it) {
  const q = encodeURIComponent(it.q || "");
  if (it.kind === "music") return `https://music.apple.com/us/search?term=${q}`;
  if (it.kind === "video") return `https://www.youtube.com/results?search_query=${q}`;
  if (it.kind === "podcast") return `https://podcasts.apple.com/us/search?term=${q}`;
  return it.url;
}

// Áreas ordenadas según los gustos del perfil: primero lo que más te interesa.
export function orderedCats(state) {
  const p = state.profile || {};
  const text = [...(Array.isArray(p.interests) ? p.interests : String(p.interests || "").split(","))]
    .map((x) => String(x).trim().toLowerCase());
  const rank = (c) => {
    if (c.id === "musica" && (p.music || "").trim()) return -1;
    const i = text.findIndex((t) => c.match.some((m) => t.includes(m)));
    return i === -1 ? 50 + CATS.indexOf(c) : i;
  };
  return [...CATS].sort((a, b) => rank(a) - rank(b));
}

// Área de la cápsula del día a partir de su «kicker» (p. ej. «Música · Historia»).
export function catForKicker(kicker = "") {
  const first = kicker.split("·")[0].trim().toLowerCase();
  if (first === "lenguaje" || first === "language") return "ingles";
  const c = CATS.find((x) => x.match.some((m) => first.startsWith(m)));
  return c ? c.id : null;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pickFrom(list, seed) {
  if (!list.length) return null;
  return list[hash(seed) % list.length];
}

// Selección del día: cambia cada día y evita lo que ya exploraste.
export function dailyPicks(state, todayIso, drop) {
  const seen = state.explored || {};
  const fresh = ITEMS.filter((it) => !seen[it.id]);
  const pool = fresh.length >= 6 ? fresh : ITEMS;
  const cats = orderedCats(state);
  const dayIndex = Math.floor(Date.parse(todayIso) / 86400000);
  const picks = [];
  const add = (it, why) => {
    if (it && !picks.some((p) => p.item.id === it.id)) picks.push({ item: it, reason: why });
  };

  const dropCat = drop ? catForKicker(drop.kicker) : null;
  if (dropCat) add(pickFrom(pool.filter((it) => it.cat === dropCat), todayIso + "drop"), "Goes with today's lesson");
  add(pickFrom(pool.filter((it) => it.kind === "music"), todayIso + "music"), "To listen to today");

  const top = cats.slice(0, 6);
  const focus = top[dayIndex % top.length];
  add(pickFrom(pool.filter((it) => it.cat === focus.id && it.kind === "video"), todayIso + "video"), `Because you like ${focus.name.toLowerCase()}`);
  const other = top[(dayIndex + 3) % top.length];
  add(pickFrom(pool.filter((it) => it.cat === other.id && ["wiki", "read", "free"].includes(it.kind)), todayIso + "read"), "To read calmly");

  for (let i = 0; picks.length < 4 && i < 20; i++) add(pickFrom(pool, todayIso + "fill" + i), "A surprise");
  return picks;
}

export function filterItems({ cat = "all", filter = "all", q = "" } = {}) {
  const kinds = FILTERS.find((f) => f.id === filter)?.kinds;
  const query = q.trim().toLowerCase();
  return ITEMS.filter(
    (it) =>
      (cat === "all" || it.cat === cat) &&
      (!kinds || kinds.includes(it.kind)) &&
      (!query || `${it.title} ${it.by} ${it.why}`.toLowerCase().includes(query))
  );
}

// Mezcla tipos (video, música, lectura…) y rota cada día para que la vista previa de un área no se repita.
export function mixed(list, todayIso) {
  const groups = {};
  for (const it of list) (groups[it.kind] ||= []).push(it);
  const kinds = Object.keys(groups);
  const shift = hash(todayIso) % Math.max(1, kinds.length);
  const order = [...kinds.slice(shift), ...kinds.slice(0, shift)];
  order.forEach((k) => {
    const g = groups[k];
    const r = hash(todayIso + k) % g.length;
    groups[k] = [...g.slice(r), ...g.slice(0, r)];
  });
  const out = [];
  while (out.length < list.length) for (const k of order) if (groups[k].length) out.push(groups[k].shift());
  return out;
}
