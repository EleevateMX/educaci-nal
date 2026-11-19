"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Hourglass, Loader2, PartyPopper, Send, XCircle } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { NuvemeterLogo } from "@/components/brand/logo";
import { Countdown, Leaderboard, Podium } from "@/components/live/gamification";
import { QAList } from "@/components/live/results";
import { AnswerInput } from "@/components/play/answer-input";
import { ThemeToggle } from "@/components/theme";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { useParticipant } from "@/hooks/use-participant";
import { remainingSeconds } from "@/lib/scoring";

export default function PlayPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const p = useParticipant(sessionId);
  const { state } = p;

  if (p.notJoined) {
    return (
      <Shell>
        <Card className="p-6 text-center">
          <p className="mb-4 font-semibold">Necesitas unirte con el código de la sesión.</p>
          <Button asChild>
            <Link href="/join">Ir a unirme</Link>
          </Button>
        </Card>
      </Shell>
    );
  }
  if (!state) {
    return (
      <Shell>
        <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-label="Cargando" />
      </Shell>
    );
  }

  const { session, slide, me, my_response } = state;
  const expired = !!slide && remainingSeconds(session.slide_started_at, slide.settings.time_limit, Date.now(), p.clockOffset) === 0;

  let body: React.ReactNode;
  if (session.status === "ended") {
    body = (
      <div className="flex flex-col gap-6 text-center">
        <PartyPopper className="mx-auto size-12 text-sun" />
        <h2 className="text-2xl font-extrabold">¡Gracias por participar!</h2>
        {me.score > 0 && (
          <p className="text-lg">
            Terminaste en el lugar <strong>#{me.rank}</strong> con <strong className="text-primary">{me.score.toLocaleString("es-MX")}</strong> puntos.
          </p>
        )}
        {p.leaderboard.length > 0 && <Podium entries={p.leaderboard} />}
      </div>
    );
  } else if (session.show_leaderboard) {
    body = (
      <div className="flex flex-col gap-4">
        <h2 className="text-center text-xl font-extrabold">Clasificación</h2>
        <MyRank rank={me.rank} total={me.total} score={me.score} />
        <Leaderboard entries={p.leaderboard} highlightId={me.participant_id} />
      </div>
    );
  } else if (session.status === "lobby" || !slide) {
    body = <Waiting title={`¡Listo, ${me.nickname}!`} text="Espera a que el docente inicie la actividad." />;
  } else if (slide.type === "qa") {
    body = <QAPanel p={p} />;
  } else if (my_response) {
    const reveal = session.show_results && my_response.is_correct !== null;
    body = reveal ? (
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3 text-center">
        {my_response.is_correct ? <CheckCircle2 className="size-20 text-success" /> : <XCircle className="size-20 text-destructive" />}
        <h2 className="text-3xl font-extrabold">{my_response.is_correct ? "¡Correcto!" : "Incorrecto"}</h2>
        {my_response.is_correct && <p className="text-xl font-bold text-primary">+{my_response.points} puntos</p>}
        <MyRank rank={me.rank} total={me.total} score={me.score} />
      </motion.div>
    ) : (
      <Waiting title="¡Respuesta enviada!" text="Mira la pantalla para ver los resultados." icon={<Send className="size-10 text-primary" />} />
    );
  } else if (!session.slide_open || expired) {
    body = <Waiting title={expired ? "¡Se acabó el tiempo!" : "Votación cerrada"} text="Espera la siguiente actividad." />;
  } else {
    body = (
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-2xl font-extrabold leading-tight">{slide.title}</h2>
          <Countdown startedAt={session.slide_started_at} limit={slide.settings.time_limit} clockOffsetMs={p.clockOffset} onExpire={p.refresh} />
        </div>
        {slide.settings.anonymous && <p className="text-xs font-semibold text-muted-foreground">Respuesta anónima</p>}
        <AnswerInput slide={slide} disabled={false} onSubmit={p.submit} />
      </div>
    );
  }

  return (
    <Shell footer={`${me.nickname} · ${me.score.toLocaleString("es-MX")} pts`}>
      {p.error && (
        <p role="alert" className="mb-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
          {p.error}
        </p>
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${slide?.id ?? "none"}-${session.status}-${session.show_leaderboard}-${!!my_response}-${session.show_results}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.2 }}
        >
          {body}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function Shell({ children, footer }: { children: React.ReactNode; footer?: string }) {
  return (
    <main className="nv-sky-bg flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-3">
        <NuvemeterLogo />
        <ThemeToggle />
      </header>
      <section className="mx-auto w-full max-w-xl flex-1 px-4 pb-8 pt-4" aria-live="polite">
        {children}
      </section>
      {footer && <footer className="border-t bg-card/70 px-4 py-2 text-center text-sm font-semibold backdrop-blur">{footer}</footer>}
    </main>
  );
}

function Waiting({ title, text, icon }: { title: string; text: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      {icon ?? (
        <motion.div animate={{ rotate: [0, 180, 360] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>
          <Hourglass className="size-10 text-primary" />
        </motion.div>
      )}
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <p className="text-muted-foreground">{text}</p>
    </div>
  );
}

function MyRank({ rank, total, score }: { rank: number | null; total: number | null; score: number }) {
  if (!rank) return null;
  return (
    <p className="rounded-2xl bg-secondary px-4 py-2 text-center font-semibold text-secondary-foreground">
      Vas en el lugar <strong>#{rank}</strong> de {total} · {score.toLocaleString("es-MX")} pts
    </p>
  );
}

function QAPanel({ p }: { p: ReturnType<typeof useParticipant> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const slide = p.state!.slide!;
  const max = slide.settings.max_per_user ?? 3;
  const left = max - p.state!.my_questions;
  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-2xl font-extrabold">{slide.title}</h2>
      {p.state!.session.slide_open && left > 0 ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            if (await p.ask(text)) setText("");
            setBusy(false);
          }}
        >
          <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={280} placeholder="Tu pregunta es anónima…" aria-label="Tu pregunta" />
          <Button type="submit" disabled={busy || !text.trim()}>
            <Send /> Enviar pregunta ({left} restantes)
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">{left <= 0 ? "Ya enviaste el máximo de preguntas." : "El envío de preguntas está cerrado."}</p>
      )}
      <h3 className="font-bold">Vota las preguntas que también te interesan</h3>
      <QAList questions={p.questions} big={false} onUpvote={p.upvote} votedIds={p.voted} />
    </div>
  );
}
