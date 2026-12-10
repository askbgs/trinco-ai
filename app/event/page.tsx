import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { ArrowRight, Bot, Clock, MapPinned, MessageCircle, Sparkles, Trophy } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";
import { listDestinations } from "@/lib/destinations";
import { SAMPLE_TRIPS } from "@/lib/samples";
import { appUrl } from "@/lib/utils";
import { HeroScene } from "@/components/home/hero-scene";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FeedbackForm } from "@/components/forms/feedback-form";
import { EventTracker } from "@/components/event/event-tracker";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI Horizon · Trincomalee", description: "Live demo of the Trinco AI Travel Guide at AI Horizon." };

export default async function EventPage() {
  const { t, locale } = await getTranslator();
  const url = `${appUrl()}/?utm_source=ai-horizon&utm_medium=qr`;
  const qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#0B1F33", light: "#FFFFFF" }, errorCorrectionLevel: "M" });
  const all = await listDestinations({ locale }).catch(() => []);
  const names = new Map(all.map((d) => [d.slug, d.name]));

  const demos = [
    { href: "/assistant", icon: MessageCircle, label: t("nav.assistant") },
    { href: "/plan-my-trip?preset=trinco-in-two", icon: Sparkles, label: t("nav.plan") },
    { href: "/destinations?view=map", icon: MapPinned, label: t("destinations.mapView") },
    { href: "/quiz", icon: Trophy, label: t("nav.quiz") },
  ];

  return (
    <>
      <EventTracker />
      <section className="relative isolate overflow-hidden pb-20 pt-32">
        <HeroScene />
        <div className="absolute inset-0 bg-navy/60" />
        <div className="container-page relative grid items-center gap-12 lg:grid-cols-[1fr_auto]">
          <div className="text-white">
            <Badge variant="glass"><Bot className="text-ocean-500" /> {t("event.badge")}</Badge>
            <h1 className="mt-6 font-display text-5xl font-semibold tracking-tight sm:text-6xl">{t("event.title")}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">{t("event.subtitle")}</p>
            <div className="mt-8 grid max-w-xl grid-cols-2 gap-3">
              {demos.map((d) => (
                <Link key={d.href} href={d.href} className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 font-semibold ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20">
                  <d.icon className="size-5 text-teal-brand" /> {d.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="mx-auto w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-lift">
            <div className="mx-auto aspect-square w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} aria-label="QR code" role="img" />
            <p className="mt-4 font-semibold">{t("event.scan")}</p>
            <p className="mt-1 break-all text-xs text-navy/50">{appUrl().replace(/^https?:\/\//, "")}</p>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <h2 className="mb-8 font-display text-3xl font-semibold">{t("event.samples")}</h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {SAMPLE_TRIPS.map((trip) => (
            <div key={trip.id} className="flex flex-col rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
              <Badge variant="teal" className="self-start"><Clock /> {trip.durationLabel[locale]}</Badge>
              <h3 className="mt-3 text-xl font-semibold">{trip.title[locale]}</h3>
              <p className="mt-1 text-sm text-navy/60">{trip.blurb[locale]}</p>
              <p className="mt-4 text-sm text-navy/75">{trip.stops.map((s) => names.get(s) ?? s).join(" → ")}</p>
              <Button asChild variant="secondary" className="mt-6 self-start"><Link href={`/plan-my-trip?preset=${trip.id}`}>{t("event.demo")} <ArrowRight /></Link></Button>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page grid gap-10 pb-10 lg:grid-cols-2">
        <div className="rounded-3xl bg-white p-8 shadow-soft ring-1 ring-navy/5">
          <h2 className="font-display text-2xl font-semibold">{t("event.feedbackTitle")}</h2>
          <div className="mt-6"><FeedbackForm source="event" /></div>
        </div>
        <div className="flex items-center rounded-3xl bg-sand-200 p-8 text-sm text-navy/70">{t("event.privacy")}</div>
      </section>
    </>
  );
}
