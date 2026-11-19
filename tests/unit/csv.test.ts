import { describe, expect, it } from "vitest";
import { csvEscape, leaderboardCsv, sessionResponsesCsv } from "@/lib/csv";

describe("csv", () => {
  it("escapa comillas, comas y fórmulas", () => {
    expect(csvEscape('Hola, "mundo"')).toBe('"Hola, ""mundo"""');
    expect(csvEscape("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvEscape(null)).toBe("");
  });
  it("exporta respuestas respetando anonimato", () => {
    const csv = sessionResponsesCsv(
      [
        { id: "s1", title: "Encuesta", position: 0, type: "poll", options: [{ id: "a", label: "Sí" }], correct: null, settings: { anonymous: true } },
        { id: "s2", title: "Quiz", position: 1, type: "quiz", options: [{ id: "x", label: "Uno" }], correct: ["x"], settings: {} },
      ],
      [
        { slide_id: "s2", participant_id: "p1", value: { choice: "x" }, is_correct: true, points: 900, response_ms: 2500, created_at: "2026-01-01" },
        { slide_id: "s1", participant_id: "p1", value: { choices: ["a"] }, is_correct: null, points: 0, response_ms: 1000, created_at: "2026-01-01" },
      ],
      [{ id: "p1", nickname: "Ana" }],
    );
    const lines = csv.replace("﻿", "").split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain("Anónimo");
    expect(lines[2]).toBe("2,Quiz,quiz,Ana,Uno,Sí,900,2.5,2026-01-01");
    expect(csv.startsWith("﻿")).toBe(true);
  });
  it("clasificación ordenada", () => {
    expect(leaderboardCsv([{ nickname: "B", score: 1 }, { nickname: "A", score: 5 }]).split("\r\n")[1]).toBe("1,A,5");
  });
});
