import Link from "next/link";
import {
  BarChart3,
  Cloud,
  FileText,
  HelpCircle,
  ListOrdered,
  MessageCircleQuestion,
  MessageSquareText,
  QrCode,
  SlidersHorizontal,
  Sparkles,
  ToggleLeft,
  Trophy,
} from "lucide-react";
import { NuvemeterLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QuickJoin } from "./quick-join";

const TYPES = [
  { icon: BarChart3, title: "Encuestas", text: "Opción múltiple con gráficas que se mueven en vivo." },
  { icon: Cloud, title: "Nubes de palabras", text: "Las ideas repetidas crecen frente a todo el grupo." },
  { icon: Trophy, title: "Cuestionarios", text: "Puntos por acierto y rapidez, podio y clasificación." },
  { icon: MessageSquareText, title: "Preguntas abiertas", text: "Un muro de respuestas para leer en voz alta." },
  { icon: ToggleLeft, title: "Verdadero o falso", text: "Comprobación rápida con temporizador." },
  { icon: SlidersHorizontal, title: "Escalas de opinión", text: "Mide confianza, acuerdo o comprensión." },
  { icon: ListOrdered, title: "Rankings", text: "Prioriza en grupo con conteo de Borda." },
  { icon: MessageCircleQuestion, title: "Preguntas anónimas", text: "Dudas sin pena, votadas por la clase." },
];

export default function Home() {
  return (
    <main className="nv-sky-bg min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <NuvemeterLogo showEndorsement />
        <nav className="flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" asChild>
            <Link href="/login">Soy docente</Link>
          </Button>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 lg:grid-cols-[1.2fr_1fr] lg:pt-16">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary shadow-sm">
            <Sparkles className="size-3.5" /> Clase inteligente con IA
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Cada voz del aula, <span className="nv-gradient-text">medida en vivo.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Crea encuestas, cuestionarios y nubes de palabras en minutos —o sube un PDF y deja que la IA arme la actividad—. Tus estudiantes
            participan desde el celular con un PIN o QR, sin registrarse.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/login">Crear mi primera sesión</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/join">Tengo un código</Link>
            </Button>
          </div>
        </div>
        <Card className="p-6 shadow-2xl shadow-primary/15">
          <h2 className="mb-1 text-lg font-extrabold">¿Te invitaron a una clase?</h2>
          <p className="mb-4 text-sm text-muted-foreground">Escribe el código de 6 dígitos de la pantalla.</p>
          <QuickJoin />
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <QrCode className="size-4" /> También puedes escanear el QR que muestra tu docente.
          </p>
        </Card>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16" aria-labelledby="tipos">
        <h2 id="tipos" className="mb-6 text-2xl font-extrabold">
          Ocho formas de hacer participar
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TYPES.map(({ icon: Icon, title, text }, i) => (
            <Card key={title} className="p-5">
              <span className="mb-3 grid size-10 place-items-center rounded-xl text-chart-ink" style={{ background: `var(--chart-${(i % 8) + 1})` }}>
                <Icon className="size-5" />
              </span>
              <h3 className="font-bold">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <Card className="grid gap-6 overflow-hidden bg-ink p-8 text-white md:grid-cols-[auto_1fr] md:items-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-violet">
            <FileText className="size-8" />
          </span>
          <div>
            <h2 className="text-2xl font-extrabold">Modo clase inteligente</h2>
            <p className="mt-1 text-white/75">
              Sube el PDF de tu clase, elige nivel y objetivo de aprendizaje, y Nuvemeter genera una secuencia de activación, comprobación y
              cierre basada sólo en tu material. Revisa, edita y presenta.
            </p>
          </div>
        </Card>
      </section>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        <HelpCircle className="mr-1 inline size-4" />
        Nuvemeter es un producto de la familia <strong>Nuvora</strong>.
      </footer>
    </main>
  );
}
