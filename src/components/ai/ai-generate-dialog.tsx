"use client";
import { FileUp, Loader2, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LEVELS, LEVEL_LABEL } from "@/lib/ai/schema";
import { SLIDE_TYPE_META } from "@/lib/slides";
import { SLIDE_TYPES, type SlideType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AIGenerateDialog({
  presentationId,
  trigger,
  onDone,
}: {
  presentationId?: string;
  trigger: React.ReactNode;
  onDone?: (r: { warning?: string; count: number }) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [types, setTypes] = useState<SlideType[]>(["wordcloud", "quiz", "truefalse", "poll", "open"]);
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.delete("types");
    types.forEach((t) => fd.append("types", t));
    if (file) fd.set("pdf", file);
    if (presentationId) fd.set("presentation_id", presentationId);
    try {
      const res = await fetch("/api/ai/generate", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Error al generar");
      setOpen(false);
      onDone?.({ warning: json.warning, count: json.count });
      if (!presentationId) router.push(`/dashboard/p/${json.presentation_id}${json.warning ? `?aviso=${encodeURIComponent(json.warning)}` : ""}`);
      else router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="size-5 text-primary" /> Generar con IA
        </DialogTitle>
        <DialogDescription>Describe el tema o sube el PDF de tu clase. Podrás revisar y editar todo antes de presentar.</DialogDescription>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div
            className={cn(
              "flex items-center gap-3 rounded-2xl border-2 border-dashed p-4 transition-colors",
              file ? "border-primary bg-secondary/50" : "border-input",
            )}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f?.type === "application/pdf") setFile(f);
            }}
          >
            <FileUp className="size-6 shrink-0 text-primary" />
            <div className="flex-1 text-sm">
              {file ? (
                <span className="font-semibold">{file.name}</span>
              ) : (
                <>
                  <strong>Modo clase inteligente:</strong> arrastra un PDF o{" "}
                  <button type="button" className="font-semibold text-primary underline" onClick={() => fileRef.current?.click()}>
                    elígelo
                  </button>{" "}
                  (máx. 20 MB).
                </>
              )}
            </div>
            {file && (
              <Button type="button" variant="ghost" size="icon" aria-label="Quitar PDF" onClick={() => setFile(null)}>
                <X />
              </Button>
            )}
            <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="topic">Tema {file && <span className="font-normal text-muted-foreground">(opcional)</span>}</Label>
            <Input id="topic" name="topic" placeholder="Ej. Ciclo del agua" maxLength={200} required={!file} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <div className="flex flex-col gap-2">
              <Label htmlFor="level">Nivel académico</Label>
              <Select id="level" name="level" defaultValue="secundaria">
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABEL[l]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="count">Actividades</Label>
              <Input id="count" name="count" type="number" min={3} max={15} defaultValue={6} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="objective">Objetivo de aprendizaje</Label>
            <Textarea id="objective" name="objective" maxLength={500} placeholder="Ej. Que el estudiante explique las etapas del ciclo y su relación con el clima." className="min-h-20" />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Tipos de actividad</legend>
            <div className="flex flex-wrap gap-2">
              {SLIDE_TYPES.map((t) => {
                const on = types.includes(t);
                return (
                  <button
                    type="button"
                    key={t}
                    aria-pressed={on}
                    onClick={() => setTypes((ts) => (on ? (ts.length > 1 ? ts.filter((x) => x !== t) : ts) : [...ts, t]))}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                    )}
                  >
                    {SLIDE_TYPE_META[t].label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {busy ? "Generando… puede tardar un minuto" : presentationId ? "Agregar actividades" : "Generar actividad"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
