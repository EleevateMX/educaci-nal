import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTeacher } from "@/lib/supabase/server";
import type { LiveSession, Presentation, Slide } from "@/lib/types";
import { Editor } from "@/components/editor/editor";

export const metadata: Metadata = { title: "Editor" };

export default async function EditorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> }) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const { sb } = await getTeacher();
  const [{ data: p }, { data: slides }, { data: sessions }] = await Promise.all([
    sb.from("presentations").select("*").eq("id", id).single(),
    sb.from("slides").select("*").eq("presentation_id", id).order("position").order("created_at"),
    sb.from("sessions").select("*").eq("presentation_id", id).order("created_at", { ascending: false }),
  ]);
  if (!p) notFound();
  return <Editor presentation={p as Presentation} initialSlides={(slides ?? []) as Slide[]} sessions={(sessions ?? []) as LiveSession[]} notice={aviso} />;
}
