import { NextResponse, type NextRequest } from "next/server";
import { generateActivity } from "@/lib/ai/generate";
import { GenerateRequestSchema, toSlideDraft } from "@/lib/ai/schema";
import { getTeacher } from "@/lib/supabase/server";
import type { SlideDraft } from "@/lib/slides";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const hits = new Map<string, number[]>();

function rateLimited(userId: string) {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(userId, recent);
  return recent.length > 6;
}

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  const { sb, user } = await getTeacher();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  if (rateLimited(user.id)) return NextResponse.json({ error: "Demasiadas solicitudes. Espera un minuto." }, { status: 429 });

  const form = await req.formData();
  const parsed = GenerateRequestSchema.safeParse({
    topic: form.get("topic") ?? "",
    level: form.get("level") ?? undefined,
    objective: form.get("objective") ?? "",
    count: form.get("count") ?? undefined,
    types: form.getAll("types").length ? form.getAll("types") : undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos", details: parsed.error.issues }, { status: 400 });

  const file = form.get("pdf");
  let pdf: { base64: string; name: string } | undefined;
  let pdfText: string | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf") return NextResponse.json({ error: "El archivo debe ser PDF." }, { status: 400 });
    if (file.size > MAX_PDF_BYTES) return NextResponse.json({ error: "El PDF supera 20 MB." }, { status: 413 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    pdf = { base64: Buffer.from(bytes).toString("base64"), name: file.name };
    pdfText = await extractPdfText(bytes.slice());
  }
  if (!parsed.data.topic && !pdf) return NextResponse.json({ error: "Indica un tema o sube un PDF." }, { status: 400 });

  const { activity, engine, warning } = await generateActivity({ ...parsed.data, pdf, pdfText });
  const drafts = activity.slides.map(toSlideDraft).filter((d): d is SlideDraft => d !== null);
  if (!drafts.length) return NextResponse.json({ error: "No se pudieron generar actividades válidas. Prueba con otro tema." }, { status: 422 });

  let presentationId = (form.get("presentation_id") as string | null) || null;
  let start = 0;
  if (presentationId) {
    const { data: last } = await sb.from("slides").select("position").eq("presentation_id", presentationId).order("position", { ascending: false }).limit(1);
    start = (last?.[0]?.position ?? -1) + 1;
  } else {
    const { data: p, error } = await sb
      .from("presentations")
      .insert({ title: activity.title.slice(0, 200), description: activity.description.slice(0, 2000) })
      .select("id")
      .single();
    if (error || !p) return NextResponse.json({ error: error?.message ?? "No se pudo crear" }, { status: 500 });
    presentationId = p.id as string;
  }

  const { error: e2 } = await sb.from("slides").insert(drafts.map((d, i) => ({ ...d, presentation_id: presentationId, position: start + i })));
  if (e2) return NextResponse.json({ error: e2.message }, { status: e2.code === "42501" ? 403 : 500 });

  return NextResponse.json({ presentation_id: presentationId, engine, warning, count: drafts.length });
}
