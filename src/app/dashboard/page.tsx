import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Layers, Radio } from "lucide-react";
import { getTeacher } from "@/lib/supabase/server";
import { Badge, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreateActions, PresentationMenu } from "./client";

export const metadata: Metadata = { title: "Mis presentaciones" };

interface Row {
  id: string;
  title: string;
  description: string | null;
  updated_at: string;
  slides: { count: number }[];
  sessions: { id: string; pin: string; status: string; created_at: string }[];
}

const fmt = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

export default async function Dashboard() {
  const { sb, user } = await getTeacher();
  const { data } = await sb
    .from("presentations")
    .select("id, title, description, updated_at, slides(count), sessions(id, pin, status, created_at)")
    .eq("owner_id", user!.id)
    .order("updated_at", { ascending: false });
  const rows = (data ?? []) as Row[];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Mis presentaciones</h1>
          <p className="text-muted-foreground">Crea una vez, preséntala las veces que quieras: cada sesión guarda sus propios resultados.</p>
        </div>
        <CreateActions />
      </div>

      {rows.length === 0 ? (
        <Card className="grid place-items-center gap-3 p-12 text-center">
          <Layers className="size-10 text-primary" />
          <h2 className="text-xl font-bold">Aún no tienes presentaciones</h2>
          <p className="max-w-md text-muted-foreground">Empieza desde cero o deja que la IA genere una actividad a partir de un tema o un PDF.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => {
            const sessions = [...p.sessions].sort((a, b) => b.created_at.localeCompare(a.created_at));
            const live = sessions.find((s) => s.status !== "ended");
            return (
              <Card key={p.id} className="flex flex-col p-5">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <Link href={`/dashboard/p/${p.id}`} className="text-lg font-bold leading-tight hover:text-primary">
                    {p.title}
                  </Link>
                  <PresentationMenu id={p.id} title={p.title} />
                </div>
                {p.description && <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge>{p.slides[0]?.count ?? 0} actividades</Badge>
                  <span>{sessions.length} sesiones</span>
                  <span>· {fmt.format(new Date(p.updated_at))}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" asChild>
                    <Link href={`/dashboard/p/${p.id}`}>Editar</Link>
                  </Button>
                  {live && (
                    <Button size="sm" variant="teal" asChild>
                      <Link href={`/host/${live.id}`}>
                        <Radio /> En vivo · {live.pin}
                      </Link>
                    </Button>
                  )}
                  {sessions[0] && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link href={`/dashboard/s/${sessions[0].id}`}>
                        <BarChart3 /> Resultados
                      </Link>
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
