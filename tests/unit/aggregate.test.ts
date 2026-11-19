import { describe, expect, it } from "vitest";
import { aggregate, describeResponse } from "@/lib/aggregate";
import type { ResponseValue } from "@/lib/types";

const r = (value: ResponseValue, i = 0) => ({ id: `r${i}`, value, participant_id: `p${i}`, created_at: `2026-01-01T00:00:0${i}Z` });
const opts = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "c", label: "C" },
];

describe("aggregate", () => {
  it("encuesta: cuenta votos y porcentajes", () => {
    const res = aggregate({ type: "poll", options: opts, correct: null, settings: {} }, [r({ choices: ["a"] }, 1), r({ choices: ["a"] }, 2), r({ choices: ["b"] }, 3)]);
    expect(res.kind).toBe("options");
    if (res.kind !== "options") return;
    expect(res.options.map((o) => o.count)).toEqual([2, 1, 0]);
    expect(res.options[0].pct).toBe(66.7);
    expect(res.options[0].correct).toBeUndefined();
  });

  it("quiz marca la opción correcta", () => {
    const res = aggregate({ type: "quiz", options: opts, correct: ["b"], settings: {} }, [r({ choice: "b" })]);
    if (res.kind !== "options") throw new Error();
    expect(res.options.find((o) => o.id === "b")).toMatchObject({ correct: true, count: 1, pct: 100 });
  });

  it("verdadero/falso", () => {
    const res = aggregate({ type: "truefalse", options: [], correct: false, settings: {} }, [r({ value: true }), r({ value: false }), r({ value: false })]);
    if (res.kind !== "options") throw new Error();
    expect(res.options.map((o) => [o.label, o.count, o.correct])).toEqual([
      ["Verdadero", 1, false],
      ["Falso", 2, true],
    ]);
  });

  it("escala: promedio y cubetas completas", () => {
    const res = aggregate({ type: "scale", options: [], correct: null, settings: { scale_min: 1, scale_max: 5 } }, [r({ value: 5 }), r({ value: 4 }), r({ value: 4 })]);
    if (res.kind !== "scale") throw new Error();
    expect(res.average).toBe(4.33);
    expect(res.buckets.map((b) => b.count)).toEqual([0, 0, 0, 2, 1]);
  });

  it("ranking: conteo de Borda", () => {
    const res = aggregate({ type: "ranking", options: opts, correct: null, settings: {} }, [r({ order: ["c", "a", "b"] }), r({ order: ["c", "b", "a"] })]);
    if (res.kind !== "ranking") throw new Error();
    expect(res.items[0]).toMatchObject({ id: "c", score: 4, avgPosition: 1, count: 2, pct: 100 });
    expect(res.items.map((i) => i.id)).toEqual(["c", "a", "b"]); // a y b empatan (1 punto); orden estable
  });

  it("nube agrupa acentos y mayúsculas", () => {
    const res = aggregate({ type: "wordcloud", options: [], correct: null, settings: {} }, [r({ words: ["Fotosíntesis", "luz"] }), r({ words: ["fotosintesis"] }), r({ words: ["el"] })]);
    if (res.kind !== "words") throw new Error();
    expect(res.words[0]).toEqual({ text: "fotosíntesis", count: 2 });
    expect(res.words.find((w) => w.text === "el")).toBeUndefined();
  });

  it("describeResponse legible", () => {
    const s = { type: "ranking" as const, options: opts, correct: null, settings: {} };
    expect(describeResponse(s, { order: ["b", "a", "c"] })).toBe("1. B | 2. A | 3. C");
    expect(describeResponse(s, { value: true })).toBe("Verdadero");
  });
});
