import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { generateOffline } from "./fallback";
import {
  GENERATED_ACTIVITY_JSON_SCHEMA,
  GeneratedActivitySchema,
  LEVEL_LABEL,
  type GeneratedActivity,
  type GenerateRequest,
} from "./schema";
import { SLIDE_TYPE_META } from "../slides";

export const AI_MODEL = process.env.NUVEMETER_AI_MODEL || "claude-opus-5-5";

export interface GenerateInput extends GenerateRequest {
  pdf?: { base64: string; name: string };
  /** Texto extraído del PDF (para el modo sin IA). */
  pdfText?: string;
}

export interface GenerateOutput {
  activity: GeneratedActivity;
  engine: "claude" | "offline";
  warning?: string;
}

const SYSTEM = `Eres un diseñador instruccional experto que crea actividades interactivas para clases en vivo en Nuvemeter.
Escribe en español neutro, claro y adecuado a la edad. Cada consigna debe poder leerse en un celular en menos de 10 segundos.
Reglas:
- Usa únicamente los tipos de actividad permitidos que se indiquen.
- quiz: 3-4 opciones, exactamente una correcta, distractores plausibles basados en errores comunes. Varía la posición de la correcta.
- truefalse: afirmaciones inequívocas (sin "siempre/nunca" engañosos); mezcla verdaderas y falsas.
- poll y ranking: 3-5 opciones, sin respuesta correcta.
- wordcloud: pide UNA palabra o expresión corta.
- open y qa: preguntas que inviten a reflexionar o a expresar dudas.
- Ordena la secuencia pedagógicamente: activación → desarrollo/comprobación → reflexión/cierre.
- Si se adjunta material, básate SOLO en su contenido; no inventes datos.
- explanation: una frase de retroalimentación para el docente.`;

function buildPrompt(req: GenerateRequest, hasPdf: boolean): string {
  const types = req.types.map((t) => `${t} (${SLIDE_TYPE_META[t].label})`).join(", ");
  return [
    hasPdf ? "Crea una actividad interactiva basada en el documento adjunto." : "Crea una actividad interactiva.",
    req.topic && `Tema: ${req.topic}`,
    `Nivel académico: ${LEVEL_LABEL[req.level]}`,
    req.objective && `Objetivo de aprendizaje: ${req.objective}`,
    `Número de actividades: exactamente ${req.count}`,
    `Tipos permitidos: ${types}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateActivity(input: GenerateInput): Promise<GenerateOutput> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      activity: generateOffline(input, input.pdfText ?? ""),
      engine: "offline",
      warning: "IA no configurada (ANTHROPIC_API_KEY). Se usó el generador sin conexión.",
    };
  }

  const client = new Anthropic({ apiKey });
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (input.pdf) {
    content.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: input.pdf.base64 },
      title: input.pdf.name,
    });
  }
  content.push({ type: "text", text: buildPrompt(input, !!input.pdf) });

  try {
    const stream = client.beta.messages.stream({
      model: AI_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: GENERATED_ACTIVITY_JSON_SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content }],
    });
    const message = await stream.finalMessage();

    if (message.stop_reason === "refusal") throw new Error("La IA rechazó la solicitud.");
    if (message.stop_reason === "max_tokens") throw new Error("La respuesta de la IA se truncó.");
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const parsed = GeneratedActivitySchema.parse(JSON.parse(text));
    return { activity: parsed, engine: "claude" };
  } catch (err) {
    const reason =
      err instanceof Anthropic.AuthenticationError
        ? "clave de API inválida"
        : err instanceof Anthropic.RateLimitError
          ? "límite de uso alcanzado"
          : err instanceof Anthropic.APIError
            ? `error del servicio (${err.status ?? "red"})`
            : err instanceof Error
              ? err.message
              : "error desconocido";
    console.error("[ai] fallo de generación:", err);
    return {
      activity: generateOffline(input, input.pdfText ?? ""),
      engine: "offline",
      warning: `No se pudo usar la IA (${reason}). Se usó el generador sin conexión.`,
    };
  }
}
