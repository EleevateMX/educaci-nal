import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTeacher } from "@/lib/supabase/server";
import type { LiveSession, Participant, Presentation, QAQuestion, ResponseRow, Slide } from "@/lib/types";
import { Report } from "./report";

export const metadata: Metadata = { title: "Resultados" };

export default async function SessionResults({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { sb } = await getTeacher();
  const { data: session } = await sb.from("sessions").select("*").eq("id", sessionId).single();
  if (!session) notFound();
  const [{ data: presentation }, { data: slides }, { data: participants }, { data: responses }, { data: questions }] = await Promise.all([
    sb.from("presentations").select("*").eq("id", session.presentation_id).single(),
    sb.from("slides").select("*").eq("presentation_id", session.presentation_id).order("position"),
    sb.from("participants").select("*").eq("session_id", sessionId),
    sb.from("responses").select("*").eq("session_id", sessionId),
    sb.from("qa_questions").select("*").eq("session_id", sessionId),
  ]);
  return (
    <Report
      session={session as LiveSession}
      presentation={presentation as Presentation}
      slides={(slides ?? []) as Slide[]}
      participants={(participants ?? []) as Participant[]}
      responses={(responses ?? []) as ResponseRow[]}
      questions={(questions ?? []) as QAQuestion[]}
    />
  );
}
