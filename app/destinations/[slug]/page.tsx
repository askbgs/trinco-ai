import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CarFront, CheckCircle2, Clock, Compass, Info, Lightbulb, MapPin, MessageCircle, Navigation, ShieldAlert, Sparkles, Users, Accessibility, Landmark } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDestinationBySlug } from "@/lib/destinations";
import { getFavoriteIds } from "@/lib/favorites";
import { mapsDirectionsUrl } from "@/lib/maps/links";
import { DestinationImage } from "@/components/destinations/destination-image";
import { FavoriteButton } from "@/components/destinations/favorite-button";
import { DestinationCard } from "@/components/destinations/destination-card";
import { DestinationMap } from "@/components/maps/destination-map";
import { AddToItineraryButton } from "@/components/itinerary/add-to-itinerary-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getTranslator();
  const d = await getDestinationBySlug(slug, locale).catch(() => null);
  if (!d) return { title: "Not found" };
  return { title: d.displayName, description: d.displayDescription, openGraph: { title: d.displayName, description: d.displayDescription, images: d.imageUrl ? [d.imageUrl] : undefined } };
}

export default async function DestinationPage({ params }: Props) {
  const { slug } = await params;
  const { t, locale } = await getTranslator();
  const d = await getDestinationBySlug(slug, locale);
  if (!d) notFound();
  const user = await getCurrentUser().catch(() => null);
  const favs = await getFavoriteIds(user?.id);
  const labels = { featured: t("destinations.featured"), pending: t("common.pendingVerification") };
  const gallery = d.gallery.filter(Boolean);

  const facts = [
    { icon: Clock, label: t("destinations.visitDuration"), value: d.estimatedVisitDuration },
    { icon: Users, label: t("common.familyFriendly"), value: d.familyFriendly ? t("common.yes") : t("common.no") },
    { icon: MapPin, label: t("destinations.region"), value: d.region },
    { icon: Compass, label: t("destinations.category"), value: d.categoryName },
  ];

  return (
    <article className="pt-16">
      {/* Hero */}
      <header className="relative isolate h-[62vh] min-h-[420px] overflow-hidden">
        <DestinationImage src={d.imageUrl} alt={d.displayName} seed={d.slug} category={d.category.slug} className="absolute inset-0 h-full w-full" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-navy/10" />
        <div className="container-page relative flex h-full flex-col justify-end pb-12 text-white">
          <Link href="/destinations" className="no-print mb-auto mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm backdrop-blur hover:bg-white/25">
            <ArrowLeft className="size-4" /> {t("nav.destinations")}
          </Link>
          <div className="flex flex-wrap gap-2">
            <Badge variant="glass">{d.categoryName}</Badge>
            {d.verificationStatus === "VERIFIED" ? (
              <Badge variant="success"><CheckCircle2 /> {t("common.verified")}</Badge>
            ) : (
              <Badge variant="warning"><ShieldAlert /> {t("common.pendingVerification")}</Badge>
            )}
          </div>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold tracking-tight text-balance sm:text-6xl">{d.displayName}</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/85">{d.displayDescription}</p>
          {d.imageCredit && <p className="mt-3 text-xs text-white/50">{d.imageCredit}</p>}
        </div>
      </header>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-12">
          {/* Overview */}
          <section aria-labelledby="overview">
            <h2 id="overview" className="sr-only">{t("destinations.overview")}</h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {facts.map((f) =>
                f.value ? (
                  <div key={f.label} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                    <f.icon className="size-5 text-ocean-500" />
                    <dt className="mt-2 text-xs font-medium uppercase tracking-wide text-navy/50">{f.label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold">{f.value}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            {d.verificationStatus !== "VERIFIED" && (
              <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-500/20">
                <Info className="mt-0.5 size-4 shrink-0" /> {t("destinations.verificationNote")}
              </p>
            )}
            {locale !== "en" && d.isTranslated && !d.translationReviewed && (
              <p className="mt-2 text-xs text-navy/50">Translation pending native-speaker review.</p>
            )}
          </section>

          {gallery.length > 0 && (
            <section aria-labelledby="gallery">
              <h2 id="gallery" className="mb-4 text-2xl font-semibold">{t("destinations.gallery")}</h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {gallery.map((src, i) => (
                  <DestinationImage key={src} src={src} alt={`${d.displayName} ${i + 1}`} seed={`${d.slug}-${i}`} category={d.category.slug} className="aspect-[4/3] w-full rounded-xl" />
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="about">
            <h2 id="about" className="mb-4 text-2xl font-semibold">{t("destinations.about")}</h2>
            <div className="space-y-4 text-navy/80 leading-relaxed">
              {d.displayFullDescription.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>

          {d.thingsToDo.length > 0 && (
            <section aria-labelledby="todo">
              <h2 id="todo" className="mb-4 text-2xl font-semibold">{t("destinations.thingsToDo")}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {d.thingsToDo.map((x) => (
                  <li key={x} className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-teal-brand" /> <span className="text-sm">{x}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {d.bestSeason && (
              <InfoBlock icon={CalendarDays} title={t("destinations.bestTime")} text={d.bestSeason} />
            )}
            {d.howToGetThere && <InfoBlock icon={CarFront} title={t("destinations.howToGetThere")} text={d.howToGetThere} />}
            {d.culturalInformation && <InfoBlock icon={Landmark} title={t("destinations.culture")} text={d.culturalInformation} />}
            {d.accessibilityInfo && <InfoBlock icon={Accessibility} title={t("destinations.accessibility")} text={d.accessibilityInfo} />}
          </div>

          {d.displayTravelTips && (
            <section aria-labelledby="tips" className="rounded-2xl bg-teal-50 p-6 ring-1 ring-teal-500/20">
              <h2 id="tips" className="flex items-center gap-2 text-xl font-semibold text-teal-900"><Lightbulb className="size-5" /> {t("destinations.travelTips")}</h2>
              <p className="mt-3 leading-relaxed text-teal-950/80">{d.displayTravelTips}</p>
            </section>
          )}

          <section aria-labelledby="map">
            <h2 id="map" className="mb-4 text-2xl font-semibold">{t("destinations.map")}</h2>
            <DestinationMap
              points={[{ id: d.id, name: d.displayName, lat: d.latitude, lng: d.longitude }, ...d.nearby.map((n) => ({ id: n.card.id, name: n.card.name, lat: n.card.latitude, lng: n.card.longitude, href: `/destinations/${n.card.slug}` }))]}
              height="h-96"
            />
            {d.address && <p className="mt-3 flex items-center gap-2 text-sm text-navy/60"><MapPin className="size-4" /> {d.address}</p>}
          </section>

          {d.nearby.length > 0 && (
            <section aria-labelledby="nearby">
              <h2 id="nearby" className="mb-4 text-2xl font-semibold">{t("destinations.nearby")}</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {d.nearby.map((n) => (
                  <div key={n.card.id}>
                    <DestinationCard d={n.card} labels={labels} favorite={{ initial: favs.has(n.card.id), signedIn: Boolean(user) }} />
                    <p className="mt-1.5 text-xs text-navy/50">{t("destinations.kmAway", { km: n.km.toFixed(1) })}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="no-print space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
            <AddToItineraryButton slug={d.slug} name={d.displayName} />
            <FavoriteButton destinationId={d.id} initial={favs.has(d.id)} signedIn={Boolean(user)} variant="pill" />
            <Button asChild variant="secondary" className="w-full">
              <a href={mapsDirectionsUrl(d.latitude, d.longitude)} target="_blank" rel="noopener noreferrer"><Navigation /> {t("common.directions")}</a>
            </Button>
            <Button asChild variant="ghost" className="w-full">
              <a href={d.mapsLink} target="_blank" rel="noopener noreferrer"><MapPin /> {t("common.openInMaps")}</a>
            </Button>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-ocean-600 to-navy p-6 text-white shadow-lift">
            <MessageCircle className="size-7 text-teal-brand" />
            <h2 className="mt-3 text-lg font-semibold">{t("destinations.askAi")}</h2>
            <p className="mt-1 text-sm text-white/70">{t("destinations.askAiText")}</p>
            <Button asChild variant="teal" className="mt-5 w-full">
              <Link href={`/assistant?q=${encodeURIComponent(t("destinations.askPrompt", { name: d.displayName }))}`}>
                <Sparkles /> {t("nav.assistant")}
              </Link>
            </Button>
          </div>
        </aside>
      </div>
    </article>
  );
}

function InfoBlock({ icon: Icon, title, text }: { icon: React.ComponentType<{ className?: string }>; title: string; text: string }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
      <h2 className="flex items-center gap-2 font-semibold"><Icon className="size-5 text-ocean-500" /> {title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-navy/70">{text}</p>
    </section>
  );
}
