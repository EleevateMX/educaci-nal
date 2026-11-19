import { cn } from "@/lib/utils";

/**
 * Isotipo Nuvemeter: una nube (Nuvora) que contiene tres barras ascendentes
 * (medición en vivo). Construido en retícula de 48×48.
 */
export function NuvemeterMark({ className, title = "Nuvemeter", mono = false }: { className?: string; title?: string; mono?: boolean }) {
  const id = "nvg";
  return (
    <svg viewBox="0 0 48 48" className={cn("size-8", className)} role="img" aria-label={title}>
      <defs>
        <linearGradient id={id} x1="6" y1="8" x2="44" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6A3DF0" />
          <stop offset="0.55" stopColor="#3E9BFF" />
          <stop offset="1" stopColor="#12B5A5" />
        </linearGradient>
      </defs>
      <path
        d="M14 39h21.5a9.5 9.5 0 0 0 1.9-18.8A13 13 0 0 0 12.6 17.6 10.75 10.75 0 0 0 14 39Z"
        fill={mono ? "currentColor" : `url(#${id})`}
      />
      <g fill={mono ? "var(--background, #fff)" : "#fff"}>
        <rect x="15" y="27" width="4.6" height="7" rx="2.3" />
        <rect x="21.7" y="23" width="4.6" height="11" rx="2.3" />
        <rect x="28.4" y="19" width="4.6" height="15" rx="2.3" />
      </g>
    </svg>
  );
}

export function NuvemeterLogo({ className, showEndorsement = false }: { className?: string; showEndorsement?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <NuvemeterMark />
      <span className="flex flex-col leading-none">
        <span className="text-xl font-extrabold tracking-tight">
          nuve<span className="text-primary">meter</span>
        </span>
        {showEndorsement && <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">por Nuvora</span>}
      </span>
    </span>
  );
}
