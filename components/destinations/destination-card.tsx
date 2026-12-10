import Link from "next/link";
import { Clock, MapPin, ShieldAlert, Star } from "lucide-react";
import type { DestinationCard as Card } from "@/types/destination";
import { DestinationImage } from "./destination-image";
import { FavoriteButton } from "./favorite-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function DestinationCard({
  d,
  labels,
  favorite,
  className,
  size = "md",
}: {
  d: Card;
  labels: { featured: string; pending: string };
  favorite?: { initial: boolean; signedIn: boolean };
  className?: string;
  size?: "md" | "lg";
}) {
  return (
    <Link
      href={`/destinations/${d.slug}`}
      className={cn("group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-navy/5 transition duration-300 hover:-translate-y-1 hover:shadow-lift", className)}
    >
      <div className={cn("relative overflow-hidden", size === "lg" ? "aspect-[4/3]" : "aspect-[16/11]")}>
        <DestinationImage src={d.imageUrl} alt={d.name} seed={d.slug} category={d.category.slug} className="h-full w-full transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="glass">{d.category.name}</Badge>
            {d.featured && (
              <Badge variant="dark">
                <Star className="fill-sun text-sun" /> {labels.featured}
              </Badge>
            )}
          </div>
          {favorite && <FavoriteButton destinationId={d.id} initial={favorite.initial} signedIn={favorite.signedIn} />}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold leading-snug text-navy group-hover:text-ocean-600">{d.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-navy/65">{d.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-navy/55">
          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {d.region}</span>
          {d.estimatedVisitDuration && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {d.estimatedVisitDuration}</span>}
          {d.verificationStatus === "PENDING_VERIFICATION" && (
            <span className="inline-flex items-center gap-1 text-amber-700" title={labels.pending}><ShieldAlert className="size-3.5" /> {labels.pending}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, action, light }: { eyebrow?: string; title: string; subtitle?: string; action?: React.ReactNode; light?: boolean }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className={cn("mb-2 text-xs font-semibold uppercase tracking-[0.2em]", light ? "text-teal-brand" : "text-ocean-500")}>{eyebrow}</p>}
        <h2 className={cn("font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl", light ? "text-white" : "text-navy")}>{title}</h2>
        {subtitle && <p className={cn("mt-3 text-base", light ? "text-white/70" : "text-navy/60")}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
