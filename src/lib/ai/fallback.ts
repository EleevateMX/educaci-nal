/**
 * Generador sin conexión (sin IA externa). Se usa cuando no hay
 * ANTHROPIC_API_KEY configurada o si la IA falla. Con texto de un PDF crea
 * preguntas de completar (cloze) y de verdadero/falso a partir del contenido;
 * sin texto usa plantillas pedagógicas por nivel y objetivo.
 */
import type { GeneratedActivity, GeneratedSlide, GenerateRequest } from "./schema";
import { LEVEL_LABEL } from "./schema";
import { wordKey } from "../words";

const STOP = new Set(
  "a al algo ante antes como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era eran es esa esas ese eso esos esta estas este esto estos fue fueron ha han hay la las le les lo los mas más muy no nos o otra otro otros para pero por porque que qué se ser si sí sin sobre son su sus también tiene tienen todo todos tras un una uno unos unas y ya the and of to in is are".split(
    " ",
  ),
);

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/u)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 220 && /[.!?]$/.test(s));
}

export function keywords(text: string, limit = 30): string[] {
  const freq = new Map<string, { word: string; n: number }>();
  for (const raw of text.match(/\p{L}[\p{L}-]{4,}/gu) ?? []) {
    const w = raw.toLowerCase();
    if (STOP.has(w)) continue;
    const k = wordKey(w);
    const e = freq.get(k) ?? { word: w, n: 0 };
    e.n++;
    freq.set(k, e);
  }
  return [...freq.values()]
    .sort((a, b) => b.n - a.n || b.word.length - a.word.length)
    .slice(0, limit)
    .map((e) => e.word);
}

/** PRNG determinista para resultados reproducibles en pruebas. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const empty = { options: [] as string[], correct_option: -1, correct_bool: false };

function clozeFrom(sentence: string, keys: string[], rand: () => number): GeneratedSlide | null {
  const lower = sentence.toLowerCase();
  const target = keys.find((k) => new RegExp(`(^|[^\\p{L}])${k}([^\\p{L}]|$)`, "u").test(lower));
  if (!target) return null;
  const distractors = shuffle(
    keys.filter((k) => wordKey(k) !== wordKey(target)),
    rand,
  ).slice(0, 3);
  if (distractors.length < 2) return null;
  const blanked = sentence.replace(new RegExp(`(^|[^\\p{L}])${target}(?=[^\\p{L}]|$)`, "iu"), "$1_____");
  const options = shuffle([target, ...distractors], rand);
  return {
    type: "quiz",
    title: `Completa: ${blanked}`,
    options,
    correct_option: options.indexOf(target),
    correct_bool: false,
    explanation: `Frase original: "${sentence}"`,
  };
}

function falseVersion(sentence: string, keys: string[], rand: () => number): string | null {
  const lower = sentence.toLowerCase();
  const present = keys.filter((k) => lower.includes(k));
  if (!present.length) return null;
  const target = present[0];
  const swap = shuffle(
    keys.filter((k) => !lower.includes(k)),
    rand,
  )[0];
  if (!swap) return null;
  return sentence.replace(new RegExp(target, "i"), swap);
}

export function generateOffline(req: GenerateRequest, sourceText = "", seed = Date.now()): GeneratedActivity {
  const rand = rng(seed);
  const topic = req.topic || "el tema de hoy";
  const level = LEVEL_LABEL[req.level];
  const want = new Set(req.types);
  const slides: GeneratedSlide[] = [];

  const sentences = shuffle(splitSentences(sourceText), rand);
  const keys = keywords(sourceText);

  if (want.has("wordcloud")) {
    slides.push({ type: "wordcloud", title: `¿Qué palabra asocias con ${topic}?`, ...empty, explanation: "Activa conocimientos previos." });
  }
  if (want.has("scale")) {
    slides.push({
      type: "scale",
      title: `¿Qué tan familiarizado estás con ${topic}?`,
      ...empty,
      explanation: "Diagnóstico inicial de autoconfianza.",
    });
  }

  for (const s of sentences) {
    if (slides.length >= req.count) break;
    if (want.has("quiz") && slides.filter((x) => x.type === "quiz").length <= slides.filter((x) => x.type === "truefalse").length) {
      const q = clozeFrom(s, keys, rand);
      if (q) {
        slides.push(q);
        continue;
      }
    }
    if (want.has("truefalse")) {
      const makeFalse = rand() < 0.5;
      const f = makeFalse ? falseVersion(s, keys, rand) : null;
      slides.push({
        type: "truefalse",
        title: f ?? s,
        options: [],
        correct_option: -1,
        correct_bool: !f,
        explanation: f ? `Es falsa. Original: "${s}"` : "Afirmación tomada literalmente del material.",
      });
    }
  }

  const templates: GeneratedSlide[] = [
    {
      type: "poll",
      title: `¿Qué aspecto de ${topic} te gustaría profundizar?`,
      options: ["Conceptos básicos", "Ejemplos prácticos", "Aplicaciones reales", "Ejercicios"],
      correct_option: -1,
      correct_bool: false,
      explanation: "Permite ajustar la clase a los intereses del grupo.",
    },
    {
      type: "open",
      title: req.objective ? `Explica con tus palabras: ${req.objective}` : `Explica con tus palabras qué es ${topic}.`,
      ...empty,
      explanation: `Pregunta de comprensión para nivel ${level}.`,
    },
    {
      type: "ranking",
      title: `Ordena de más a menos difícil estos aspectos de ${topic}`,
      options: keys.length >= 3 ? keys.slice(0, 4) : ["Definiciones", "Procedimientos", "Ejemplos", "Aplicación"],
      correct_option: -1,
      correct_bool: false,
      explanation: "Revela dónde concentrar el repaso.",
    },
    { type: "qa", title: `¿Qué dudas tienes sobre ${topic}?`, ...empty, explanation: "Preguntas anónimas para cerrar la sesión." },
  ];
  for (const t of templates) {
    if (slides.length >= req.count) break;
    if (want.has(t.type)) slides.push(t);
  }

  return {
    title: req.topic ? `${req.topic} — actividad interactiva` : "Actividad interactiva",
    description: `Generada sin IA externa para ${level}${req.objective ? `. Objetivo: ${req.objective}` : ""}.`,
    slides: slides.slice(0, req.count),
  };
}
