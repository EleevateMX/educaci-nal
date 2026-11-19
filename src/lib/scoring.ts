/**
 * Espejo en TypeScript de public.compute_points (SQL). La fuente de verdad es
 * el servidor; esto sólo se usa para mostrar estimaciones y en pruebas.
 * Correcto = entre 50 % y 100 % de los puntos base según rapidez.
 */
export function computePoints(base: number, elapsedMs: number, limitSeconds?: number | null): number {
  if (!limitSeconds || limitSeconds <= 0) return base;
  const ratio = Math.min(1, Math.max(0, elapsedMs) / (limitSeconds * 1000));
  return Math.max(Math.round(base * 0.5), Math.round(base * (1 - 0.5 * ratio)));
}

/** Segundos restantes de un temporizador, corrigiendo el desfase de reloj con el servidor. */
export function remainingSeconds(
  startedAt: string | null,
  limitSeconds: number | undefined,
  now: number = Date.now(),
  clockOffsetMs = 0,
): number | null {
  if (!startedAt || !limitSeconds) return null;
  const elapsed = now + clockOffsetMs - new Date(startedAt).getTime();
  return Math.max(0, Math.ceil(limitSeconds - elapsed / 1000));
}

export interface PodiumEntry {
  nickname: string;
  score: number;
}

/** Ordena para el podio visual: 2º, 1º, 3º. */
export function podiumOrder<T extends PodiumEntry>(top: T[]): (T & { place: number })[] {
  const ranked = [...top].sort((a, b) => b.score - a.score).slice(0, 3).map((e, i) => ({ ...e, place: i + 1 }));
  const order = [1, 0, 2];
  return order.filter((i) => ranked[i]).map((i) => ranked[i]);
}

/** Ranking de competencia estándar (empates comparten lugar: 1, 2, 2, 4). */
export function rankParticipants<T extends { id: string; nickname: string; score: number; joined_at?: string }>(list: T[]) {
  const sorted = [...list].sort((a, b) => b.score - a.score || (a.joined_at ?? "").localeCompare(b.joined_at ?? ""));
  let rank = 0;
  return sorted.map((p, i) => {
    if (i === 0 || p.score !== sorted[i - 1].score) rank = i + 1;
    return { participant_id: p.id, nickname: p.nickname, score: p.score, rank };
  });
}
