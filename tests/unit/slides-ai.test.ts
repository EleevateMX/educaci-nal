import { describe, expect, it } from "vitest";
import { defaultSlide, validateSlide } from "@/lib/slides";
import { SLIDE_TYPES } from "@/lib/types";
import { generateOffline, keywords, splitSentences } from "@/lib/ai/fallback";
import { GenerateRequestSchema, GeneratedActivitySchema, toSlideDraft } from "@/lib/ai/schema";

const TEXT = `La fotosíntesis es el proceso mediante el cual las plantas producen glucosa usando luz solar. Este proceso ocurre principalmente en los cloroplastos de las hojas. La clorofila es el pigmento que absorbe la luz y da el color verde a las plantas. Durante la fotosíntesis las plantas liberan oxígeno a la atmósfera como subproducto. El dióxido de carbono entra a las hojas a través de pequeños poros llamados estomas. Las raíces absorben el agua que también se necesita para la fotosíntesis.`;

describe("slides", () => {
  it("las plantillas por defecto son válidas", () => {
    for (const t of SLIDE_TYPES) expect(validateSlide(defaultSlide(t)), t).toEqual([]);
  });
  it("detecta errores comunes", () => {
    const q = defaultSlide("quiz");
    expect(validateSlide({ ...q, correct: [] })).toContain("Marca la respuesta correcta.");
    expect(validateSlide({ ...q, options: q.options.slice(0, 1) })).toContain("Agrega al menos dos opciones.");
    expect(validateSlide({ ...defaultSlide("open"), title: "  " })).toContain("La pregunta no puede estar vacía.");
  });
});

describe("IA: generador sin conexión", () => {
  it("separa oraciones y extrae palabras clave", () => {
    expect(splitSentences(TEXT).length).toBeGreaterThanOrEqual(5);
    expect(keywords(TEXT)).toContain("fotosíntesis");
  });

  it("genera una actividad válida desde el texto de un PDF", () => {
    const req = GenerateRequestSchema.parse({ topic: "Fotosíntesis", level: "secundaria", count: 6, types: ["wordcloud", "quiz", "truefalse", "open"] });
    const act = generateOffline(req, TEXT, 42);
    expect(GeneratedActivitySchema.parse(act)).toBeTruthy();
    expect(act.slides.length).toBe(6);
    expect(act.slides.some((s) => s.type === "quiz")).toBe(true);
    const drafts = act.slides.map(toSlideDraft);
    expect(drafts.every(Boolean)).toBe(true);
    const quiz = act.slides.find((s) => s.type === "quiz")!;
    expect(quiz.title).toContain("_____");
    expect(quiz.options[quiz.correct_option]).toBeTruthy();
  });

  it("sin texto usa plantillas y respeta los tipos pedidos", () => {
    const req = GenerateRequestSchema.parse({ topic: "Revolución Mexicana", types: ["poll", "open", "qa"], count: 5 });
    const act = generateOffline(req, "", 1);
    expect(act.slides.map((s) => s.type)).toEqual(["poll", "open", "qa"]);
  });

  it("toSlideDraft descarta quiz con índice inválido", () => {
    expect(toSlideDraft({ type: "quiz", title: "x", options: ["a", "b"], correct_option: 5, correct_bool: false, explanation: "" })).toBeNull();
    const ok = toSlideDraft({ type: "truefalse", title: "El sol es una estrella", options: [], correct_option: -1, correct_bool: true, explanation: "" });
    expect(ok?.correct).toBe(true);
  });
});
