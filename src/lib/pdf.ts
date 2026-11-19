"use client";
import type { SlideResult } from "./aggregate";
import { SLIDE_TYPE_META } from "./slides";
import type { LeaderboardEntry, Slide } from "./types";

const VIOLET: [number, number, number] = [106, 61, 240];
const INK: [number, number, number] = [22, 19, 45];

/** Informe PDF de una sesión (resumen por actividad + clasificación). */
export async function sessionReportPdf(opts: {
  title: string;
  date: string;
  pin: string;
  participants: number;
  slides: { slide: Slide; result: SlideResult; responses: number }[];
  leaderboard: LeaderboardEntry[];
}) {
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();

  doc.setFillColor(...VIOLET);
  doc.rect(0, 0, W, 70, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("nuvemeter", 40, 42);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Informe de sesión · Nuvora", W - 40, 42, { align: "right" });

  doc.setTextColor(...INK);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(doc.splitTextToSize(opts.title, W - 80), 40, 105);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`${opts.date} · PIN ${opts.pin} · ${opts.participants} participantes`, 40, 128);

  let y = 150;
  opts.slides.forEach(({ slide, result, responses }, i) => {
    const head = `${i + 1}. ${slide.title}`;
    const body: (string | number)[][] = [];
    let columns = ["Opción", "Votos", "%"];
    switch (result.kind) {
      case "options":
        result.options.forEach((o) => body.push([`${o.correct ? "✓ " : ""}${o.label}`, o.count, `${o.pct}%`]));
        break;
      case "scale":
        columns = ["Valor", "Votos", "%"];
        result.buckets.forEach((b) => body.push([b.value, b.count, `${b.pct}%`]));
        body.push(["Promedio", result.average ?? "—", ""]);
        break;
      case "words":
        columns = ["Palabra", "Menciones", ""];
        result.words.slice(0, 15).forEach((w) => body.push([w.text, w.count, ""]));
        break;
      case "texts":
        columns = ["Respuesta", "", ""];
        result.texts.slice(0, 30).forEach((t) => body.push([t.text, "", ""]));
        break;
      case "ranking":
        columns = ["Opción", "Puntaje Borda", "Pos. media"];
        result.items.forEach((it) => body.push([it.label, it.score, it.avgPosition ?? "—"]));
        break;
      case "qa":
        columns = ["Preguntas", "", ""];
        body.push([`${responses} preguntas recibidas`, "", ""]);
        break;
    }
    autoTable(doc, {
      startY: y,
      head: [[{ content: `${head}  ·  ${SLIDE_TYPE_META[slide.type].label} · ${responses} respuestas`, colSpan: 3 }], columns],
      body,
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 5, textColor: INK },
      headStyles: { fillColor: [241, 238, 251], textColor: INK, fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: "auto" }, 1: { cellWidth: 80, halign: "right" }, 2: { cellWidth: 70, halign: "right" } },
      margin: { left: 40, right: 40 },
    });
    // @ts-expect-error lastAutoTable lo agrega el plugin
    y = doc.lastAutoTable.finalY + 18;
  });

  if (opts.leaderboard.some((l) => l.score > 0)) {
    autoTable(doc, {
      startY: y,
      head: [["Lugar", "Participante", "Puntos"]],
      body: opts.leaderboard.map((l) => [l.rank, l.nickname, l.score]),
      theme: "striped",
      styles: { fontSize: 9 },
      headStyles: { fillColor: VIOLET },
      margin: { left: 40, right: 40 },
    });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`Nuvemeter by Nuvora · página ${p} de ${pages}`, W / 2, doc.internal.pageSize.getHeight() - 20, { align: "center" });
  }
  return doc;
}
