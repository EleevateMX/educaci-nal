import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getTeacher } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administración" };

/** Vista de sólo lectura para el rol admin (RLS concede lectura global). */
export default async function AdminPage() {
  const { sb, user } = await getTeacher();
  const { data: me } = await sb.from("profiles").select("role").eq("id", user!.id).single();
  if (me?.role !== "admin") redirect("/dashboard");
  const [{ data: profiles }, { data: presentations }, { count: sessions }] = await Promise.all([
    sb.from("profiles").select("id, display_name, role, created_at").order("created_at", { ascending: false }),
    sb.from("presentations").select("id, title, owner_id, updated_at").order("updated_at", { ascending: false }).limit(50),
    sb.from("sessions").select("id", { count: "exact", head: true }),
  ]);
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Administración</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-3xl font-extrabold">{profiles?.length ?? 0}</p><p className="text-sm text-muted-foreground">Docentes</p></Card>
        <Card className="p-5"><p className="text-3xl font-extrabold">{presentations?.length ?? 0}</p><p className="text-sm text-muted-foreground">Presentaciones recientes</p></Card>
        <Card className="p-5"><p className="text-3xl font-extrabold">{sessions ?? 0}</p><p className="text-sm text-muted-foreground">Sesiones totales</p></Card>
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Docente</th><th className="p-3">Rol</th><th className="p-3">Alta</th></tr></thead>
          <tbody>
            {(profiles ?? []).map((p) => (
              <tr key={p.id} className="border-t"><td className="p-3 font-semibold">{p.display_name}</td><td className="p-3">{p.role}</td><td className="p-3">{new Date(p.created_at).toLocaleDateString("es-MX")}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Presentación</th><th className="p-3">Docente</th><th className="p-3">Actualizada</th></tr></thead>
          <tbody>
            {(presentations ?? []).map((p) => (
              <tr key={p.id} className="border-t"><td className="p-3 font-semibold">{p.title}</td><td className="p-3">{names.get(p.owner_id) ?? "—"}</td><td className="p-3">{new Date(p.updated_at).toLocaleDateString("es-MX")}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
