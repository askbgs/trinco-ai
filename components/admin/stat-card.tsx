import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, icon: Icon, tone = "ocean" }: { label: string; value: string | number; hint?: string; icon: React.ComponentType<{ className?: string }>; tone?: "ocean" | "teal" | "sun" | "coral" }) {
  const tones = { ocean: "bg-ocean-50 text-ocean-600", teal: "bg-teal-50 text-teal-700", sun: "bg-amber-50 text-amber-700", coral: "bg-red-50 text-coral" };
  return (
    <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
      <span className={cn("grid size-10 place-items-center rounded-xl", tones[tone])}><Icon className="size-5" /></span>
      <p className="mt-4 text-3xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm text-navy/60">{label}</p>
      {hint && <p className="mt-1 text-xs text-navy/45">{hint}</p>}
    </div>
  );
}
