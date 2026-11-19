"use client";
import { Copy, Loader2, MoreVertical, Plus, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AIGenerateDialog } from "@/components/ai/ai-generate-dialog";
import { Button } from "@/components/ui/button";
import { supabaseBrowser } from "@/lib/supabase/client";
import { defaultSlide } from "@/lib/slides";
import { friendlyError } from "@/lib/utils";

export function CreateActions() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    const sb = supabaseBrowser();
    const { data, error } = await sb.from("presentations").insert({ title: "Nueva presentación" }).select("id").single();
    if (error || !data) {
      alert(friendlyError(error?.message));
      setBusy(false);
      return;
    }
    await sb.from("slides").insert({ ...defaultSlide("poll"), presentation_id: data.id, position: 0 });
    router.push(`/dashboard/p/${data.id}`);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <AIGenerateDialog
        trigger={
          <Button variant="secondary" size="lg">
            <Sparkles /> Generar con IA
          </Button>
        }
      />
      <Button size="lg" onClick={create} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Plus />} Nueva presentación
      </Button>
    </div>
  );
}

export function PresentationMenu({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const sb = supabaseBrowser();
  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" size="icon" aria-label={`Opciones de ${title}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <MoreVertical />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border bg-card p-1 shadow-xl">
          <button
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"
            onClick={async () => {
              const { data, error } = await sb.rpc("duplicate_presentation", { p_presentation_id: id });
              if (error) return alert(friendlyError(error.message));
              router.push(`/dashboard/p/${data}`);
            }}
          >
            <Copy className="size-4" /> Duplicar
          </button>
          <button
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-muted"
            onClick={async () => {
              if (!confirm(`¿Eliminar "${title}" y todos sus resultados? No se puede deshacer.`)) return;
              const { error } = await sb.from("presentations").delete().eq("id", id);
              if (error) return alert(friendlyError(error.message));
              router.refresh();
            }}
          >
            <Trash2 className="size-4" /> Eliminar
          </button>
        </div>
      )}
    </div>
  );
}
