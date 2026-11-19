import { describe, expect, it } from "vitest";
import { computePoints, podiumOrder, rankParticipants, remainingSeconds } from "@/lib/scoring";

describe("scoring", () => {
  it("puntos entre 50% y 100% según rapidez", () => {
    expect(computePoints(1000, 0, 20)).toBe(1000);
    expect(computePoints(1000, 10_000, 20)).toBe(750);
    expect(computePoints(1000, 60_000, 20)).toBe(500);
    expect(computePoints(800, 5_000, 0)).toBe(800);
  });
  it("temporizador con desfase de reloj", () => {
    const start = "2026-01-01T00:00:00.000Z";
    const now = Date.parse(start) + 4_200;
    expect(remainingSeconds(start, 10, now)).toBe(6);
    expect(remainingSeconds(start, 10, now, 2_000)).toBe(4);
    expect(remainingSeconds(start, 3, now)).toBe(0);
    expect(remainingSeconds(null, 10, now)).toBeNull();
  });
  it("podio en orden 2-1-3", () => {
    const p = podiumOrder([
      { nickname: "c", score: 10 },
      { nickname: "a", score: 30 },
      { nickname: "b", score: 20 },
      { nickname: "d", score: 5 },
    ]);
    expect(p.map((e) => [e.nickname, e.place])).toEqual([
      ["b", 2],
      ["a", 1],
      ["c", 3],
    ]);
  });
  it("ranking con empates", () => {
    const r = rankParticipants([
      { id: "a", nickname: "A", score: 10 },
      { id: "b", nickname: "B", score: 30 },
      { id: "c", nickname: "C", score: 10 },
      { id: "d", nickname: "D", score: 5 },
    ]);
    expect(r.map((e) => [e.nickname, e.rank])).toEqual([["B", 1], ["A", 2], ["C", 2], ["D", 4]]);
  });
});
