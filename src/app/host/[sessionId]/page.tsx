"use client";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LockOpen,
  MonitorPlay,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { NuvemeterLogo } from "@/components/brand/logo";
import { SlideTypeIcon } from "@/components/editor/slide-icon";
import { Countdown, Leaderboard } from "@/components/live/gamification";
import { ResultsView } from "@/components/live/results";
import { ThemeToggle } from "@/components/theme";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { useHostSession } from "@/hooks/use-host-session";
import { SLIDE_TYPE_META } from "@/lib/slides";
import { cn } from "@/lib/utils";

export default function HostPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const router = useRouter();
  const h = useHostSession(sessionId);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  // Atajos de teclado: ← → para navegar, R revelar, L clasificación.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      if (e.key === "ArrowRight" && h.slides[h.currentIndex + 1]) h.actions.goTo(h.slides[h.currentIndex + 1].id);
      if (e.key === "ArrowLeft" && h.currentIndex > 0) h.actions.goTo(h.slides[h.currentIndex - 1].id);
      if (e.key.toLowerCase() === "r" && h.session) h.actions.patch({ show_results: !h.session.show_results });
      if (e.key.toLowerCase() === "l" && h.session) h.actions.patch({ show_leaderboard: !h.session.show_leaderboard });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [h.slides, h.currentIndex, h.session, h.actions]);

  if (h.loading) return <Loader2 className="mx-auto mt-24 size-8 animate-spin text-primary" aria-label="Cargando" />;
  if (!h.session) return <p className="p-8 text-center">{h.error ?? "Sesión no encontrada"}</p>;

  const { session, currentSlide: slide, currentIndex } = h;
  const joinUrl = `${origin}/join?pin=${session.pin}`;
  const started = session.status !== "lobby";
  const ended = session.status === "ended";
  const scored = slide ? SLIDE_TYPE_META[slide.type].scored : false;

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
          <Link href={`/dashboard/p/${session.presentation_id}`} aria-label="Volver al editor">
            <NuvemeterLogo />
          </Link>
          <span className="hidden truncate font-semibold text-muted-foreground md:inline">{h.presentation?.title}</span>
          <span className="ml-auto flex items-center gap-2">
            <Badge className={cn(h.connected ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>
              {h.connected ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
              {h.connected ? "En vivo" : "Reconectando"}
            </Badge>
            <ThemeToggle />
            <Button variant="outline" onClick={() => window.open(`/present/${session.id}`, "nuvemeter-present", "popup")}>
              <MonitorPlay /> Proyección
            </Button>
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[1fr_22rem]">
        <section className="flex flex-col gap-4">
          {h.error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-2 text-sm font-semibold text-destructive">
              {h.error}
            </p>
          )}

          {/* Controles principales */}
          <Card className="flex flex-wrap items-center gap-2 p-3">
            <Button variant="outline" size="icon" aria-label="Anterior (←)" disabled={currentIndex <= 0 || ended} onClick={() => h.actions.goTo(h.slides[currentIndex - 1].id)}>
              <ChevronLeft />
            </Button>
            {!started ? (
              <Button size="lg" onClick={() => slide && h.actions.goTo(slide.id)}>
                <Play /> Iniciar actividad 1
              </Button>
            ) : (
              <span className="px-2 text-sm font-bold tabular">
                {currentIndex + 1} / {h.slides.length}
              </span>
            )}
            <Button variant="outline" size="icon" aria-label="Siguiente (→)" disabled={currentIndex >= h.slides.length - 1 || ended} onClick={() => h.actions.goTo(h.slides[currentIndex + 1].id)}>
              <ChevronRight />
            </Button>
            <span className="mx-1 h-6 w-px bg-border" />
            {started && !ended && (
              <>
                <Button variant={session.slide_open ? "secondary" : "teal"} onClick={() => h.actions.patch({ slide_open: !session.slide_open })}>
                  {session.slide_open ? <Pause /> : <Play />} {session.slide_open ? "Cerrar votación" : "Abrir votación"}
                </Button>
                <Button variant={session.show_results ? "secondary" : "default"} onClick={() => h.actions.patch({ show_results: !session.show_results, ...(scored && !session.show_results ? { slide_open: false } : {}) })}>
                  {session.show_results ? <EyeOff /> : <Eye />} {session.show_results ? "Ocultar resultados" : scored ? "Revelar respuesta" : "Mostrar resultados"}
                </Button>
                <Button variant={session.show_leaderboard ? "secondary" : "outline"} onClick={() => h.actions.patch({ show_leaderboard: !session.show_leaderboard })}>
                  <Trophy /> {session.show_leaderboard ? "Ocultar podio" : "Clasificación"}
                </Button>
                {slide && (
                  <Button variant="ghost" size="icon" aria-label="Reiniciar respuestas de esta actividad" onClick={() => confirm("¿Borrar las respuestas de esta actividad?") && h.actions.resetSlide(slide.id)}>
                    <RotateCcw />
                  </Button>
                )}
              </>
            )}
            <span className="ml-auto" />
            {!ended ? (
              <Button
                variant="destructive"
                onClick={async () => {
                  if (!confirm("¿Finalizar la sesión? Los estudiantes verán el resumen final.")) return;
                  await h.actions.end();
                  router.push(`/dashboard/s/${session.id}`);
                }}
              >
                <Square /> Finalizar
              </Button>
            ) : (
              <Button asChild>
                <Link href={`/dashboard/s/${session.id}`}>Ver informe</Link>
              </Button>
            )}
          </Card>

          {/* Actividad actual */}
          {slide && (
            <Card className="p-6">
              <div className="mb-4 flex items-start gap-3">
                <SlideTypeIcon type={slide.type} className="size-10" />
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{SLIDE_TYPE_META[slide.type].label}</p>
                  <h1 className="text-2xl font-extrabold leading-tight">{slide.title}</h1>
                </div>
                {started && session.slide_open && <Countdown startedAt={session.slide_started_at} limit={slide.settings.time_limit} />}
              </div>
              {slide.settings.notes && <p className="mb-4 rounded-xl bg-sun/15 p-3 text-sm"><strong>Nota:</strong> {slide.settings.notes}</p>}
              <div className="mb-3 flex items-center gap-4 text-sm font-semibold text-muted-foreground">
                <span className="tabular">
                  {slide.type === "qa" ? h.slideQuestions.length : h.slideResponses.length} / {h.participants.length} respuestas
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-teal transition-all"
                    style={{ width: `${h.participants.length ? Math.min(100, ((slide.type === "qa" ? h.slideQuestions.length : h.slideResponses.length) / h.participants.length) * 100) : 0}%` }}
                  />
                </div>
              </div>
              {h.result && (
                <ResultsView result={h.result} questions={h.slideQuestions} revealCorrect={session.show_results} onQuestionAction={h.actions.moderate} />
              )}
            </Card>
          )}

          {/* Navegación por actividades */}
          <nav aria-label="Actividades" className="flex gap-2 overflow-x-auto pb-2">
            {h.slides.map((s, i) => (
              <button
                key={s.id}
                disabled={ended}
                onClick={() => h.actions.goTo(s.id)}
                className={cn(
                  "flex w-40 shrink-0 items-center gap-2 rounded-xl border bg-card p-2 text-left text-xs transition-colors",
                  s.id === slide?.id && started ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/40",
                )}
              >
                <SlideTypeIcon type={s.type} className="size-7" />
                <span className="line-clamp-2 font-semibold">
                  {i + 1}. {s.title}
                </span>
              </button>
            ))}
          </nav>
        </section>

        <aside className="flex flex-col gap-4">
          <Card className="flex flex-col items-center gap-3 p-5 text-center">
            <p className="text-sm font-semibold text-muted-foreground">Únete en {origin.replace(/^https?:\/\//, "")}/join</p>
            <p className="text-5xl font-black tracking-widest tabular text-primary">
              {session.pin.slice(0, 3)} {session.pin.slice(3)}
            </p>
            {origin && (
              <div className="rounded-2xl bg-white p-3">
                <QRCodeSVG value={joinUrl} size={160} level="M" title={`QR para unirse con el código ${session.pin}`} />
              </div>
            )}
            <Button variant="outline" size="sm" onClick={() => h.actions.patch({ locked: !session.locked })} disabled={ended}>
              {session.locked ? <Lock /> : <LockOpen />} {session.locked ? "Sala cerrada" : "Sala abierta"}
            </Button>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold">
              <Users className="size-4" /> Participantes <Badge>{h.participants.length}</Badge>
            </h2>
            {h.participants.length === 0 ? (
              <p className="text-sm text-muted-foreground">Esperando a que se unan…</p>
            ) : (
              <ul className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto">
                {h.participants.map((p) => (
                  <li key={p.id} className="group flex items-center gap-1 rounded-full bg-muted py-1 pl-3 pr-1 text-xs font-semibold">
                    {p.nickname}
                    <button aria-label={`Expulsar a ${p.nickname}`} className="rounded-full p-0.5 opacity-40 hover:bg-destructive hover:text-destructive-foreground group-hover:opacity-100" onClick={() => confirm(`¿Expulsar a ${p.nickname}?`) && h.actions.kick(p.id)}>
                      <X className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold">
              <Trophy className="size-4 text-sun" /> Clasificación
            </h2>
            <Leaderboard entries={h.leaderboard.slice(0, 8)} />
          </Card>
          <p className="text-center text-xs text-muted-foreground">Atajos: ← → navegar · R resultados · L clasificación</p>
        </aside>
      </main>
    </div>
  );
}
