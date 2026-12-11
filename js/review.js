// Revisión básica sin IA: detecta las expresiones usadas y los errores típicos
// de hispanohablantes. No reemplaza la corrección con IA, pero da feedback inmediato.

const RULES = [
  {
    re: /\blisten(s|ed|ing)?\s+(?!to\b)(music|songs?|the|a|this|that|podcasts?|him|her|them|it)\b/i,
    natural: (m) => m[0].replace(/^(listen\w*)\s+/i, "$1 to "),
    why: "«Listen» siempre va con «to» antes de lo que escuchas.",
  },
  {
    re: /\bbecause is\b/i,
    natural: () => "because it's",
    why: "En inglés la oración necesita sujeto: «it is», no solo «is».",
  },
  {
    re: /(^|[.!?]\s+)is\s+(so|very|really|a|the|my|good|bad|special|important|beautiful)\b/i,
    natural: (m) => m[0].replace(/is\s+/i, "It is "),
    why: "Falta el sujeto. En español se omite («es muy…»), en inglés no: «It is…».",
  },
  {
    re: /\bpeople is\b/i,
    natural: () => "people are",
    why: "«People» es plural: people are, people were.",
  },
  {
    re: /\bI have (\d+) years\b/i,
    natural: (m) => `I am ${m[1]} years old`,
    why: "La edad se dice con «to be»: I am 30 years old.",
  },
  {
    re: /\bdepend(s|ed|ing)? of\b/i,
    natural: (m) => m[0].replace(/of$/i, "on"),
    why: "Se dice «depend on», no «depend of».",
  },
  {
    re: /\bexplain(s|ed)? me\b/i,
    natural: (m) => m[0].replace(/me$/i, "to me"),
    why: "«Explain» necesita «to» antes de la persona: explain to me.",
  },
  {
    re: /\b(I am|I'm) agree\b/i,
    natural: () => "I agree",
    why: "«Agree» ya es verbo: I agree (sin «am»).",
  },
  {
    re: /\bmore (good|bad|big|easy)\b/i,
    natural: (m) => ({ good: "better", bad: "worse", big: "bigger", easy: "easier" })[m[1].toLowerCase()],
    why: "Algunos comparativos no usan «more»: better, worse, bigger, easier.",
  },
  {
    re: /\b(he|she|it) don't\b/i,
    natural: (m) => `${m[1]} doesn't`,
    why: "Con he/she/it se usa «doesn't».",
  },
  {
    // he/she/it + verbo sin -s, salvo después de auxiliares (did he go, can she like…)
    re: /(\b\w+\s+)?\b(he|she|it|the studio|my (?:mom|dad|brother|sister|friend)) (think|want|like|love|need|go|have)\b/i,
    skip: (m) => /^(did|does|didn't|doesn't|can|could|will|would|should|might|must|let|make|made|to|see|saw|watch|hear|heard)\s+$/i.test(m[1] || ""),
    natural: (m) => {
      const v = m[3];
      const third = v.toLowerCase() === "have" ? "has" : v.toLowerCase() === "go" ? "goes" : `${v}s`;
      return `${m[2]} ${third}`;
    },
    said: (m) => `${m[2]} ${m[3]}`,
    why: "En presente, con he/she/it el verbo lleva -s: he thinks, she wants, it has.",
  },
  {
    re: /\bthe (life|love|music|nature) (is|was)\b/i,
    natural: (m) => m[0].replace(/^the /i, "").replace(/^./, (c) => c.toUpperCase()),
    why: "Si hablas de algo en general, no se usa «the»: Life is…, Music is…",
  },
  {
    re: /(^|\s)i(\s|')/,
    natural: () => "I",
    said: () => "i",
    why: "El pronombre «I» siempre va en mayúscula.",
  },
];

export function detectUsed(text, items) {
  return items.filter((it) => (it.match || []).some((p) => new RegExp(p, "i").test(text)));
}

export function basicReview(text, drop) {
  const clean = text.trim();
  const sentences = clean.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const required = drop.challenge.required.map((r) => ({ ...r, ok: new RegExp(r.match, "i").test(clean) }));
  const usedVault = detectUsed(clean, drop.vault);

  const corrections = [];
  for (const rule of RULES) {
    const m = clean.match(rule.re);
    if (m && !(rule.skip && rule.skip(m))) {
      const said = rule.said ? rule.said(m) : m[0];
      corrections.push({ said: said.trim(), natural: rule.natural(m).trim(), why: rule.why });
    }
  }

  const tips = [];
  if (sentences.length < 3) tips.push("Intenta escribir al menos 3 oraciones: la fluidez se construye con volumen.");
  const missing = required.filter((r) => !r.ok);
  if (missing.length) tips.push(`Te faltó usar: ${missing.map((r) => `«${r.label}»`).join(", ")}.`);
  if (drop.challenge.pickOne && usedVault.length === 0) tips.push("Agrega una de las palabras de la bóveda de hoy.");
  if (!missing.length && usedVault.length) tips.push("Usaste las expresiones objetivo. Así se fija el vocabulario.");

  return {
    mode: "basic",
    verdict:
      corrections.length === 0
        ? "No encontré errores típicos. Para una corrección completa, activa el modo IA en Ajustes."
        : `Encontré ${corrections.length} detalle${corrections.length > 1 ? "s" : ""} para pulir.`,
    corrections,
    used: [...required.filter((r) => r.ok).map((r) => r.label), ...usedVault.map((v) => v.term)],
    tips,
    natural: null,
  };
}
