import { BarChart3, Cloud, ListOrdered, MessageCircleQuestion, MessageSquareText, SlidersHorizontal, ToggleLeft, Trophy, type LucideIcon } from "lucide-react";
import type { SlideType } from "@/lib/types";

export const SLIDE_ICON: Record<SlideType, LucideIcon> = {
  poll: BarChart3,
  wordcloud: Cloud,
  quiz: Trophy,
  open: MessageSquareText,
  truefalse: ToggleLeft,
  scale: SlidersHorizontal,
  ranking: ListOrdered,
  qa: MessageCircleQuestion,
};

export const SLIDE_COLOR: Record<SlideType, string> = {
  poll: "var(--chart-1)",
  quiz: "var(--chart-4)",
  wordcloud: "var(--chart-2)",
  open: "var(--chart-5)",
  truefalse: "var(--chart-3)",
  scale: "var(--chart-6)",
  ranking: "var(--chart-7)",
  qa: "var(--chart-8)",
};

export function SlideTypeIcon({ type, className = "size-8" }: { type: SlideType; className?: string }) {
  const Icon = SLIDE_ICON[type];
  return (
    <span className={`grid shrink-0 place-items-center rounded-lg text-chart-ink ${className}`} style={{ background: SLIDE_COLOR[type] }}>
      <Icon className="size-[55%]" aria-hidden />
    </span>
  );
}
