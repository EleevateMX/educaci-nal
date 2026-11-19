"use client";
import { motion } from "framer-motion";
import { Crown, Timer as TimerIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { podiumOrder, remainingSeconds } from "@/lib/scoring";
import type { LeaderboardEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

const PODIUM_STYLE: Record<number, { h: string; bg: string; label: string }> = {
  1: { h: "h-48", bg: "var(--nv-sun)", label: "1.º" },
  2: { h: "h-36", bg: "var(--nv-sky)", label: "2.º" },
  3: { h: "h-28", bg: "var(--nv-coral)", label: "3.º" },
};

export function Podium({ entries, big = false }: { entries: LeaderboardEntry[]; big?: boolean }) {
  const ordered = podiumOrder(entries);
  if (!ordered.length) return <p className="py-8 text-center text-muted-foreground">Aún no hay puntos.</p>;
  return (
    <div className={cn("flex items-end justify-center gap-3", big ? "gap-6" : "")} aria-label="Podio">
      {ordered.map((e, i) => {
        const st = PODIUM_STYLE[e.place];
        return (
          <motion.div
            key={e.participant_id}
            className="flex w-28 flex-col items-center sm:w-40"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 * (2 - i), type: "spring", stiffness: 120 }}
          >
            {e.place === 1 && <Crown className="mb-1 size-8 text-sun" aria-hidden />}
            <span className={cn("max-w-full truncate font-extrabold", big ? "text-3xl" : "text-lg")}>{e.nickname}</span>
            <span className="tabular text-sm font-semibold text-muted-foreground">{e.score.toLocaleString("es-MX")} pts</span>
            <motion.div
              className={cn("mt-2 grid w-full place-items-start justify-center rounded-t-2xl pt-3 text-3xl font-black text-on-bright", st.h)}
              style={{ background: st.bg }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: 0.25 * (2 - i), duration: 0.5 }}
            >
              {st.label}
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

export function Leaderboard({ entries, highlightId, big = false }: { entries: LeaderboardEntry[]; highlightId?: string; big?: boolean }) {
  return (
    <ol className="flex flex-col gap-2">
      {entries.map((e) => (
        <motion.li
          layout
          key={e.participant_id}
          className={cn(
            "flex items-center gap-3 rounded-2xl border bg-card px-4 py-2",
            big && "py-3 text-2xl",
            e.participant_id === highlightId && "border-primary ring-2 ring-primary/30",
          )}
        >
          <span className="w-8 text-center font-black tabular text-muted-foreground">{e.rank}</span>
          <span className="flex-1 truncate font-semibold">{e.nickname}</span>
          <span className="font-bold tabular text-primary">{e.score.toLocaleString("es-MX")}</span>
        </motion.li>
      ))}
    </ol>
  );
}

export function Countdown({
  startedAt,
  limit,
  clockOffsetMs = 0,
  big = false,
  onExpire,
}: {
  startedAt: string | null;
  limit?: number;
  clockOffsetMs?: number;
  big?: boolean;
  onExpire?: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const left = remainingSeconds(startedAt, limit, now, clockOffsetMs);
  const expired = left === 0;
  useEffect(() => {
    if (expired) onExpire?.();
  }, [expired, onExpire]);
  if (left === null || !limit) return null;
  const pct = left / limit;
  const r = big ? 36 : 18;
  const c = 2 * Math.PI * r;
  const size = (r + 6) * 2;
  return (
    <div className="relative inline-grid place-items-center" role="timer" aria-live="off" aria-label={`${left} segundos restantes`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={big ? 8 : 5} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={pct > 0.33 ? "var(--nv-teal)" : "var(--nv-coral)"}
          strokeWidth={big ? 8 : 5}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.25s linear" }}
        />
      </svg>
      <span className={cn("absolute font-black tabular", big ? "text-3xl" : "text-sm")}>
        {left === 0 ? <TimerIcon className="size-4" /> : left}
      </span>
    </div>
  );
}
