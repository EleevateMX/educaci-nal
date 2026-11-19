import { z } from "zod";
import { SLIDE_TYPES, type SlideType } from "../types";
import { makeOptions, validateSlide, type SlideDraft } from "../slides";

export const LEVELS = ["primaria", "secundaria", "preparatoria", "universidad", "posgrado", "capacitacion"] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABEL: Record<Level, string> = {
  primaria: "Primaria",
  secundaria: "Secundaria",
  preparatoria: "Preparatoria / Bachillerato",
  universidad: "Universidad",
  posgrado: "Posgrado",
  capacitacion: "Capacitación profesional",
};

export const GenerateRequestSchema = z.object({
  topic: z.string().trim().max(200).default(""),
  level: z.enum(LEVELS).default("secundaria"),
  objective: z.string().trim().max(500).default(""),
  count: z.coerce.number().int().min(3).max(15).default(6),
  types: z.array(z.enum(SLIDE_TYPES)).min(1).default(["quiz", "truefalse", "poll", "wordcloud", "open"]),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

/** Forma que devuelve la IA (plana para que el esquema JSON sea estricto). */
export const GeneratedSlideSchema = z.object({
  type: z.enum(SLIDE_TYPES),
  title: z.string().min(1).max(500),
  options: z.array(z.string().max(200)).max(8),
  correct_option: z.number().int().min(-1).max(7),
  correct_bool: z.boolean(),
  explanation: z.string().max(1000),
});

export const GeneratedActivitySchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000),
  slides: z.array(GeneratedSlideSchema).min(1).max(20),
});
export type GeneratedActivity = z.infer<typeof GeneratedActivitySchema>;
export type GeneratedSlide = z.infer<typeof GeneratedSlideSchema>;

/** JSON Schema estricto para salidas estructuradas de Claude. */
export const GENERATED_ACTIVITY_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "description", "slides"],
  properties: {
    title: { type: "string", description: "Título breve de la actividad" },
    description: { type: "string", description: "Resumen de 1-2 frases con el objetivo de aprendizaje" },
    slides: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "title", "options", "correct_option", "correct_bool", "explanation"],
        properties: {
          type: { type: "string", enum: [...SLIDE_TYPES] },
          title: { type: "string", description: "Pregunta o consigna tal como la verá el estudiante" },
          options: {
            type: "array",
            items: { type: "string" },
            description: "Opciones para poll/quiz/ranking (2-6). Vacío para los demás tipos.",
          },
          correct_option: { type: "integer", description: "Índice (base 0) de la opción correcta en quiz; -1 en otros tipos" },
          correct_bool: { type: "boolean", description: "Para truefalse: si la afirmación es verdadera. false en otros tipos." },
          explanation: { type: "string", description: "Retroalimentación breve para el docente" },
        },
      },
    },
  },
} as const;

/** Convierte una diapositiva generada en un borrador válido (o null si no se puede reparar). */
export function toSlideDraft(g: GeneratedSlide): SlideDraft | null {
  const type: SlideType = g.type;
  const notes = g.explanation?.trim() || undefined;
  const base = { title: g.title.trim() };
  let draft: SlideDraft;
  switch (type) {
    case "quiz": {
      const labels = g.options.map((o) => o.trim()).filter(Boolean).slice(0, 6);
      if (labels.length < 2 || g.correct_option < 0 || g.correct_option >= labels.length) return null;
      const options = makeOptions(labels);
      draft = { type, ...base, options, correct: [options[g.correct_option].id], settings: { time_limit: 20, points: 1000, notes } };
      break;
    }
    case "poll":
    case "ranking": {
      const labels = g.options.map((o) => o.trim()).filter(Boolean).slice(0, 6);
      if (labels.length < 2) return null;
      draft = { type, ...base, options: makeOptions(labels), correct: null, settings: { notes } };
      break;
    }
    case "truefalse":
      draft = { type, ...base, options: [], correct: g.correct_bool, settings: { time_limit: 15, points: 500, notes } };
      break;
    case "scale":
      draft = { type, ...base, options: [], correct: null, settings: { scale_min: 1, scale_max: 5, min_label: "Poco", max_label: "Mucho", notes } };
      break;
    case "wordcloud":
      draft = { type, ...base, options: [], correct: null, settings: { max_words: 3, notes } };
      break;
    case "open":
      draft = { type, ...base, options: [], correct: null, settings: { notes } };
      break;
    case "qa":
      draft = { type, ...base, options: [], correct: null, settings: { max_per_user: 3, anonymous: true, notes } };
      break;
  }
  return validateSlide(draft).length === 0 ? draft : null;
}
