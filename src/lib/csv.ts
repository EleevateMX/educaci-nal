import { describeResponse, type AggregatableSlide } from "./aggregate";
import type { ResponseRow } from "./types";

export function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  // Evita inyección de fórmulas al abrir en Excel/Sheets.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: unknown[][]): string {
  // BOM para que Excel detecte UTF-8 (acentos, ñ).
  return "﻿" + rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
}

export interface ExportSlide extends AggregatableSlide {
  id: string;
  title: string;
  position: number;
}

export function sessionResponsesCsv(
  slides: ExportSlide[],
  responses: Pick<ResponseRow, "slide_id" | "participant_id" | "value" | "is_correct" | "points" | "response_ms" | "created_at">[],
  participants: { id: string; nickname: string }[],
): string {
  const bySlide = new Map(slides.map((s) => [s.id, s]));
  const nick = new Map(participants.map((p) => [p.id, p.nickname]));
  const header = ["#", "Actividad", "Tipo", "Participante", "Respuesta", "Correcta", "Puntos", "Tiempo (s)", "Fecha"];
  const rows = [...responses]
    .filter((r) => bySlide.has(r.slide_id))
    .sort((a, b) => bySlide.get(a.slide_id)!.position - bySlide.get(b.slide_id)!.position || a.created_at.localeCompare(b.created_at))
    .map((r) => {
      const s = bySlide.get(r.slide_id)!;
      const anonymous = !!s.settings.anonymous;
      return [
        s.position + 1,
        s.title,
        s.type,
        anonymous ? "Anónimo" : (nick.get(r.participant_id) ?? "—"),
        describeResponse(s, r.value),
        r.is_correct === null ? "" : r.is_correct ? "Sí" : "No",
        r.points,
        r.response_ms === null ? "" : (r.response_ms / 1000).toFixed(1),
        r.created_at,
      ];
    });
  return toCsv([header, ...rows]);
}

export function leaderboardCsv(participants: { nickname: string; score: number }[]): string {
  const sorted = [...participants].sort((a, b) => b.score - a.score);
  return toCsv([["Lugar", "Participante", "Puntos"], ...sorted.map((p, i) => [i + 1, p.nickname, p.score])]);
}
