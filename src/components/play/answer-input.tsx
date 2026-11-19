"use client";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Check, Circle, Diamond, Send, Square, Triangle, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import type { ParticipantState, ResponseValue } from "@/lib/types";
import { cn } from "@/lib/utils";

type SlideView = NonNullable<ParticipantState["slide"]>;

// Formas + color: la opción se distingue sin depender sólo del color (accesibilidad).
const TILE = [
  { bg: "bg-violet text-white", Icon: Triangle },
  { bg: "bg-teal text-on-bright", Icon: Diamond },
  { bg: "bg-coral text-on-bright", Icon: Circle },
  { bg: "bg-sky text-on-bright", Icon: Square },
  { bg: "bg-sun text-on-bright", Icon: Triangle },
  { bg: "bg-lime text-on-bright", Icon: Diamond },
];

export function AnswerInput({ slide, disabled, onSubmit }: { slide: SlideView; disabled: boolean; onSubmit: (v: ResponseValue) => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const send = async (v: ResponseValue) => {
    if (busy || disabled) return;
    setBusy(true);
    try {
      await onSubmit(v);
    } finally {
      setBusy(false);
    }
  };
  const off = busy || disabled;

  switch (slide.type) {
    case "quiz":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {slide.options.map((o, i) => {
            const { bg, Icon } = TILE[i % TILE.length];
            return (
              <motion.button
                whileTap={{ scale: 0.96 }}
                key={o.id}
                disabled={off}
                onClick={() => send({ choice: o.id })}
                className={cn("flex min-h-20 items-center gap-3 rounded-2xl p-4 text-left text-lg font-bold shadow-md disabled:opacity-60", bg)}
              >
                <Icon className="size-6 shrink-0 fill-current" aria-hidden />
                {o.label}
              </motion.button>
            );
          })}
        </div>
      );
    case "poll":
      return <PollInput slide={slide} disabled={off} onSend={send} />;
    case "truefalse":
      return (
        <div className="grid grid-cols-2 gap-3">
          <motion.button whileTap={{ scale: 0.96 }} disabled={off} onClick={() => send({ value: true })} className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl bg-teal text-xl font-bold text-on-bright shadow-md disabled:opacity-60">
            <Check className="size-10" aria-hidden /> Verdadero
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} disabled={off} onClick={() => send({ value: false })} className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl bg-coral text-xl font-bold text-on-bright shadow-md disabled:opacity-60">
            <X className="size-10" aria-hidden /> Falso
          </motion.button>
        </div>
      );
    case "scale":
      return <ScaleInput slide={slide} disabled={off} onSend={send} />;
    case "wordcloud":
      return <WordsInput max={slide.settings.max_words ?? 3} disabled={off} onSend={send} />;
    case "open":
      return <OpenInput disabled={off} onSend={send} />;
    case "ranking":
      return <RankingInput slide={slide} disabled={off} onSend={send} />;
    case "qa":
      return null;
  }
}

function PollInput({ slide, disabled, onSend }: { slide: SlideView; disabled: boolean; onSend: (v: ResponseValue) => void }) {
  const multiple = !!slide.settings.multiple;
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div className="flex flex-col gap-3">
      {slide.options.map((o, i) => {
        const active = picked.includes(o.id);
        return (
          <motion.button
            whileTap={{ scale: 0.98 }}
            key={o.id}
            disabled={disabled}
            role={multiple ? "checkbox" : undefined}
            aria-checked={multiple ? active : undefined}
            onClick={() => (multiple ? setPicked((p) => (active ? p.filter((x) => x !== o.id) : [...p, o.id])) : onSend({ choices: [o.id] }))}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-2xl border-2 bg-card px-4 text-left text-lg font-semibold transition-colors disabled:opacity-60",
              active ? "border-primary bg-secondary" : "border-border hover:border-primary/50",
            )}
          >
            <span className="size-4 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 8) + 1})` }} aria-hidden />
            {o.label}
          </motion.button>
        );
      })}
      {multiple && (
        <Button size="lg" disabled={disabled || picked.length === 0} onClick={() => onSend({ choices: picked })}>
          <Send /> Enviar
        </Button>
      )}
    </div>
  );
}

function ScaleInput({ slide, disabled, onSend }: { slide: SlideView; disabled: boolean; onSend: (v: ResponseValue) => void }) {
  const min = slide.settings.scale_min ?? 1;
  const max = slide.settings.scale_max ?? 5;
  const [value, setValue] = useState<number | null>(null);
  const values = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Escala">
        {values.map((v) => (
          <button
            key={v}
            role="radio"
            aria-checked={value === v}
            disabled={disabled}
            onClick={() => setValue(v)}
            className={cn(
              "size-14 rounded-2xl border-2 text-xl font-black transition-colors",
              value === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50",
            )}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-sm font-semibold text-muted-foreground">
        <span>{slide.settings.min_label}</span>
        <span>{slide.settings.max_label}</span>
      </div>
      <Button size="lg" disabled={disabled || value === null} onClick={() => value !== null && onSend({ value })}>
        <Send /> Enviar
      </Button>
    </div>
  );
}

function WordsInput({ max, disabled, onSend }: { max: number; disabled: boolean; onSend: (v: ResponseValue) => void }) {
  const [words, setWords] = useState<string[]>(Array(max).fill(""));
  const filled = words.map((w) => w.trim()).filter(Boolean);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (filled.length) onSend({ words: filled });
      }}
    >
      {words.map((w, i) => (
        <Input
          key={i}
          value={w}
          maxLength={25}
          disabled={disabled}
          placeholder={i === 0 ? "Escribe una palabra" : "Otra palabra (opcional)"}
          aria-label={`Palabra ${i + 1}`}
          onChange={(e) => setWords((ws) => ws.map((x, j) => (j === i ? e.target.value : x)))}
          className="h-14 text-lg"
        />
      ))}
      <Button size="lg" type="submit" disabled={disabled || !filled.length}>
        <Send /> Enviar
      </Button>
    </form>
  );
}

function OpenInput({ disabled, onSend }: { disabled: boolean; onSend: (v: ResponseValue) => void }) {
  const [text, setText] = useState("");
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSend({ text: text.trim() });
      }}
    >
      <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={disabled} placeholder="Escribe tu respuesta…" className="min-h-36 text-lg" aria-label="Tu respuesta" />
      <div className="text-right text-xs text-muted-foreground tabular">{text.length}/500</div>
      <Button size="lg" type="submit" disabled={disabled || !text.trim()}>
        <Send /> Enviar
      </Button>
    </form>
  );
}

function RankingInput({ slide, disabled, onSend }: { slide: SlideView; disabled: boolean; onSend: (v: ResponseValue) => void }) {
  const [order, setOrder] = useState(slide.options.map((o) => o.id));
  const label = (id: string) => slide.options.find((o) => o.id === id)?.label ?? id;
  const move = (i: number, d: -1 | 1) =>
    setOrder((o) => {
      const j = i + d;
      if (j < 0 || j >= o.length) return o;
      const n = [...o];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2">
        {order.map((id, i) => (
          <motion.li layout key={id} className="flex items-center gap-2 rounded-2xl border-2 bg-card p-2 pl-4">
            <span className="w-6 font-black text-primary">{i + 1}</span>
            <span className="flex-1 font-semibold">{label(id)}</span>
            <Button variant="ghost" size="icon" aria-label={`Subir ${label(id)}`} disabled={disabled || i === 0} onClick={() => move(i, -1)}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Bajar ${label(id)}`} disabled={disabled || i === order.length - 1} onClick={() => move(i, 1)}>
              <ArrowDown />
            </Button>
          </motion.li>
        ))}
      </ol>
      <Button size="lg" disabled={disabled} onClick={() => onSend({ order })}>
        <Send /> Enviar orden
      </Button>
    </div>
  );
}
