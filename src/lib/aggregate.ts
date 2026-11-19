import type { ResponseRow, ResponseValue, SlideOption, SlideSettings, SlideType, SlideCorrect } from "./types";
import { countWords, type WordCount } from "./words";

export interface OptionResult {
  id: string;
  label: string;
  count: number;
  pct: number;
  correct?: boolean;
}

export type SlideResult =
  | { kind: "options"; total: number; options: OptionResult[] }
  | { kind: "scale"; total: number; min: number; max: number; average: number | null; buckets: { value: number; count: number; pct: number }[] }
  | { kind: "words"; total: number; words: WordCount[] }
  | { kind: "texts"; total: number; texts: { id: string; text: string; participant_id: string; created_at: string }[] }
  | { kind: "ranking"; total: number; items: (OptionResult & { score: number; avgPosition: number | null })[] }
  | { kind: "qa"; total: number };

export interface AggregatableSlide {
  type: SlideType;
  options: SlideOption[];
  correct: SlideCorrect;
  settings: SlideSettings;
}

const pct = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 1000) / 10);

function has<K extends string>(v: ResponseValue, key: K): v is Extract<ResponseValue, Record<K, unknown>> {
  return typeof v === "object" && v !== null && key in v;
}

export function aggregate(slide: AggregatableSlide, responses: Pick<ResponseRow, "id" | "value" | "participant_id" | "created_at">[]): SlideResult {
  const total = responses.length;
  switch (slide.type) {
    case "poll":
    case "quiz": {
      const counts = new Map(slide.options.map((o) => [o.id, 0]));
      for (const r of responses) {
        const picks = has(r.value, "choices") ? r.value.choices : has(r.value, "choice") ? [r.value.choice] : [];
        for (const id of picks) if (counts.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      const correct = Array.isArray(slide.correct) ? slide.correct : [];
      return {
        kind: "options",
        total,
        options: slide.options.map((o) => ({
          id: o.id,
          label: o.label,
          count: counts.get(o.id) ?? 0,
          pct: pct(counts.get(o.id) ?? 0, total),
          ...(slide.type === "quiz" ? { correct: correct.includes(o.id) } : {}),
        })),
      };
    }
    case "truefalse": {
      let t = 0;
      let f = 0;
      for (const r of responses) {
        if (has(r.value, "value") && typeof r.value.value === "boolean") {
          if (r.value.value) t++;
          else f++;
        }
      }
      return {
        kind: "options",
        total,
        options: [
          { id: "true", label: "Verdadero", count: t, pct: pct(t, total), correct: slide.correct === true },
          { id: "false", label: "Falso", count: f, pct: pct(f, total), correct: slide.correct === false },
        ],
      };
    }
    case "scale": {
      const min = slide.settings.scale_min ?? 1;
      const max = slide.settings.scale_max ?? 5;
      const counts = new Map<number, number>();
      let sum = 0;
      let n = 0;
      for (const r of responses) {
        if (has(r.value, "value") && typeof r.value.value === "number") {
          counts.set(r.value.value, (counts.get(r.value.value) ?? 0) + 1);
          sum += r.value.value;
          n++;
        }
      }
      const buckets = [];
      for (let v = min; v <= max; v++) buckets.push({ value: v, count: counts.get(v) ?? 0, pct: pct(counts.get(v) ?? 0, n) });
      return { kind: "scale", total, min, max, average: n ? Math.round((sum / n) * 100) / 100 : null, buckets };
    }
    case "wordcloud":
      return { kind: "words", total, words: countWords(responses.map((r) => (has(r.value, "words") ? r.value.words : []))) };
    case "open":
      return {
        kind: "texts",
        total,
        texts: responses
          .filter((r) => has(r.value, "text"))
          .map((r) => ({ id: r.id, text: (r.value as { text: string }).text, participant_id: r.participant_id, created_at: r.created_at }))
          .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      };
    case "ranking": {
      // Conteo de Borda: primer lugar = n-1 puntos ... último = 0.
      const n = slide.options.length;
      const score = new Map(slide.options.map((o) => [o.id, 0]));
      const posSum = new Map(slide.options.map((o) => [o.id, 0]));
      const firsts = new Map(slide.options.map((o) => [o.id, 0]));
      let valid = 0;
      for (const r of responses) {
        if (!has(r.value, "order")) continue;
        valid++;
        r.value.order.forEach((id, idx) => {
          if (!score.has(id)) return;
          score.set(id, (score.get(id) ?? 0) + (n - 1 - idx));
          posSum.set(id, (posSum.get(id) ?? 0) + idx + 1);
          if (idx === 0) firsts.set(id, (firsts.get(id) ?? 0) + 1);
        });
      }
      const maxScore = valid * (n - 1);
      return {
        kind: "ranking",
        total,
        items: slide.options
          .map((o) => ({
            id: o.id,
            label: o.label,
            score: score.get(o.id) ?? 0,
            count: firsts.get(o.id) ?? 0,
            pct: pct(score.get(o.id) ?? 0, maxScore),
            avgPosition: valid ? Math.round(((posSum.get(o.id) ?? 0) / valid) * 100) / 100 : null,
          }))
          .sort((a, b) => b.score - a.score),
      };
    }
    case "qa":
      return { kind: "qa", total };
  }
}

/** Texto plano legible de una respuesta (para CSV/PDF). */
export function describeResponse(slide: AggregatableSlide, value: ResponseValue): string {
  const label = (id: string) => slide.options.find((o) => o.id === id)?.label ?? id;
  if (has(value, "choices")) return value.choices.map(label).join(" | ");
  if (has(value, "choice")) return label(value.choice);
  if (has(value, "order")) return value.order.map((id, i) => `${i + 1}. ${label(id)}`).join(" | ");
  if (has(value, "words")) return value.words.join(", ");
  if (has(value, "text")) return value.text;
  if (has(value, "value")) return typeof value.value === "boolean" ? (value.value ? "Verdadero" : "Falso") : String(value.value);
  return "";
}
