// Modo IA opcional: usa TU clave de la API de Claude, guardada solo en este teléfono.
// La llamada va directo del navegador a api.anthropic.com mediante el SDK oficial.
// Nunca subas tu clave al repositorio.

const SDK_URL = "https://esm.sh/@anthropic-ai/sdk@1.14.0";
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

let sdkPromise = null;
function loadSdk() {
  if (!sdkPromise) sdkPromise = import(SDK_URL).then((m) => m.default || m.Anthropic);
  return sdkPromise;
}

async function client(apiKey) {
  const Anthropic = await loadSdk();
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

// Opus y Sonnet admiten reintento automático en otro modelo si un filtro rechaza la petición.
function fallbackParams(model) {
  if (model.startsWith("claude-opus") || model.startsWith("claude-sonnet")) {
    return { betas: [FALLBACK_BETA], fallbacks: "default" };
  }
  return {};
}

const MENTOR = `You are EngLearn, a warm, expert English mentor and cultural curator for a Spanish-speaking adult learner.
The learner is serious, curious and wants to sound cultured and fluent. Avoid childish, robotic or school-like content.
Explanations for the learner are written in neutral Latin American Spanish; English examples are natural and native-like.
Be factually careful: only state cultural or historical facts you are confident about. Never quote song lyrics; describe them instead.`;

async function call({ apiKey, model, system, user, schema, effort, maxTokens }) {
  const c = await client(apiKey);
  const params = {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { effort, ...(schema ? { format: { type: "json_schema", schema } } : {}) },
    ...fallbackParams(model),
  };
  let response;
  try {
    response = await c.beta.messages.create(params);
  } catch (err) {
    throw new Error(friendlyError(err));
  }
  if (response.stop_reason === "refusal") {
    throw new Error("The AI couldn't answer this request. Try asking in a different way.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("The answer was cut off. Please try again.");
  }
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return schema ? JSON.parse(text) : text;
}

function friendlyError(err) {
  const status = err?.status;
  if (status === 401) return "The API key isn't valid. Check it in Settings.";
  if (status === 403) return "Your key doesn't have access to this model.";
  if (status === 429) return "Too many requests or no credit left. Wait a moment or check your account.";
  if (status === 529 || status >= 500) return "The service is busy right now. Try again in a few minutes.";
  if (!navigator.onLine) return "No internet connection.";
  return `Couldn't connect to the AI (${err?.message || "unknown error"}).`;
}

// ── 1. Corregir el micro-reto ──
const REVIEW_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["verdict", "corrections", "used", "tips", "natural"],
  properties: {
    verdict: { type: "string", description: "1–2 frases en español: valida primero la idea del alumno, con calidez." },
    corrections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["said", "natural", "why"],
        properties: {
          said: { type: "string", description: "Fragmento exacto que escribió el alumno." },
          natural: { type: "string", description: "Cómo lo diría un nativo." },
          why: { type: "string", description: "La regla, en español, en una frase breve." },
        },
      },
    },
    used: { type: "array", items: { type: "string" }, description: "Expresiones objetivo que el alumno usó bien." },
    tips: { type: "array", items: { type: "string" }, description: "1–2 consejos en español para mejorar." },
    natural: { type: "string", description: "Toda la respuesta reescrita como la diría un nativo, manteniendo su voz." },
  },
};

export async function reviewAnswer({ apiKey, model, answer, drop, level }) {
  const targets = [
    ...drop.challenge.required.map((r) => r.label),
    ...drop.vault.map((v) => v.term),
  ].join(", ");
  const user = `Learner level: ${level} (CEFR).
Challenge: ${drop.challenge.prompt}
Target expressions: ${targets}

Learner's answer:
"""${answer}"""

Correct it as a friendly mentor. Validate the idea first. Show at most 5 corrections, from most to least important, and skip trivial punctuation.
If the answer is excellent, return an empty corrections list. Use the exact fragments the learner wrote in "said".`;
  return call({ apiKey, model, system: MENTOR, user, schema: REVIEW_SCHEMA, effort: "low", maxTokens: 4000 });
}

// ── 2. Pregunta rápida («¿Qué significa X?») ──
export async function ask({ apiKey, model, question, context, level }) {
  const user = `Learner level: ${level}. Today's story (context): ${context}

Question from the learner: ${question}

Answer in Spanish like a friend who is an expert: give the real meaning (not only the literal one), why it is said that way, and 2 short natural English examples. Max 120 words. Plain text with short paragraphs, no markdown headings.`;
  return call({ apiKey, model, system: MENTOR, user, effort: "low", maxTokens: 2000 });
}

// ── 3. Generar una nueva cápsula (día 8 en adelante) ──
const VAULT_ITEM = {
  type: "object",
  additionalProperties: false,
  required: ["id", "term", "pron", "meaning", "examples", "match"],
  properties: {
    id: { type: "string", description: "kebab-case, único" },
    term: { type: "string" },
    pron: { type: "string", description: "Pronunciación figurada para hispanohablantes, sílaba tónica en MAYÚSCULAS, ej. cam-ÁP-wiz" },
    meaning: { type: "string", description: "Significado real en contexto, en español" },
    examples: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "en"],
        properties: { kind: { type: "string", enum: ["daily", "culture"] }, en: { type: "string" } },
      },
    },
    match: { type: "array", items: { type: "string" }, description: "Regex JS (sin barras) que detectan la expresión y sus formas verbales" },
  },
};

const DROP_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kicker", "title", "forYou", "hook", "fact", "smalltalk", "deeper", "vault", "media", "challenge"],
  properties: {
    kicker: { type: "string", description: "Categorías en español, ej. «Cine · Historia». La primera palabra: Música, Cine, Arte, Historia, Mitología, Ciencia, Diseño, Gastronomía o Sociedad." },
    forYou: { type: "string", description: "Por qué este tema es para el alumno, en inglés sencillo (se muestra como etiqueta de la interfaz), máx. 8 palabras. Ej.: «Because you listen to Kygo»" },
    smalltalk: {
      type: "object",
      additionalProperties: false,
      required: ["en", "es"],
      properties: {
        en: { type: "string", description: "Una frase natural en inglés para sacar este dato en una conversación real y sonar culto" },
        es: { type: "string" },
      },
    },
    deeper: {
      type: "object",
      additionalProperties: false,
      required: ["label", "query"],
      properties: {
        label: { type: "string", description: "Qué investigar después, en español" },
        query: { type: "string", description: "Título exacto del artículo de Wikipedia en inglés" },
      },
    },
    title: { type: "string", description: "Título en inglés, atractivo y breve" },
    hook: {
      type: "array",
      items: { type: "string" },
      description: "3–4 párrafos en inglés. Marca cada expresión de la bóveda como [[id|texto visible]].",
    },
    fact: { type: "string", description: "Dato curioso extra, en español, para conversar" },
    vault: { type: "array", items: VAULT_ITEM, description: "Exactamente 4 expresiones nativas" },
    media: {
      type: "object",
      additionalProperties: false,
      required: ["type", "title", "artist", "year", "why", "notice", "tip", "query"],
      properties: {
        type: { type: "string" },
        title: { type: "string" },
        artist: { type: "string" },
        year: { type: "integer" },
        why: { type: "string" },
        notice: { type: "array", items: { type: "string" }, description: "3 cosas concretas que escuchar o notar, en español" },
        tip: {
          type: "object",
          additionalProperties: false,
          required: ["rule", "example", "es"],
          properties: { rule: { type: "string" }, example: { type: "string" }, es: { type: "string" } },
        },
        query: { type: "string", description: "Texto para buscar en YouTube o Spotify" },
      },
    },
    challenge: {
      type: "object",
      additionalProperties: false,
      required: ["prompt", "required", "bonus"],
      properties: {
        prompt: { type: "string", description: "Pregunta abierta en inglés, personal y real" },
        required: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["label", "match"],
            properties: { label: { type: "string" }, match: { type: "string" } },
          },
          description: "2 expresiones obligatorias con su regex JS",
        },
        bonus: { type: "string", description: "Reto extra opcional, en español" },
      },
    },
  },
};

export async function generateDrop({ apiKey, model, profile, dayNum, level, pastTitles, recycle }) {
  const user = `Create Daily Drop #${dayNum} for this learner.

Profile:
- Music: ${profile.music}
- Film/series: ${profile.screen}
- Interests: ${profile.interests.join(", ")}
- Goal: ${profile.goal}
- Daily time: ${profile.minutes} minutes on a phone

Level for this day: ${level} (CEFR). Write the English story about 15% above this level: slightly harder grammar and vocabulary, still readable.
Already covered (do not repeat these topics): ${pastTitles.join(" | ")}
Recycle naturally in the story or examples at least 2 of these older expressions: ${recycle.join(", ") || "(none yet)"}

Requirements:
- A fascinating, true cultural story (history, art, cinema, music, science, mythology, design, food or society), 180–260 words, 3–4 paragraphs.
- Rotate themes; connect to the learner's tastes when it fits naturally.
- Exactly 4 vault items: phrasal verbs or idioms natives really use. Each item has one everyday example and one example about cinema or music.
- Media: a real, findable song, film scene, documentary or podcast tied to the topic. Describe what to notice; never quote lyrics.
- Grammar tip connected to the story.
- Only facts you are confident about. If unsure about a detail, leave it out.`;
  const drop = await call({ apiKey, model, system: MENTOR, user, schema: DROP_SCHEMA, effort: "medium", maxTokens: 16000 });
  return {
    ...drop,
    id: `ai-${dayNum}`,
    level,
    minutes: Math.min(15, profile.minutes),
    generated: true,
    challenge: { ...drop.challenge, pickOne: true },
  };
}
