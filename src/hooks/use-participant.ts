"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { LeaderboardEntry, ParticipantState, QAQuestion, ResponseValue } from "@/lib/types";
import { friendlyError } from "@/lib/utils";

/**
 * Estado del estudiante. Escucha cambios de la sesión vía Realtime y vuelve a
 * pedir su estado saneado (participant_state) cada vez que algo cambia.
 */
export function useParticipant(sessionId: string) {
  const sb = supabaseBrowser();
  const [state, setState] = useState<ParticipantState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notJoined, setNotJoined] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [questions, setQuestions] = useState<QAQuestion[]>([]);
  const [voted, setVoted] = useState<Set<string>>(new Set());
  const inflight = useRef(false);
  const again = useRef(false);

  const refresh = useCallback(async () => {
    if (inflight.current) {
      again.current = true;
      return;
    }
    inflight.current = true;
    try {
      const t0 = Date.now();
      const { data, error } = await sb.rpc("participant_state", { p_session_id: sessionId });
      if (error) {
        if (error.message.includes("not_a_participant")) setNotJoined(true);
        else setError(friendlyError(error.message));
        return;
      }
      const st = data as ParticipantState;
      const rtt = Date.now() - t0;
      setClockOffset(new Date(st.session.server_now).getTime() - (t0 + rtt / 2));
      setState(st);
      if (st.session.show_leaderboard || st.session.status === "ended") {
        const lb = await sb.rpc("leaderboard", { p_session_id: sessionId, p_limit: 10 });
        if (lb.data) setLeaderboard(lb.data as LeaderboardEntry[]);
      }
      if (st.slide?.type === "qa") {
        const [qs, vs] = await Promise.all([
          sb.from("qa_questions").select("*").eq("session_id", sessionId).eq("slide_id", st.slide.id),
          sb.from("qa_votes").select("question_id"),
        ]);
        if (qs.data) setQuestions(qs.data as QAQuestion[]);
        if (vs.data) setVoted(new Set((vs.data as { question_id: string }[]).map((v) => v.question_id)));
      }
    } finally {
      inflight.current = false;
      if (again.current) {
        again.current = false;
        void refresh();
      }
    }
  }, [sb, sessionId]);

  useEffect(() => {
    refresh();
    const channel = sb
      .channel(`play:${sessionId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "sessions", filter: `id=eq.${sessionId}` }, () => refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "qa_questions", filter: `session_id=eq.${sessionId}` }, () => refresh())
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") refresh();
      });
    // Red de seguridad si el websocket se corta (redes escolares inestables).
    const safety = setInterval(refresh, 8_000);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(safety);
      document.removeEventListener("visibilitychange", onVisible);
      sb.removeChannel(channel);
    };
  }, [sb, sessionId, refresh]);

  const submit = useCallback(
    async (value: ResponseValue) => {
      if (!state?.slide) return false;
      const { error } = await sb.rpc("submit_response", { p_session_id: sessionId, p_slide_id: state.slide.id, p_value: value });
      if (error) {
        setError(friendlyError(error.message));
        await refresh();
        return false;
      }
      setError(null);
      await refresh();
      return true;
    },
    [sb, sessionId, state?.slide, refresh],
  );

  const ask = useCallback(
    async (text: string) => {
      if (!state?.slide) return false;
      const { error } = await sb.rpc("submit_question", { p_session_id: sessionId, p_slide_id: state.slide.id, p_text: text });
      if (error) {
        setError(friendlyError(error.message));
        return false;
      }
      setError(null);
      await refresh();
      return true;
    },
    [sb, sessionId, state?.slide, refresh],
  );

  const upvote = useCallback(
    async (q: QAQuestion) => {
      setVoted((v) => new Set(v).add(q.id));
      const { error } = await sb.rpc("upvote_question", { p_question_id: q.id });
      if (error) setError(friendlyError(error.message));
      await refresh();
    },
    [sb, refresh],
  );

  return { state, error, setError, notJoined, clockOffset, leaderboard, questions, voted, submit, ask, upvote, refresh };
}
