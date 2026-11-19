"use client";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Check,
  CircleAlert,
  Copy,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AIGenerateDialog } from "@/components/ai/ai-generate-dialog";
import { AnswerInput } from "@/components/play/answer-input";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SLIDE_TYPE_META, defaultSlide, normalizeCorrect, optionId, settingsFor, validateSlide } from "@/lib/slides";
import { SLIDE_TYPES, type LiveSession, type Presentation, type Slide, type SlideType } from "@/lib/types";
import { cn, friendlyError } from "@/lib/utils";
import { SlideTypeIcon } from "./slide-icon";

const TIMES = [0, 10, 15, 20, 30, 45, 60, 90, 120];
const fmt = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

export function Editor({
  presentation,
  initialSlides,
  sessions,
  notice,
}: {
  presentation: Presentation;
  initialSlides: Slide[];
  sessions: LiveSession[];
  notice?: string;
}) {
  const sb = supabaseBrowser();
  const router = useRouter();
  const [title, setTitle] = useState(presentation.title);
  const [description, setDescription] = useState(presentation.description ?? "");
  const [slides, setSlides] = useState(initialSlides);
  const [selectedId, setSelectedId] = useState(initialSlides[0]?.id ?? null);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => setSlides(initialSlides), [initialSlides]);

  const selected = slides.find((s) => s.id === selectedId) ?? null;
  const invalidCount = slides.filter((s) => validateSlide(s).length > 0).length;

  const persist = useCallback(
    (slide: Slide) => {
      const t = timers.current.get(slide.id);
      if (t) clearTimeout(t);
      setSaving("saving");
      timers.current.set(
        slide.id,
        setTimeout(async () => {
          const { error } = await sb
            .from("slides")
            .update({ type: slide.type, title: slide.title, options: slide.options, correct: slide.correct, settings: slide.settings })
            .eq("id", slide.id);
          setSaving(error ? "error" : "saved");
          if (error) setError(friendlyError(error.message));
        }, 600),
      );
    },
    [sb],
  );

  const update = (id: string, patch: Partial<Slide>) => {
    setSlides((list) =>
      list.map((s) => {
        if (s.id !== id) return s;
        const next = { ...s, ...patch };
        persist(next);
        return next;
      }),
    );
  };

  const saveMeta = async () => {
    if (!title.trim()) return setTitle(presentation.title);
    setSaving("saving");
    const { error } = await sb.from("presentations").update({ title: title.trim(), description: description.trim() || null }).eq("id", presentation.id);
    setSaving(error ? "error" : "saved");
  };

  const addSlide = async (type: SlideType, afterIndex = slides.length - 1) => {
    setAddOpen(false);
    const draft = defaultSlide(type);
    const position = afterIndex + 1;
    const shifted = slides.map((s, i) => (i >= position ? { ...s, position: i + 1 } : s));
    const { data, error } = await sb
      .from("slides")
      .insert({ ...draft, presentation_id: presentation.id, position })
      .select("*")
      .single();
    if (error || !data) return setError(friendlyError(error?.message));
    const next = [...shifted.slice(0, position), data as Slide, ...shifted.slice(position)];
    setSlides(next);
    setSelectedId(data.id);
    await savePositions(next);
  };

  const savePositions = async (list: Slide[]) => {
    await Promise.all(list.map((s, i) => (s.position !== i ? sb.from("slides").update({ position: i }).eq("id", s.id) : null)));
    setSlides(list.map((s, i) => ({ ...s, position: i })));
  };

  const move = (idx: number, d: -1 | 1) => {
    const j = idx + d;
    if (j < 0 || j >= slides.length) return;
    const n = [...slides];
    [n[idx], n[j]] = [n[j], n[idx]];
    void savePositions(n.map((s) => ({ ...s, position: s.position })));
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar esta actividad?")) return;
    const { error } = await sb.from("slides").delete().eq("id", id);
    if (error) return setError(friendlyError(error.message));
    const idx = slides.findIndex((s) => s.id === id);
    const n = slides.filter((s) => s.id !== id);
    setSelectedId(n[Math.max(0, idx - 1)]?.id ?? null);
    await savePositions(n);
  };

  const duplicate = async (s: Slide) => {
    const idx = slides.indexOf(s);
    const { data, error } = await sb
      .from("slides")
      .insert({ presentation_id: presentation.id, position: idx + 1, type: s.type, title: s.title, options: s.options, correct: s.correct, settings: s.settings })
      .select("*")
      .single();
    if (error || !data) return setError(friendlyError(error?.message));
    const n = [...slides.slice(0, idx + 1), data as Slide, ...slides.slice(idx + 1)];
    setSelectedId(data.id);
    await savePositions(n);
  };

  const present = async () => {
    if (invalidCount > 0) return setError(`Corrige ${invalidCount} actividad(es) con errores antes de presentar.`);
    setStarting(true);
    const { data, error } = await sb.rpc("start_session", { p_presentation_id: presentation.id });
    if (error) {
      setStarting(false);
      return setError(friendlyError(error.message));
    }
    router.push(`/host/${(data as LiveSession).id}`);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard" aria-label="Volver">
              <ArrowLeft />
            </Link>
          </Button>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveMeta}
              maxLength={200}
              aria-label="Título de la presentación"
              className="w-full rounded-lg bg-transparent px-1 text-2xl font-extrabold outline-none focus:bg-muted"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={saveMeta}
              maxLength={2000}
              placeholder="Descripción u objetivo (opcional)"
              aria-label="Descripción"
              className="w-full rounded-lg bg-transparent px-1 text-sm text-muted-foreground outline-none focus:bg-muted"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SaveIndicator state={saving} />
          <AIGenerateDialog
            presentationId={presentation.id}
            onDone={(r) => r.warning && setError(r.warning)}
            trigger={
              <Button variant="secondary">
                <Sparkles /> Agregar con IA
              </Button>
            }
          />
          <Button size="lg" onClick={present} disabled={starting || slides.length === 0}>
            {starting ? <Loader2 className="animate-spin" /> : <Play />} Presentar
          </Button>
        </div>
      </div>

      {(error || notice) && (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-sun/15 px-4 py-2 text-sm font-semibold">
          <CircleAlert className="size-4 shrink-0" /> {error ?? notice}
          <button className="ml-auto text-xs underline" onClick={() => setError(null)}>
            Cerrar
          </button>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr_20rem]">
        {/* Lista de actividades */}
        <aside aria-label="Actividades" className="flex flex-col gap-2">
          <ol className="flex flex-col gap-2">
            {slides.map((s, i) => {
              const bad = validateSlide(s).length > 0;
              return (
                <li key={s.id}>
                  <div
                    className={cn(
                      "group flex items-center gap-2 rounded-xl border bg-card p-2 transition-colors",
                      s.id === selectedId ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/40",
                    )}
                  >
                    <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setSelectedId(s.id)} aria-current={s.id === selectedId}>
                      <span className="w-5 text-center text-xs font-bold text-muted-foreground">{i + 1}</span>
                      <SlideTypeIcon type={s.type} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{s.title || "Sin título"}</span>
                        <span className="text-xs text-muted-foreground">{SLIDE_TYPE_META[s.type].label}</span>
                      </span>
                      {bad && <CircleAlert className="size-4 text-destructive" aria-label="Tiene errores" />}
                    </button>
                    <span className="flex flex-col opacity-60 group-hover:opacity-100">
                      <button aria-label="Subir" className="rounded p-0.5 hover:bg-muted disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button aria-label="Bajar" className="rounded p-0.5 hover:bg-muted disabled:opacity-30" disabled={i === slides.length - 1} onClick={() => move(i, 1)}>
                        <ArrowDown className="size-3.5" />
                      </button>
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          <Button variant="outline" onClick={() => setAddOpen((o) => !o)} aria-expanded={addOpen}>
            <Plus /> Agregar actividad
          </Button>
          <AnimatePresence>
            {addOpen && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-2 gap-2 overflow-hidden">
                {SLIDE_TYPES.map((t) => (
                  <button key={t} onClick={() => addSlide(t, slides.findIndex((s) => s.id === selectedId))} className="flex flex-col items-center gap-1 rounded-xl border bg-card p-3 text-xs font-semibold hover:border-primary">
                    <SlideTypeIcon type={t} />
                    {SLIDE_TYPE_META[t].label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {sessions.length > 0 && (
            <Card className="mt-4 p-4">
              <h2 className="mb-2 text-sm font-bold">Sesiones anteriores</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {sessions.slice(0, 8).map((s) => (
                  <li key={s.id}>
                    <Link href={s.status === "ended" ? `/dashboard/s/${s.id}` : `/host/${s.id}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-muted">
                      <span>{fmt.format(new Date(s.created_at))}</span>
                      {s.status === "ended" ? <BarChart3 className="size-4 text-muted-foreground" /> : <Badge className="bg-teal text-on-bright">en vivo</Badge>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>

        {/* Formulario */}
        {selected ? (
          <SlideForm
            key={selected.id}
            slide={selected}
            onChange={(patch) => update(selected.id, patch)}
            onDelete={() => remove(selected.id)}
            onDuplicate={() => duplicate(selected)}
          />
        ) : (
          <Card className="grid place-items-center p-12 text-muted-foreground">Agrega una actividad para empezar.</Card>
        )}

        {/* Vista previa */}
        <aside aria-label="Vista previa del estudiante" className="hidden lg:block">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Vista del estudiante</p>
          <div className="pointer-events-none rounded-[2rem] border-8 border-ink bg-background p-4 shadow-xl dark:border-muted">
            {selected && selected.type !== "qa" ? (
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-extrabold">{selected.title}</h3>
                <AnswerInput
                  slide={{ ...selected, correct: null }}
                  disabled={false}
                  onSubmit={async () => true}
                />
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">{selected ? "Los estudiantes escriben y votan preguntas anónimas." : "—"}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SaveIndicator({ state }: { state: "idle" | "saving" | "saved" | "error" }) {
  if (state === "idle") return null;
  return (
    <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground" aria-live="polite">
      {state === "saving" && <Loader2 className="size-3 animate-spin" />}
      {state === "saved" && <Check className="size-3 text-success" />}
      {state === "saving" ? "Guardando…" : state === "saved" ? "Guardado" : "Error al guardar"}
    </span>
  );
}

function SlideForm({ slide, onChange, onDelete, onDuplicate }: { slide: Slide; onChange: (p: Partial<Slide>) => void; onDelete: () => void; onDuplicate: () => void }) {
  const errors = validateSlide(slide);
  const set = (k: keyof Slide["settings"], v: unknown) => onChange({ settings: { ...slide.settings, [k]: v } });
  const hasOptions = slide.type === "poll" || slide.type === "quiz" || slide.type === "ranking";
  const correctIds = Array.isArray(slide.correct) ? slide.correct : [];

  const changeType = (type: SlideType) => {
    const d = defaultSlide(type);
    const keepOptions = hasOptions && (type === "poll" || type === "quiz" || type === "ranking");
    const options = keepOptions ? slide.options : d.options;
    onChange({
      type,
      options,
      correct: type === "quiz" ? (keepOptions ? [options[0].id] : d.correct) : normalizeCorrect(type, d.correct),
      settings: settingsFor(type, { ...d.settings, notes: slide.settings.notes }),
    });
  };

  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <SlideTypeIcon type={slide.type} className="size-10" />
        <div className="flex-1">
          <Label htmlFor="type" className="sr-only">
            Tipo
          </Label>
          <Select id="type" value={slide.type} onChange={(e) => changeType(e.target.value as SlideType)} className="max-w-64">
            {SLIDE_TYPES.map((t) => (
              <option key={t} value={t}>
                {SLIDE_TYPE_META[t].label}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-muted-foreground">{SLIDE_TYPE_META[slide.type].description}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onDuplicate} aria-label="Duplicar actividad">
          <Copy />
        </Button>
        <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Eliminar actividad" className="text-destructive">
          <Trash2 />
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">{slide.type === "truefalse" ? "Afirmación" : "Pregunta"}</Label>
        <Textarea id="title" value={slide.title} maxLength={500} onChange={(e) => onChange({ title: e.target.value })} className="min-h-20 text-lg font-semibold" />
      </div>

      {hasOptions && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{slide.type === "quiz" ? "Opciones (marca la correcta)" : "Opciones"}</legend>
          {slide.options.map((o, i) => (
            <div key={o.id} className="flex items-center gap-2">
              {slide.type === "quiz" ? (
                <button
                  type="button"
                  aria-label={`Marcar "${o.label}" como correcta`}
                  aria-pressed={correctIds.includes(o.id)}
                  onClick={() => onChange({ correct: [o.id] })}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full border-2 transition-colors",
                    correctIds.includes(o.id) ? "border-success bg-success text-background" : "border-input text-transparent hover:border-success",
                  )}
                >
                  <Check className="size-4" />
                </button>
              ) : (
                <span className="size-3 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 8) + 1})` }} />
              )}
              <Input
                value={o.label}
                maxLength={200}
                aria-label={`Opción ${i + 1}`}
                onChange={(e) => onChange({ options: slide.options.map((x) => (x.id === o.id ? { ...x, label: e.target.value } : x)) })}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Quitar opción ${i + 1}`}
                disabled={slide.options.length <= 2}
                onClick={() =>
                  onChange({
                    options: slide.options.filter((x) => x.id !== o.id),
                    correct: slide.type === "quiz" ? correctIds.filter((c) => c !== o.id) : slide.correct,
                  })
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          {slide.options.length < 8 && (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => onChange({ options: [...slide.options, { id: optionId(), label: `Opción ${slide.options.length + 1}` }] })}
            >
              <Plus /> Agregar opción
            </Button>
          )}
        </fieldset>
      )}

      {slide.type === "truefalse" && (
        <div className="flex flex-col gap-2">
          <Label>Respuesta correcta</Label>
          <div className="grid max-w-sm grid-cols-2 gap-2">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                aria-pressed={slide.correct === v}
                onClick={() => onChange({ correct: v })}
                className={cn(
                  "rounded-xl border-2 py-3 font-bold transition-colors",
                  slide.correct === v ? (v ? "border-teal bg-teal text-on-bright" : "border-coral bg-coral text-on-bright") : "border-input",
                )}
              >
                {v ? "Verdadero" : "Falso"}
              </button>
            ))}
          </div>
        </div>
      )}

      {slide.type === "scale" && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Mínimo">
            <Input type="number" value={slide.settings.scale_min ?? 1} onChange={(e) => set("scale_min", Number(e.target.value))} />
          </Field>
          <Field label="Máximo">
            <Input type="number" value={slide.settings.scale_max ?? 5} onChange={(e) => set("scale_max", Number(e.target.value))} />
          </Field>
          <Field label="Etiqueta mínima">
            <Input value={slide.settings.min_label ?? ""} maxLength={40} onChange={(e) => set("min_label", e.target.value)} />
          </Field>
          <Field label="Etiqueta máxima">
            <Input value={slide.settings.max_label ?? ""} maxLength={40} onChange={(e) => set("max_label", e.target.value)} />
          </Field>
        </div>
      )}

      <div className="grid gap-4 rounded-2xl bg-muted/60 p-4 sm:grid-cols-2">
        {slide.type !== "qa" && (
          <Field label="Tiempo límite">
            <Select value={slide.settings.time_limit ?? 0} onChange={(e) => set("time_limit", Number(e.target.value) || undefined)}>
              {TIMES.map((t) => (
                <option key={t} value={t}>
                  {t === 0 ? "Sin límite" : `${t} segundos`}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {SLIDE_TYPE_META[slide.type].scored && (
          <Field label="Puntos máximos">
            <Select value={slide.settings.points ?? 1000} onChange={(e) => set("points", Number(e.target.value))}>
              {[0, 250, 500, 1000, 2000].map((p) => (
                <option key={p} value={p}>
                  {p === 0 ? "Sin puntos" : `${p} pts`}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {slide.type === "wordcloud" && (
          <Field label="Palabras por persona">
            <Select value={slide.settings.max_words ?? 3} onChange={(e) => set("max_words", Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Select>
          </Field>
        )}
        {slide.type === "qa" && (
          <Field label="Preguntas por persona">
            <Select value={slide.settings.max_per_user ?? 3} onChange={(e) => set("max_per_user", Number(e.target.value))}>
              {[1, 2, 3, 5, 10].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Select>
          </Field>
        )}
        {slide.type === "poll" && <Toggle label="Permitir varias opciones" checked={!!slide.settings.multiple} onChange={(v) => set("multiple", v)} />}
        <Toggle label="Respuestas anónimas en resultados" checked={!!slide.settings.anonymous} onChange={(v) => set("anonymous", v)} />
      </div>

      <Field label="Notas del docente (no las ven los estudiantes)">
        <Textarea value={slide.settings.notes ?? ""} maxLength={1000} onChange={(e) => set("notes", e.target.value)} className="min-h-16" />
      </Field>

      {errors.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive" role="alert">
          {errors.map((e) => (
            <li key={e}>• {e}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm font-semibold">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

