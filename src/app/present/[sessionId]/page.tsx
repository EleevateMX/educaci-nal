"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Maximize, Users } from "lucide-react";
import { use, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { NuvemeterLogo } from "@/components/brand/logo";
import { Countdown, Leaderboard, Podium } from "@/components/live/gamification";
import { ResultsView } from "@/components/live/results";
import { useHostSession } from "@/hooks/use-host-session";

/** Pantalla de proyección: pensada para un proyector o TV, sin controles. */
export default function PresentPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const h = useHostSession(sessionId);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  if (h.loading) return <Loader2 className="mx-auto mt-32 size-10 animate-spin text-primary" aria-label="Cargando" />;
  if (!h.session) return <p className="p-8 text-center text-2xl">{h.error ?? "Sesión no encontrada"}</p>;

  const { session, currentSlide: slide } = h;
  const host = origin.replace(/^https?:\/\//, "");
  const answers = slide?.type === "qa" ? h.slideQuestions.length : h.slideResponses.length;

  let view: React.ReactNode;
  let key: string;
  if (session.status === "ended") {
    key = "end";
    view = (
      <div className="flex flex-col items-center gap-10">
        <h1 className="text-6xl font-black">¡Gracias por participar!</h1>
        {h.leaderboard.some((e) => e.score > 0) && <Podium entries={h.leaderboard.slice(0, 3)} big />}
      </div>
    );
  } else if (session.show_leaderboard) {
    key = "lb";
    view = (
      <div className="grid w-full max-w-6xl items-end gap-12 lg:grid-cols-2">
        <Podium entries={h.leaderboard.slice(0, 3)} big />
        <Leaderboard entries={h.leaderboard.slice(0, 8)} big />
      </div>
    );
  } else if (session.status === "lobby" || !slide) {
    key = "lobby";
    view = (
      <div className="grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-3xl font-semibold text-muted-foreground">Entra a</p>
          <p className="text-5xl font-black">{host}/join</p>
          <p className="mt-8 text-3xl font-semibold text-muted-foreground">e ingresa el código</p>
          <p className="text-[9rem] font-black leading-none tracking-widest tabular text-primary">
            {session.pin.slice(0, 3)} {session.pin.slice(3)}
          </p>
        </div>
        {origin && (
          <div className="rounded-3xl bg-white p-6 shadow-2xl">
            <QRCodeSVG value={`${origin}/join?pin=${session.pin}`} size={300} level="M" title="Escanea para unirte" />
          </div>
        )}
        <div className="lg:col-span-2">
          <p className="mb-4 flex items-center gap-2 text-2xl font-bold">
            <Users /> {h.participants.length} {h.participants.length === 1 ? "participante" : "participantes"}
          </p>
          <ul className="flex flex-wrap gap-3">
            <AnimatePresence>
              {h.participants.map((p, i) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.5, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="rounded-full px-5 py-2 text-xl font-bold text-chart-ink"
                  style={{ background: `var(--chart-${(i % 8) + 1})` }}
                >
                  {p.nickname}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    );
  } else {
    key = `slide-${slide.id}`;
    view = (
      <div className="flex w-full max-w-6xl flex-col gap-10">
        <div className="flex items-start justify-between gap-6">
          <h1 className="text-5xl font-black leading-tight">{slide.title}</h1>
          {session.slide_open && <Countdown startedAt={session.slide_started_at} limit={slide.settings.time_limit} big />}
        </div>
        {h.result && (
          <ResultsView
            result={h.result}
            questions={h.slideQuestions}
            revealCorrect={session.show_results}
            hidden={!session.show_results && slide.type !== "qa"}
            big
          />
        )}
      </div>
    );
  }

  return (
    <main className="nv-sky-bg relative flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-10 py-6">
        <NuvemeterLogo showEndorsement className="scale-125 origin-left" />
        <div className="flex items-center gap-6 text-xl font-bold text-muted-foreground">
          {session.status === "live" && slide && (
            <span className="tabular">
              {answers} {answers === 1 ? "respuesta" : "respuestas"}
            </span>
          )}
          <span className="rounded-full bg-card px-4 py-1 tabular shadow">
            {host}/join · <span className="text-primary">{session.pin}</span>
          </span>
          <button
            onClick={() => document.documentElement.requestFullscreen?.()}
            className="rounded-full p-2 hover:bg-card"
            aria-label="Pantalla completa"
          >
            <Maximize />
          </button>
        </div>
      </header>
      <section className="flex flex-1 items-center justify-center px-10 pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={key}
            className="flex w-full justify-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.35 }}
          >
            {view}
          </motion.div>
        </AnimatePresence>
      </section>
    </main>
  );
}
