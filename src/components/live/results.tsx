"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ThumbsUp } from "lucide-react";
import type { SlideResult } from "@/lib/aggregate";
import type { QAQuestion } from "@/lib/types";
import { cn } from "@/lib/utils";

export const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)", "var(--chart-7)", "var(--chart-8)"];

const spring = { type: "spring", stiffness: 140, damping: 22 } as const;

interface Props {
  result: SlideResult;
  questions?: QAQuestion[];
  revealCorrect?: boolean;
  /** Tamaño proyección. */
  big?: boolean;
  /** Ocultar porcentajes/valores (resultados ocultos). */
  hidden?: boolean;
  onQuestionAction?: (q: QAQuestion, action: "answered" | "hide") => void;
}

export function ResultsView({ result, questions = [], revealCorrect = false, big = false, hidden = false, onQuestionAction }: Props) {
  if (hidden) {
    return (
      <div className="grid place-items-center gap-2 py-12 text-center text-muted-foreground">
        <p className={cn("font-bold tabular", big ? "text-7xl" : "text-4xl")}>{result.total}</p>
        <p className={big ? "text-2xl" : ""}>respuestas · resultados ocultos</p>
      </div>
    );
  }
  switch (result.kind) {
    case "options":
      return <OptionBars options={result.options} total={result.total} revealCorrect={revealCorrect} big={big} />;
    case "scale":
      return <ScaleChart result={result} big={big} />;
    case "words":
      return <WordCloud words={result.words} big={big} />;
    case "texts":
      return <TextWall texts={result.texts} big={big} />;
    case "ranking":
      return <RankingList items={result.items} big={big} />;
    case "qa":
      return <QAList questions={questions} big={big} onAction={onQuestionAction} />;
  }
}

function OptionBars({
  options,
  total,
  revealCorrect,
  big,
}: {
  options: { id: string; label: string; count: number; pct: number; correct?: boolean }[];
  total: number;
  revealCorrect: boolean;
  big: boolean;
}) {
  const max = Math.max(1, ...options.map((o) => o.count));
  return (
    <figure aria-label={`Resultados: ${total} respuestas`} className="w-full">
      <ul className={cn("flex flex-col", big ? "gap-5" : "gap-3")}>
        {options.map((o, i) => {
          const dim = revealCorrect && o.correct === false;
          return (
            <li key={o.id} className={cn("transition-opacity", dim && "opacity-40")}>
              <div className={cn("mb-1 flex items-baseline justify-between gap-3 font-semibold", big ? "text-2xl" : "text-sm")}>
                <span className="flex items-center gap-2">
                  {revealCorrect && o.correct && (
                    <span className="grid size-6 place-items-center rounded-full bg-success text-background" aria-label="Respuesta correcta">
                      <Check className="size-4" />
                    </span>
                  )}
                  {o.label}
                </span>
                <span className="tabular text-muted-foreground">
                  {o.count} · {o.pct}%
                </span>
              </div>
              <div className={cn("overflow-hidden rounded-full bg-muted", big ? "h-10" : "h-4")}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(o.count / max) * 100}%` }}
                  transition={spring}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <figcaption className="sr-only">
        {options.map((o) => `${o.label}: ${o.count} (${o.pct}%)`).join("; ")}
      </figcaption>
    </figure>
  );
}

function ScaleChart({ result, big }: { result: Extract<SlideResult, { kind: "scale" }>; big: boolean }) {
  const max = Math.max(1, ...result.buckets.map((b) => b.count));
  return (
    <figure className="w-full">
      <div className={cn("mb-4 text-center", big ? "text-3xl" : "text-lg")}>
        Promedio: <strong className="tabular text-primary">{result.average ?? "—"}</strong>
        <span className="text-muted-foreground"> / {result.max}</span>
      </div>
      <div className={cn("flex items-end justify-center gap-2", big ? "h-80" : "h-40")}>
        {result.buckets.map((b, i) => (
          <div key={b.value} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className={cn("tabular font-semibold text-muted-foreground", big ? "text-xl" : "text-xs")}>{b.count}</span>
            <motion.div
              className="w-full max-w-24 rounded-t-xl"
              style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
              initial={{ height: 0 }}
              animate={{ height: `${(b.count / max) * 100}%` }}
              transition={spring}
            />
            <span className={cn("font-bold", big ? "text-2xl" : "text-sm")}>{b.value}</span>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">{result.buckets.map((b) => `${b.value}: ${b.count}`).join("; ")}</figcaption>
    </figure>
  );
}

export function WordCloud({ words, big }: { words: { text: string; count: number }[]; big: boolean }) {
  if (!words.length) return <Empty big={big} text="Las palabras aparecerán aquí" />;
  const top = words.slice(0, 60);
  const max = top[0].count;
  const minSize = big ? 1.4 : 0.9;
  const maxSize = big ? 6 : 3;
  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center", big ? "min-h-80" : "min-h-40")} role="list">
      <AnimatePresence>
        {top.map((w, i) => {
          const size = minSize + (maxSize - minSize) * Math.sqrt(w.count / max);
          return (
            <motion.span
              role="listitem"
              layout
              key={w.text}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={spring}
              className="font-extrabold leading-tight"
              style={{ fontSize: `${size}rem`, color: CHART_COLORS[i % CHART_COLORS.length] }}
              title={`${w.count} ${w.count === 1 ? "vez" : "veces"}`}
            >
              {w.text}
            </motion.span>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function TextWall({ texts, big }: { texts: { id: string; text: string }[]; big: boolean }) {
  if (!texts.length) return <Empty big={big} text="Las respuestas aparecerán aquí" />;
  return (
    <div className={cn("grid gap-3", big ? "grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2")}>
      <AnimatePresence initial={false}>
        {texts.slice(0, big ? 24 : 100).map((t, i) => (
          <motion.blockquote
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("rounded-2xl border-l-4 bg-card p-4 shadow-sm", big ? "text-xl" : "text-sm")}
            style={{ borderColor: CHART_COLORS[i % CHART_COLORS.length] }}
          >
            {t.text}
          </motion.blockquote>
        ))}
      </AnimatePresence>
    </div>
  );
}

function RankingList({ items, big }: { items: Extract<SlideResult, { kind: "ranking" }>["items"]; big: boolean }) {
  return (
    <ol className={cn("flex flex-col", big ? "gap-4" : "gap-2")}>
      <AnimatePresence initial={false}>
        {items.map((it, i) => (
          <motion.li layout key={it.id} transition={spring} className="flex items-center gap-3">
            <span
              className={cn("grid shrink-0 place-items-center rounded-full font-extrabold text-chart-ink", big ? "size-14 text-2xl" : "size-8 text-sm")}
              style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
            >
              {i + 1}
            </span>
            <div className="flex-1">
              <div className={cn("flex justify-between font-semibold", big ? "text-2xl" : "text-sm")}>
                <span>{it.label}</span>
                <span className="tabular text-muted-foreground">{it.avgPosition ? `pos. media ${it.avgPosition}` : "—"}</span>
              </div>
              <div className={cn("mt-1 overflow-hidden rounded-full bg-muted", big ? "h-4" : "h-2")}>
                <motion.div className="h-full rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} animate={{ width: `${it.pct}%` }} transition={spring} />
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}

export function QAList({
  questions,
  big,
  onAction,
  onUpvote,
  votedIds,
}: {
  questions: QAQuestion[];
  big: boolean;
  onAction?: (q: QAQuestion, action: "answered" | "hide") => void;
  onUpvote?: (q: QAQuestion) => void;
  votedIds?: Set<string>;
}) {
  const visible = questions.filter((q) => !q.hidden).sort((a, b) => Number(a.answered) - Number(b.answered) || b.upvotes - a.upvotes);
  if (!visible.length) return <Empty big={big} text="Aún no hay preguntas. ¡Son anónimas!" />;
  return (
    <ul className="flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {visible.map((q) => (
          <motion.li
            layout
            key={q.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: q.answered ? 0.5 : 1, x: 0 }}
            className={cn("flex items-start gap-3 rounded-2xl border bg-card p-4", big && "text-2xl")}
          >
            <span className={cn("flex min-w-12 flex-col items-center rounded-xl bg-secondary px-2 py-1 font-bold text-secondary-foreground", big && "min-w-20")}>
              {onUpvote ? (
                <button
                  type="button"
                  onClick={() => onUpvote(q)}
                  disabled={votedIds?.has(q.id)}
                  aria-label="Votar esta pregunta"
                  className="flex flex-col items-center disabled:opacity-60"
                >
                  <ThumbsUp className="size-4" />
                  <span className="tabular">{q.upvotes}</span>
                </button>
              ) : (
                <>
                  <ThumbsUp className={big ? "size-6" : "size-4"} />
                  <span className="tabular">{q.upvotes}</span>
                </>
              )}
            </span>
            <p className="flex-1 pt-1">
              {q.text}
              {q.answered && <span className="ml-2 text-xs font-semibold text-success">· respondida</span>}
            </p>
            {onAction && (
              <span className="flex gap-1">
                <button className="rounded-full px-2 py-1 text-xs font-semibold hover:bg-muted" onClick={() => onAction(q, "answered")}>
                  {q.answered ? "Reabrir" : "Respondida"}
                </button>
                <button className="rounded-full px-2 py-1 text-xs font-semibold text-destructive hover:bg-muted" onClick={() => onAction(q, "hide")}>
                  Ocultar
                </button>
              </span>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function Empty({ big, text }: { big: boolean; text: string }) {
  return <p className={cn("py-12 text-center text-muted-foreground", big && "text-2xl")}>{text}</p>;
}
