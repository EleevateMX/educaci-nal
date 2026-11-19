"use client";
import { ArrowLeft, Download, FileText, Radio, Target, Timer, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SlideTypeIcon } from "@/components/editor/slide-icon";
import { Leaderboard, Podium } from "@/components/live/gamification";
import { ResultsView } from "@/components/live/results";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { aggregate } from "@/lib/aggregate";
import { leaderboardCsv, sessionResponsesCsv } from "@/lib/csv";
import { sessionReportPdf } from "@/lib/pdf";
import { rankParticipants } from "@/lib/scoring";
import { SLIDE_TYPE_META } from "@/lib/slides";
import type { LeaderboardEntry, LiveSession, Participant, Presentation, QAQuestion, ResponseRow, Slide } from "@/lib/types";
import { downloadText, slugify } from "@/lib/utils";

const fmt = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeStyle: "short" });

export function Report({
  session,
  presentation,
  slides,
  participants,
  responses,
  questions,
}: {
  session: LiveSession;
  presentation: Presentation;
  slides: Slide[];
  participants: Participant[];
  responses: ResponseRow[];
  questions: QAQuestion[];
}) {
  const [busy, setBusy] = useState(false);
  const perSlide = useMemo(
    () =>
      slides.map((slide) => {
        const rs = responses.filter((r) => r.slide_id === slide.id);
        const qs = questions.filter((q) => q.slide_id === slide.id);
        return { slide, responses: slide.type === "qa" ? qs.length : rs.length, rows: rs, questions: qs, result: aggregate(slide, rs) };
      }),
    [slides, responses, questions],
  );
  const leaderboard: LeaderboardEntry[] = useMemo(() => rankParticipants(participants), [participants]);
  const scored = responses.filter((r) => r.is_correct !== null);
  const accuracy = scored.length ? Math.round((scored.filter((r) => r.is_correct).length / scored.length) * 100) : null;
  const timed = responses.filter((r) => r.response_ms !== null);
  const avgTime = timed.length ? (timed.reduce((s, r) => s + (r.response_ms ?? 0), 0) / timed.length / 1000).toFixed(1) : null;
  const participation =
    participants.length && slides.length ? Math.round((perSlide.reduce((s, x) => s + Math.min(x.responses, participants.length), 0) / (participants.length * slides.length)) * 100) : 0;
  const base = `${slugify(presentation.title)}-${session.pin}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/dashboard/p/${presentation.id}`} aria-label="Volver">
              <ArrowLeft />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-extrabold">{presentation.title}</h1>
            <p className="text-muted-foreground">
              {fmt.format(new Date(session.created_at))} · PIN {session.pin} · {session.status === "ended" ? "Finalizada" : "En curso"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {session.status !== "ended" && (
            <Button variant="teal" asChild>
              <Link href={`/host/${session.id}`}>
                <Radio /> Volver al panel en vivo
              </Link>
            </Button>
          )}
          <Button variant="outline" onClick={() => downloadText(`${base}-respuestas.csv`, sessionResponsesCsv(slides, responses, participants))}>
            <Download /> CSV respuestas
          </Button>
          <Button variant="outline" onClick={() => downloadText(`${base}-clasificacion.csv`, leaderboardCsv(participants))}>
            <Download /> CSV clasificación
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const doc = await sessionReportPdf({
                title: presentation.title,
                date: fmt.format(new Date(session.created_at)),
                pin: session.pin,
                participants: participants.length,
                slides: perSlide.map(({ slide, result, responses }) => ({ slide, result, responses })),
                leaderboard: leaderboard.slice(0, 20),
              });
              doc.save(`${base}-informe.pdf`);
              setBusy(false);
            }}
          >
            <FileText /> Informe PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Users />} label="Participantes" value={participants.length} />
        <Stat icon={<Radio />} label="Participación" value={`${participation}%`} />
        <Stat icon={<Target />} label="Aciertos (quiz y V/F)" value={accuracy === null ? "—" : `${accuracy}%`} />
        <Stat icon={<Timer />} label="Tiempo medio de respuesta" value={avgTime ? `${avgTime} s` : "—"} />
      </div>

      {leaderboard.some((l) => l.score > 0) && (
        <Card className="grid gap-8 p-6 lg:grid-cols-2">
          <Podium entries={leaderboard.slice(0, 3)} />
          <Leaderboard entries={leaderboard.slice(0, 10)} />
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {perSlide.map(({ slide, result, responses: n, questions: qs }, i) => (
          <Card key={slide.id} className="p-6">
            <div className="mb-4 flex items-start gap-3">
              <SlideTypeIcon type={slide.type} />
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  {i + 1} · {SLIDE_TYPE_META[slide.type].label} · {n} {slide.type === "qa" ? "preguntas" : "respuestas"}
                </p>
                <h2 className="font-bold leading-tight">{slide.title}</h2>
              </div>
            </div>
            <ResultsView result={result} questions={qs} revealCorrect />
          </Card>
        ))}
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className="grid size-11 place-items-center rounded-xl bg-secondary text-secondary-foreground [&_svg]:size-5">{icon}</span>
      <div>
        <p className="text-2xl font-extrabold tabular">{value}</p>
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      </div>
    </Card>
  );
}
