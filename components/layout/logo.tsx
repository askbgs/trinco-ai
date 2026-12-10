import { useId } from "react";
import { cn } from "@/lib/utils";

export function Logo({ light, className }: { light?: boolean; className?: string }) {
  const gid = `logo-g-${useId().replace(/:/g, "")}`;
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#14b8a6" />
            <stop offset="1" stopColor="#087ea4" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill={`url(#${gid})`} />
        <circle cx="27" cy="13" r="5" fill="#fbbf4a" />
        <path d="M6 26 q7 -5 14 0 t14 0" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M6 31.5 q7 -5 14 0 t14 0" stroke="white" strokeOpacity="0.6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M10 22 L16 11 L22 22" stroke="white" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
      </svg>
      <span className="leading-none">
        <span className={cn("block font-display text-lg font-semibold tracking-tight", light ? "text-white" : "text-navy")}>Trinco AI</span>
        <span className={cn("block text-[10px] font-semibold uppercase tracking-[0.2em]", light ? "text-white/70" : "text-ocean-600")}>Travel Guide</span>
      </span>
    </span>
  );
}
