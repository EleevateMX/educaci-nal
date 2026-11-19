"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase/client";
import { aggregate } from "@/lib/aggregate";
import { rankParticipants } from "@/lib/scoring";
import type { LeaderboardEntry, LiveSession, Participant, Presentation, QAQuestion, ResponseRow, Slide } from "@/lib/types";
import { friendlyError } from "@/lib/utils";

type Row = { id: string };

function applyChange<T extends Row>(list: T[], payload: RealtimePostgresChangesPayload<T>): T[] {
  if (payload.eventType === "INSERT") {
    return list.some((x) => x.id === payload.new.id) ? list : [...list, payload.new];
  }
  if (payload.eventType === "UPDATE") return list.map((x) => (x.id === payload.new.id ? payload.new : x));
  if (payload.eventType === "DELETE") return list.filter((x) => x.id !== (payload.old as Partial<T>).id);
  return list;
}

/**
 * Estado en vivo de una sesión para el anfitrión y la pantalla de proyección.
 * Combina carga inicial + Supabase Realtime (postgres_changes) + resincronización
 * periódica como red de seguridad ante eventos perdidos.
 */
export function useHostSession(sessionId: string) {
  const sb = supabaseBrowser();
  const [session, setSession] = useState<LiveSession | null>(null);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [responses, setResponses] = useState<ResponseRow[]>([]);
  const [questions, setQuestions] = useState<QAQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const loadedPresentation = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    const { data: s, error: e1 } = await sb.from("sessions").select("*").eq("id", sessionId).single();
    if (e1 || !s) {
      setError(friendlyError(e1?.message) || "Sesión no encontrada");
      setLoading(false);
      return;
    }
    setSession(s as LiveSession);
    const [p, sl, pa, re, qa] = await Promise.all([
      loadedPresentation.current === s.presentation_id
        ? Promise.resolve(null)
        : sb.from("presentations").select("*").eq("id", s.presentation_id).single(),
      sb.from("slides").select("*").eq("presentation_id", s.presentation_id).order("position").order("created_at"),
      sb.from("participants").select("*").eq("session_id", sessionId),
      sb.from("responses").select("*").eq("session_id", sessionId),
      sb.from("qa_questions").select("*").eq("session_id", sessionId),
    ]);
    if (p?.data) {
      setPresentation(p.data as Presentation);
      loadedPresentation.current = s.presentation_id;
    }
    if (sl.data) setSlides(sl.data as Slide[]);
    if (pa.data) setParticipants(pa.data as Participant[]);
    if (re.data) setResponses(re.data as ResponseRow[]);
    if (qa.data) setQuestions(qa.data as QAQuestion[]);
    setLoading(false);
  }, [sb, sessionId]);

  useEffect(() => {
    refresh();
    const filter = `session_id=eq.${sessionId}`;
    const channel = sb
      .channel(`host:${sessionId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "sessions", filter: `id=eq.${sessionId}` }, (p: RealtimePostgresChangesPayload<LiveSession>) => {
        if (p.eventType === "UPDATE") setSession(p.new);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter }, (p: RealtimePostgresChangesPayload<Participant>) =>
        setParticipants((l) => applyChange(l, p)),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "responses", filter }, (p: RealtimePostgresChangesPayload<ResponseRow>) =>
        setResponses((l) => applyChange(l, p)),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "qa_questions", filter }, (p: RealtimePostgresChangesPayload<QAQuestion>) =>
        setQuestions((l) => applyChange(l, p)),
      )
      .subscribe((status: string) => {
        setConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") refresh();
      });
    const safety = setInterval(refresh, 20_000);
    return () => {
      clearInterval(safety);
      sb.removeChannel(channel);
    };
  }, [sb, sessionId, refresh]);

  const currentSlide = useMemo(() => slides.find((s) => s.id === session?.current_slide_id) ?? null, [slides, session?.current_slide_id]);
  const currentIndex = currentSlide ? slides.indexOf(currentSlide) : -1;
  const slideResponses = useMemo(() => responses.filter((r) => r.slide_id === currentSlide?.id), [responses, currentSlide?.id]);
  const slideQuestions = useMemo(() => questions.filter((q) => q.slide_id === currentSlide?.id), [questions, currentSlide?.id]);
  const result = useMemo(() => (currentSlide ? aggregate(currentSlide, slideResponses) : null), [currentSlide, slideResponses]);
  const leaderboard: LeaderboardEntry[] = useMemo(() => rankParticipants(participants), [participants]);

  // --- acciones del anfitrión ---------------------------------------------
  const run = useCallback(
    async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
      const { error } = await fn();
      if (error) setError(friendlyError(error.message));
      else setError(null);
    },
    [],
  );

  const actions = useMemo(
    () => ({
      goTo: (slideId: string) =>
        run(async () => {
          const r = await sb.rpc("go_to_slide", { p_session_id: sessionId, p_slide_id: slideId });
          if (r.data) setSession(r.data as LiveSession);
          return r;
        }),
      patch: (fields: Partial<Pick<LiveSession, "slide_open" | "show_results" | "show_leaderboard" | "locked" | "status">>) =>
        run(async () => {
          setSession((s) => (s ? { ...s, ...fields } : s));
          return sb.from("sessions").update(fields).eq("id", sessionId);
        }),
      end: () =>
        run(() => sb.from("sessions").update({ status: "ended", ended_at: new Date().toISOString(), slide_open: false }).eq("id", sessionId)),
      resetSlide: (slideId: string) =>
        run(async () => {
          const r = await sb.rpc("reset_slide", { p_session_id: sessionId, p_slide_id: slideId });
          await refresh();
          return r;
        }),
      kick: (participantId: string) =>
        run(async () => {
          setParticipants((l) => l.filter((p) => p.id !== participantId));
          return sb.from("participants").delete().eq("id", participantId);
        }),
      moderate: (q: QAQuestion, action: "answered" | "hide") =>
        run(() => sb.from("qa_questions").update(action === "hide" ? { hidden: true } : { answered: !q.answered }).eq("id", q.id)),
    }),
    [sb, sessionId, run, refresh],
  );

  return {
    session,
    presentation,
    slides,
    participants,
    responses,
    questions,
    currentSlide,
    currentIndex,
    slideResponses,
    slideQuestions,
    result,
    leaderboard,
    loading,
    error,
    connected,
    refresh,
    actions,
  };
}
