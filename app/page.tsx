import Link from "next/link";
import { ArrowRight, Bot, Clock, Globe2, Languages, MapPinned, MessageCircle, Mountain, Quote, Route, ShieldCheck, Sparkles, Waves, Landmark } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listDestinations } from "@/lib/destinations";
import { getFavoriteIds } from "@/lib/favorites";
import { SAMPLE_TRIPS } from "@/lib/samples";
import { HeroSearch } from "@/components/home/hero-search";
import { DestinationCard, SectionHeading } from "@/components/destinations/destination-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { DestinationCard as Card } from "@/types/destination";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { t, raw, locale } = await getTranslator();
  const user = await getCurrentUser().catch(() => null);
  const all = await listDestinations({ locale }).catch(() => [] as Card[]);
  const favs = await getFavoriteIds(user?.id);
  const labels = { featured: t("destinations.featured"), pending: t("common.pendingVerification") };
  const fav = (d: Card) => ({ initial: favs.has(d.id), signedIn: Boolean(user) });

  const trinco = all.filter((d) => d.region === "Trincomalee");
  const popular = trinco.filter((d) => d.featured).slice(0, 6);
  const sriLanka = all.filter((d) => d.region !== "Trincomalee").slice(0, 4);
  const adventure = trinco.filter((d) => d.tags.some((tag) => ["adventure", "nature", "wildlife"].includes(tag))).slice(0, 4);
  const culture = trinco.filter((d) => d.tags.some((tag) => ["history", "temples", "culture"].includes(tag))).slice(0, 4);
  const bySlug = new Map(all.map((d) => [d.slug, d]));
  const heroImage = process.env.NEXT_PUBLIC_HERO_IMAGE_URL;

  const why = raw<{ title: string; text: string }[]>("home.why");
  const whyIcons = [Sparkles, ShieldCheck, Languages, MapPinned];
  const experiences = raw<{ title: string; text: string }[]>("home.experienceCards");
  const expIcons = [Waves, Landmark, Mountain];
  const testimonials = raw<{ quote: string; name: string; place: string }[]>("home.testimonials");
  const previews = raw<Record<"en" | "ta" | "si", string>>("home.previewQuestions");

  return (
    <>
      {/* 1. Hero */}
      <section className="relative isolate flex min-h-[92vh] items-center overflow-hidden pt-16">
        {heroImage ? (
          <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover object-right" fetchPriority="high" />
        ) : (
          <picture>
            <source srcSet="/images/hero-trincomalee.webp" type="image/webp" />
            <img
              src="/images/hero-trincomalee.jpg"
              alt="Aerial view of the Trincomalee coastline: turquoise bay, coral reef, golden beach and palm-covered headland"
              className="absolute inset-0 h-full w-full object-cover object-right"
              fetchPriority="high"
            />
          </picture>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-navy/80 via-navy/45 to-transparent" />
        <div className="absolute inset-0 bg-navy/35 lg:hidden" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-sand-50 to-transparent" />
        <div className="container-page relative z-10 py-20">
          <Badge variant="glass" className="mb-6 animate-fade-up">
            <Bot className="text-ocean-500" /> {t("meta.tagline")}
          </Badge>
          <h1 className="max-w-3xl animate-fade-up font-display text-5xl font-semibold leading-[1.05] tracking-tight text-white text-balance sm:text-6xl lg:text-7xl">
            {t("home.heroTitle")}
          </h1>
          <p className="mt-5 max-w-xl animate-fade-up text-lg text-white/85 sm:text-xl">{t("home.heroSubtitle")}</p>
          <div className="mt-9 animate-fade-up">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* 2. Popular */}
      <section className="container-page py-16">
        <SectionHeading
          eyebrow="Trincomalee"
          title={t("home.popularTitle")}
          subtitle={t("home.popularSubtitle")}
          action={<Button asChild variant="secondary"><Link href="/destinations">{t("common.viewAll")} <ArrowRight /></Link></Button>}
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((d, i) => (
            <DestinationCard key={d.id} d={d} labels={labels} favorite={fav(d)} size={i === 0 ? "lg" : "md"} />
          ))}
        </div>
      </section>

      {/* 4. AI experiences */}
      <section className="bg-navy py-20 text-white">
        <div className="container-page">
          <SectionHeading light eyebrow="AI" title={t("home.experiencesTitle")} subtitle={t("home.experiencesSubtitle")} />
          <div className="grid gap-6 md:grid-cols-3">
            {experiences.map((e, i) => {
              const Icon = expIcons[i % expIcons.length];
              return (
                <Link
                  key={e.title}
                  href={`/assistant?q=${encodeURIComponent(e.title + ": " + e.text)}`}
                  className="group rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 transition hover:bg-white/10"
                >
                  <span className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-teal-brand to-ocean-500"><Icon className="size-6" /></span>
                  <h3 className="mt-5 text-xl font-semibold">{e.title}</h3>
                  <p className="mt-2 text-sm text-white/70">{e.text}</p>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-teal-brand">{t("home.customise")} <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Recommended itineraries */}
      <section className="container-page py-20">
        <SectionHeading eyebrow={t("nav.plan")} title={t("home.itinerariesTitle")} subtitle={t("home.itinerariesSubtitle")} />
        <div className="grid gap-6 lg:grid-cols-3">
          {SAMPLE_TRIPS.map((trip) => (
            <div key={trip.id} className="flex flex-col rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
              <div className="flex items-center justify-between">
                <Badge variant="teal"><Clock /> {trip.durationLabel[locale]}</Badge>
                <span className="text-xs text-navy/50">{t("home.stops", { count: trip.stops.length })}</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold">{trip.title[locale]}</h3>
              <p className="mt-2 text-sm text-navy/60">{trip.blurb[locale]}</p>
              <ol className="mt-5 space-y-2.5 border-l-2 border-dashed border-ocean-200 pl-4">
                {trip.stops.map((s) => {
                  const d = bySlug.get(s);
                  if (!d) return null;
                  return (
                    <li key={s} className="relative text-sm">
                      <span className="absolute -left-[22px] top-1.5 size-2.5 rounded-full bg-ocean-500 ring-4 ring-white" />
                      <Link href={`/destinations/${s}`} className="font-medium hover:text-ocean-600">{d.name}</Link>
                    </li>
                  );
                })}
              </ol>
              <Button asChild className="mt-6 self-start" variant="secondary">
                <Link href={`/plan-my-trip?preset=${trip.id}`}><Sparkles /> {t("home.customise")}</Link>
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* 6 & 7. Adventure + Culture */}
      <section className="bg-sand-100 py-20">
        <div className="container-page space-y-16">
          <div>
            <SectionHeading eyebrow="Nature" title={t("home.adventureTitle")} action={<Button asChild variant="link"><Link href="/destinations?interest=nature">{t("common.viewAll")} <ArrowRight /></Link></Button>} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {adventure.map((d) => <DestinationCard key={d.id} d={d} labels={labels} favorite={fav(d)} />)}
            </div>
          </div>
          <div>
            <SectionHeading eyebrow="Heritage" title={t("home.cultureTitle")} action={<Button asChild variant="link"><Link href="/destinations?interest=history">{t("common.viewAll")} <ArrowRight /></Link></Button>} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {culture.map((d) => <DestinationCard key={d.id} d={d} labels={labels} favorite={fav(d)} />)}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Explore Sri Lanka */}
      {sriLanka.length > 0 && (
        <section className="container-page py-20">
          <SectionHeading eyebrow="Sri Lanka" title={t("home.sriLankaTitle")} subtitle={t("home.sriLankaSubtitle")} action={<Button asChild variant="secondary"><Link href="/destinations?scope=sri-lanka"><Globe2 /> {t("common.viewAll")}</Link></Button>} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {sriLanka.map((d) => <DestinationCard key={d.id} d={d} labels={labels} favorite={fav(d)} />)}
          </div>
        </section>
      )}

      {/* 8. Why AI */}
      <section className="container-page py-16">
        <SectionHeading eyebrow="Why" title={t("home.whyTitle")} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {why.map((w, i) => {
            const Icon = whyIcons[i % whyIcons.length];
            return (
              <div key={w.title} className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
                <Icon className="size-7 text-ocean-500" />
                <h3 className="mt-4 font-semibold">{w.title}</h3>
                <p className="mt-2 text-sm text-navy/60">{w.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Multilingual preview */}
      <section className="container-page py-16">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-ocean-600 via-ocean-700 to-navy p-8 text-white shadow-lift sm:p-12">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <Badge variant="glass"><MessageCircle className="text-ocean-500" /> {t("nav.assistant")}</Badge>
              <h2 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">{t("home.assistantPreviewTitle")}</h2>
              <p className="mt-3 text-white/75">{t("home.assistantPreviewSubtitle")}</p>
              <Button asChild variant="teal" size="lg" className="mt-8"><Link href="/assistant"><MessageCircle /> {t("nav.assistant")}</Link></Button>
            </div>
            <div className="space-y-3">
              {(["en", "ta", "si"] as const).map((l) => (
                <Link key={l} href={`/assistant?q=${encodeURIComponent(previews[l])}`} lang={l} className="group flex items-start gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/15">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold uppercase">{l}</span>
                  <span className="flex-1 text-sm leading-relaxed">{previews[l]}</span>
                  <ArrowRight className="mt-1 size-4 shrink-0 opacity-60 transition group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 10. Testimonials (sample) */}
      <section className="container-page py-16">
        <SectionHeading eyebrow={t("common.sample")} title={t("home.testimonialsTitle")} subtitle={t("home.testimonialsNote")} />
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((tm, i) => (
            <figure key={i} className="relative rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
              <Badge variant="warning" className="absolute right-4 top-4">{t("common.sample")}</Badge>
              <Quote className="size-7 text-teal-brand" />
              <blockquote className="mt-3 text-navy/80">{tm.quote}</blockquote>
              <figcaption className="mt-4 text-sm font-medium text-navy/55">— {tm.name}, {tm.place}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 11. CTA */}
      <section className="container-page pb-8 pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-navy px-8 py-14 text-center text-white sm:px-16">
          <div className="absolute -right-20 -top-20 size-72 rounded-full bg-teal-brand/30 blur-3xl" />
          <div className="absolute -bottom-24 -left-10 size-72 rounded-full bg-ocean-500/40 blur-3xl" />
          <div className="relative">
            <Route className="mx-auto size-10 text-teal-brand" />
            <h2 className="mt-4 font-display text-3xl font-semibold sm:text-4xl">{t("home.ctaTitle")}</h2>
            <p className="mx-auto mt-3 max-w-lg text-white/70">{t("home.ctaSubtitle")}</p>
            <Button asChild size="lg" variant="teal" className="mt-8"><Link href="/plan-my-trip"><Sparkles /> {t("home.ctaButton")}</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}
