// Utilidades de interfaz compartidas: íconos, hojas, avisos, voz y haptics.

export const $ = (sel) => document.querySelector(sel);

export const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export const pad = (n) => String(n).padStart(2, "0");
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Íconos estilo SF Symbols (24×24) ──
const s = (d, w = 1.8) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const f = (d) => `<svg viewBox="0 0 24 24" fill="currentColor">${d}</svg>`;

export const I = {
  // Pestañas: contorno (inactiva) y relleno (activa)
  today: s('<rect x="3.5" y="4.5" width="17" height="16" rx="3.5"/><path d="M3.5 9.5h17M8 2.8v3.4M16 2.8v3.4"/>'),
  todayF: f('<path d="M8 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h.5A3.5 3.5 0 0 1 21 7.5V9H3V7.5A3.5 3.5 0 0 1 6.5 4H7V3a1 1 0 0 1 1-1Zm13 9v6.5a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17.5V11h18Z"/>'),
  games: s('<path d="M7.5 7h9a5 5 0 0 1 4.9 6l-.7 3.4a2.6 2.6 0 0 1-4.4 1.3L14 15.5h-4l-2.3 2.2a2.6 2.6 0 0 1-4.4-1.3L2.6 13A5 5 0 0 1 7.5 7Z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="16" cy="11" r=".6" fill="currentColor"/><circle cx="17.5" cy="12.8" r=".6" fill="currentColor"/>'),
  gamesF: f('<path d="M7.5 6h9a6 6 0 0 1 5.9 7.2l-.7 3.4a3.6 3.6 0 0 1-6 1.8L14 16.6h-4l-1.7 1.8a3.6 3.6 0 0 1-6-1.8l-.7-3.4A6 6 0 0 1 7.5 6Zm.7 3.6a.8.8 0 0 0-.8.8v1h-1a.8.8 0 0 0 0 1.6h1v1a.8.8 0 0 0 1.6 0v-1h1a.8.8 0 0 0 0-1.6H9v-1a.8.8 0 0 0-.8-.8Zm7.8.4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/>'),
  vault: s('<rect x="4" y="3.5" width="5" height="17" rx="1.5"/><rect x="10.5" y="3.5" width="5" height="17" rx="1.5"/><path d="m17.2 5.2 3.3-.9 3 15.6-3.3.9Z" transform="translate(-1.5 0)"/>'),
  vaultF: f('<rect x="3.5" y="3" width="6" height="18" rx="2"/><rect x="10.5" y="3" width="6" height="18" rx="2"/><path d="M17.3 5.6 19.6 5a1 1 0 0 1 1.2.8l2.6 13.7a1 1 0 0 1-.8 1.2l-2.3.4Z" transform="translate(-1.8 0)"/>'),
  progress: s('<path d="M5 20v-6M10 20V9M15 20v-9M20 20V4"/>', 2.2),
  progressF: f('<rect x="3.6" y="12.5" width="3" height="8.5" rx="1.5"/><rect x="8.6" y="7.5" width="3" height="13.5" rx="1.5"/><rect x="13.6" y="10" width="3" height="11" rx="1.5"/><rect x="18.6" y="3" width="3" height="18" rx="1.5"/>'),
  explore: s('<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4Z"/>'),
  exploreF: f('<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm4.6 5.4a.8.8 0 0 0-1-.4l-5.6 2.3a1.4 1.4 0 0 0-.8.8l-2.3 5.6a.8.8 0 0 0 1 1l5.6-2.3a1.4 1.4 0 0 0 .8-.8l2.3-5.6a.8.8 0 0 0 0-.6ZM12 10.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Z"/>'),
  globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/>'),
  gift: s('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12M12 8v13M12 8C10.5 4 6.5 4 7 6.5 7.3 8 12 8 12 8Zm0 0c1.5-4 5.5-4 5-1.5C16.7 8 12 8 12 8Z"/>'),
  settings: s('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>', 1.6),
  settingsF: f('<path fill-rule="evenodd" d="M10.3 1.8a1.7 1.7 0 0 1 3.4 0l.2 1.5a8.6 8.6 0 0 1 2.1.9l1.2-.9a1.7 1.7 0 0 1 2.4 2.4l-.9 1.2c.4.7.7 1.4.9 2.1l1.5.2a1.7 1.7 0 0 1 0 3.4l-1.5.2a8.6 8.6 0 0 1-.9 2.1l.9 1.2a1.7 1.7 0 0 1-2.4 2.4l-1.2-.9a8.6 8.6 0 0 1-2.1.9l-.2 1.5a1.7 1.7 0 0 1-3.4 0l-.2-1.5a8.6 8.6 0 0 1-2.1-.9l-1.2.9a1.7 1.7 0 0 1-2.4-2.4l.9-1.2a8.6 8.6 0 0 1-.9-2.1l-1.5-.2a1.7 1.7 0 0 1 0-3.4l1.5-.2c.2-.7.5-1.4.9-2.1l-.9-1.2a1.7 1.7 0 0 1 2.4-2.4l1.2.9a8.6 8.6 0 0 1 2.1-.9ZM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"/>'),

  speaker: s('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  stop: f('<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/>'),
  play: f('<path d="M8 5.3v13.4a1 1 0 0 0 1.5.9l10.6-6.7a1 1 0 0 0 0-1.8L9.5 4.4A1 1 0 0 0 8 5.3Z"/>'),
  mic: s('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
  check: s('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2.4),
  x: s('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 2.2),
  arrowR: s('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.2),
  back: s('<path d="m15 4.5-7.5 7.5 7.5 7.5"/>', 2.6),
  chevron: s('<path d="m9.5 6 6 6-6 6"/>', 2.2),
  search: s('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', 2),
  ext: s('<path d="M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>'),
  copy: s('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'),
  share: s('<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M6 11H5.5A1.5 1.5 0 0 0 4 12.5v7A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H18"/>'),
  commit: s('<circle cx="12" cy="12" r="3.5"/><path d="M2.5 12h6M15.5 12h6"/>', 2),
  tap: s('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11l4.2.8a2 2 0 0 1 1.6 2.2l-.6 4.5A2 2 0 0 1 15.2 20H11a2 2 0 0 1-1.6-.8L6 14.5a1.4 1.4 0 0 1 2.1-1.8L9 13.5"/>', 1.6),
  question: s('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .9-1 1.6v.4M12 17.2v.1"/>', 2),
  text: s('<path d="M4 18 9 6l5 12M5.7 14h6.6M15 18l3-7 3 7M15.9 16h4.2"/>', 1.8),
  flame: f('<path d="M12.6 2.3a.8.8 0 0 0-1.3.6c0 2.3-1.3 3.9-2.7 5.5C7 10.1 5.5 11.9 5.5 14.6A6.5 6.5 0 0 0 12 21a6.5 6.5 0 0 0 6.5-6.5c0-2.2-.9-4-2-5.4a.8.8 0 0 0-1.4.4c-.1.9-.5 1.6-1.1 2 .2-3.3-.8-6.6-1.4-8.2Z"/>'),
  bolt: f('<path d="M13.2 2.4 4.6 13.1a.8.8 0 0 0 .6 1.3H11l-1.3 7.1a.6.6 0 0 0 1.1.5l8.6-10.7a.8.8 0 0 0-.6-1.3H13l1.3-7.1a.6.6 0 0 0-1.1-.5Z"/>'),
  sparkle: f('<path d="M12 2.5c.4 3.9 2.6 6.1 6.5 6.5-3.9.4-6.1 2.6-6.5 6.5-.4-3.9-2.6-6.1-6.5-6.5 3.9-.4 6.1-2.6 6.5-6.5ZM18.5 14c.2 1.9 1.3 3 3.2 3.2-1.9.2-3 1.3-3.2 3.2-.2-1.9-1.3-3-3.2-3.2 1.9-.2 3-1.3 3.2-3.2Z"/>'),
  timer: s('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.8h5"/>', 2),
  quote: f('<path d="M10 7.5c-3 .8-5 3.3-5 6.6V18h5v-5H7.6c.3-1.6 1.4-2.8 3-3.3Zm9 0c-3 .8-5 3.3-5 6.6V18h5v-5h-2.4c.3-1.6 1.4-2.8 3-3.3Z"/>'),
  music: f('<path d="M19.5 3.2v11.3a3 3 0 1 1-2-2.8V7.4l-8 1.8v7.3a3 3 0 1 1-2-2.8V6.2a1 1 0 0 1 .8-1l10-2.2a1 1 0 0 1 1.2 1Z"/>'),
  video: f('<rect x="2.5" y="5.5" width="13.5" height="13" rx="3"/><path d="m17.5 10.2 3.4-2.3a.7.7 0 0 1 1.1.6v7a.7.7 0 0 1-1.1.6l-3.4-2.3Z"/>'),
  podcast: s('<circle cx="12" cy="10" r="2.2"/><path d="M12 14v6.5M7.5 14.5a6 6 0 1 1 9 0M4.8 17a9.5 9.5 0 1 1 14.4 0"/>', 1.8),
  book: f('<path d="M4 4.8A1.8 1.8 0 0 1 5.8 3H11v17.5a3 3 0 0 0-2-.8H5.8A1.8 1.8 0 0 1 4 17.9Zm9 15.7V3h5.2A1.8 1.8 0 0 1 20 4.8v13.1a1.8 1.8 0 0 1-1.8 1.8H15a3 3 0 0 0-2 .8Z"/>'),
  lock: f('<path d="M12 2.5A4.5 4.5 0 0 0 7.5 7v3H7a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-.5V7A4.5 4.5 0 0 0 12 2.5Zm-2.5 7.5V7a2.5 2.5 0 0 1 5 0v3Z"/>'),
};

// ── Haptics (Android; en iPhone Safari no vibra, pero no falla) ──
export function haptic(kind = "light") {
  try {
    navigator.vibrate?.({ light: 8, success: [10, 40, 18], error: [30, 50, 30] }[kind] || 8);
  } catch {}
}

// ── Avisos ──
let toastTimer = null;
export function toast(msg) {
  const el = $("#toast");
  el.innerHTML = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

export function xpPop(n) {
  const el = document.createElement("div");
  el.className = "xp-pop";
  el.innerHTML = `${I.bolt}+${n} XP`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

// ── Hoja inferior ──
let lastFocus = null;
export function openSheet(html, { tall = false } = {}) {
  const sheet = $("#sheet");
  lastFocus = document.activeElement;
  $("#sheet-body").innerHTML = html;
  sheet.classList.toggle("tall", tall);
  sheet.hidden = false;
  document.body.style.overflow = "hidden";
  sheet.querySelector(".sheet-panel").scrollTop = 0;
}
export function closeSheet() {
  const sheet = $("#sheet");
  if (sheet.hidden) return;
  sheet.hidden = true;
  document.body.style.overflow = "";
  if (lastFocus?.focus) lastFocus.focus({ preventScroll: true });
}
export const sheetHead = (title, sub = "") => `
  <div class="sheet-head">
    <div>${sub ? `<p class="sheet-sub">${sub}</p>` : ""}<h2 class="sheet-title" id="sheet-title">${title}</h2></div>
    <button class="close-btn" data-action="close-sheet" aria-label="Close">${I.x}</button>
  </div>`;

// ── Voz: pronunciación (TTS) ──
// Prefiere las voces Premium/Enhanced del iPhone (se descargan gratis en Ajustes).
// Evita las voces de novedad de Apple y la "Samantha" compacta, que suenan robóticas.
let speakingKey = null;
let voicePref = "";
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|grandma|grandpa|eddy|flo\b|reed|rocko|sandy|shelley|hysterical|deranged|pipe organ/i;
const NICE = /\b(ava|zoe|evan|nathan|joelle|noelle|tom|allison|susan|serena|daniel|karen|moira|tessa|aaron|nicky)\b/i;
const ACCENT = { "en-US": "US", "en-GB": "UK", "en-AU": "Australia", "en-IE": "Ireland", "en-ZA": "South Africa", "en-IN": "India", "en-CA": "Canada" };

export function voiceQuality(v) {
  const id = `${v.name} ${v.voiceURI}`;
  if (NOVELTY.test(id)) return -10;
  if (/premium/i.test(id)) return 4;
  if (/enhanced|neural|natural/i.test(id)) return 3;
  if (/google|microsoft/i.test(id)) return 2;
  if (NICE.test(v.name) && !/compact/i.test(id)) return 1;
  return 0;
}
export function voiceLabel(v) {
  const q = voiceQuality(v);
  const tier = q >= 4 ? " · Premium" : q === 3 ? " · Enhanced" : "";
  const name = v.name.replace(/\s*\((premium|enhanced|mejorada|premium)\)/i, "");
  return `${name}${tier} · ${ACCENT[v.lang?.replace("_", "-")] || v.lang}`;
}
export function englishVoices() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return voices
    .filter((v) => /^en[-_]/i.test(v.lang || "") && voiceQuality(v) > -10)
    .sort((a, b) => voiceQuality(b) - voiceQuality(a) || (b.lang === "en-US") - (a.lang === "en-US") || a.name.localeCompare(b.name));
}
export function setVoicePref(uri) {
  voicePref = uri || "";
}
// iOS a veces entrega la lista vacía al principio (sobre todo en la app de pantalla de inicio)
// y no siempre avisa con "voiceschanged": se reintenta unos segundos.
export function onVoicesReady(fn) {
  window.speechSynthesis?.addEventListener?.("voiceschanged", fn);
}
export function retryVoices(fn, tries = 12) {
  if (englishVoices().length || tries <= 0) return fn();
  try { window.speechSynthesis?.getVoices?.(); } catch {}
  setTimeout(() => retryVoices(fn, tries - 1), 300);
}
export const isHomeScreenApp = () => window.navigator.standalone === true || window.matchMedia?.("(display-mode: standalone)").matches;
function pickVoice() {
  const list = englishVoices();
  return (voicePref && list.find((v) => v.voiceURI === voicePref)) || list[0];
}

export function speak(text, key = text, rate = 0.92) {
  if (!("speechSynthesis" in window)) return toast("This browser can't read text aloud.");
  const synth = window.speechSynthesis;
  if (synth.speaking && speakingKey === key) {
    synth.cancel();
    speakingKey = null;
    syncSpeakButtons();
    return;
  }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  u.lang = v?.lang || "en-US";
  u.rate = rate;
  if (v) u.voice = v;
  u.onend = u.onerror = () => {
    if (speakingKey === key) speakingKey = null;
    syncSpeakButtons();
  };
  speakingKey = key;
  synth.speak(u);
  syncSpeakButtons();
}
export function stopSpeaking() {
  window.speechSynthesis?.cancel();
  speakingKey = null;
}
function syncSpeakButtons() {
  document.querySelectorAll("[data-speak-key]").forEach((b) => {
    const on = b.dataset.speakKey === speakingKey;
    b.classList.toggle("is-active", on);
    if (b.dataset.toggleIcon) b.innerHTML = on ? I.stop : I.speaker;
  });
}

// ── Dictado (reconocimiento de voz) ──
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognizer = null;
export function toggleDictation(btn, onText) {
  if (!SR) return toast("Use your phone keyboard's mic to dictate.");
  if (recognizer) {
    recognizer.stop();
    return;
  }
  recognizer = new SR();
  recognizer.lang = "en-US";
  recognizer.continuous = true;
  recognizer.interimResults = false;
  recognizer.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
    }
  };
  recognizer.onerror = (e) => {
    if (e.error === "not-allowed") toast("Allow microphone access to dictate.");
  };
  recognizer.onend = () => {
    recognizer = null;
    btn?.classList.remove("is-active");
  };
  recognizer.start();
  btn?.classList.add("is-active");
  haptic();
}

// ── Portapapeles ──
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Copied");
}

// Marcado [[id|texto]] → botón tocable
export function markup(p, cls = "term") {
  return esc(p).replace(
    /\[\[([\w-]+)\|([^\]]+)\]\]/g,
    (_, id, text) => `<button class="${cls}" data-action="term" data-id="${id}">${text}</button>`
  );
}
export const plain = (p) => p.replace(/\[\[[\w-]+\|([^\]]+)\]\]/g, "$1");
