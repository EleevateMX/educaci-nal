import type { Slide, SlideOption, SlideSettings, SlideType, SlideCorrect } from "./types";

export interface SlideTypeMeta {
  type: SlideType;
  label: string;
  description: string;
  scored: boolean;
}

export const SLIDE_TYPE_META: Record<SlideType, SlideTypeMeta> = {
  poll: { type: "poll", label: "Encuesta", description: "Opción múltiple sin respuesta correcta.", scored: false },
  quiz: { type: "quiz", label: "Cuestionario", description: "Una respuesta correcta; suma puntos por acierto y rapidez.", scored: true },
  truefalse: { type: "truefalse", label: "Verdadero o falso", description: "Afirmación rápida con puntos.", scored: true },
  wordcloud: { type: "wordcloud", label: "Nube de palabras", description: "Palabras cortas que crecen con cada repetición.", scored: false },
  open: { type: "open", label: "Pregunta abierta", description: "Respuestas de texto libre.", scored: false },
  scale: { type: "scale", label: "Escala de opinión", description: "Valoración numérica (p. ej. 1 a 5).", scored: false },
  ranking: { type: "ranking", label: "Ranking", description: "Ordenar opciones por preferencia o prioridad.", scored: false },
  qa: { type: "qa", label: "Preguntas anónimas", description: "La audiencia envía y vota preguntas de forma anónima.", scored: false },
};

let counter = 0;
export function optionId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function makeOptions(labels: string[]): SlideOption[] {
  return labels.map((label) => ({ id: optionId(), label }));
}

export type SlideDraft = Pick<Slide, "type" | "title" | "options" | "correct" | "settings">;

export function defaultSlide(type: SlideType): SlideDraft {
  switch (type) {
    case "poll":
      return { type, title: "¿Qué opinas?", options: makeOptions(["Opción A", "Opción B", "Opción C"]), correct: null, settings: {} };
    case "quiz": {
      const options = makeOptions(["Respuesta correcta", "Distractor 1", "Distractor 2", "Distractor 3"]);
      return { type, title: "Pregunta del cuestionario", options, correct: [options[0].id], settings: { time_limit: 20, points: 1000 } };
    }
    case "truefalse":
      return { type, title: "Afirmación para evaluar", options: [], correct: true, settings: { time_limit: 15, points: 500 } };
    case "wordcloud":
      return { type, title: "Describe el tema en una palabra", options: [], correct: null, settings: { max_words: 3 } };
    case "open":
      return { type, title: "¿Qué aprendiste hoy?", options: [], correct: null, settings: {} };
    case "scale":
      return {
        type,
        title: "¿Qué tan seguro te sientes con el tema?",
        options: [],
        correct: null,
        settings: { scale_min: 1, scale_max: 5, min_label: "Nada", max_label: "Totalmente" },
      };
    case "ranking":
      return { type, title: "Ordena por importancia", options: makeOptions(["Primero", "Segundo", "Tercero"]), correct: null, settings: {} };
    case "qa":
      return { type, title: "¿Qué dudas tienes?", options: [], correct: null, settings: { max_per_user: 3, anonymous: true } };
  }
}

/** Valida un borrador antes de guardar. Devuelve lista de errores legibles. */
export function validateSlide(s: SlideDraft): string[] {
  const errors: string[] = [];
  if (!s.title.trim()) errors.push("La pregunta no puede estar vacía.");
  const needsOptions = s.type === "poll" || s.type === "quiz" || s.type === "ranking";
  if (needsOptions) {
    if (s.options.length < 2) errors.push("Agrega al menos dos opciones.");
    if (s.options.length > 8) errors.push("Máximo ocho opciones.");
    if (s.options.some((o) => !o.label.trim())) errors.push("Hay opciones vacías.");
  }
  if (s.type === "quiz") {
    const correct = Array.isArray(s.correct) ? s.correct : [];
    if (correct.length === 0 || !correct.every((id) => s.options.some((o) => o.id === id))) {
      errors.push("Marca la respuesta correcta.");
    }
  }
  if (s.type === "truefalse" && typeof s.correct !== "boolean") errors.push("Indica si la afirmación es verdadera o falsa.");
  if (s.type === "scale") {
    const min = s.settings.scale_min ?? 1;
    const max = s.settings.scale_max ?? 5;
    if (!(Number.isInteger(min) && Number.isInteger(max) && max > min && max - min <= 10)) {
      errors.push("La escala debe tener entre 2 y 11 puntos.");
    }
  }
  const t = s.settings.time_limit;
  if (t !== undefined && t !== 0 && (t < 5 || t > 300)) errors.push("El tiempo debe estar entre 5 y 300 segundos.");
  return errors;
}

export function normalizeCorrect(type: SlideType, correct: unknown): SlideCorrect {
  if (type === "quiz") return Array.isArray(correct) ? correct.map(String) : [];
  if (type === "truefalse") return typeof correct === "boolean" ? correct : true;
  return null;
}

export function settingsFor(type: SlideType, s: SlideSettings): SlideSettings {
  const clean: SlideSettings = { ...s };
  if (!SLIDE_TYPE_META[type].scored) delete clean.points;
  return clean;
}
