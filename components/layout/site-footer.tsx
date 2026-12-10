import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";
import { Logo } from "./logo";
import { LanguageSwitcher } from "./language-switcher";
import { FeedbackButton } from "@/components/forms/feedback-form";

export async function SiteFooter() {
  const { t } = await getTranslator();
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@example.com";
  return (
    <footer className="no-print mt-24 bg-navy text-white/80">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo light />
          <p className="mt-4 text-sm leading-relaxed text-white/60">{t("footer.about")}</p>
          <LanguageSwitcher tone="dark" className="mt-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{t("footer.explore")}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" href="/destinations">{t("nav.destinations")}</Link></li>
            <li><Link className="hover:text-white" href="/destinations?category=beaches">{t("home.popularTitle")}</Link></li>
            <li><Link className="hover:text-white" href="/destinations?view=map">{t("destinations.mapView")}</Link></li>
            <li><Link className="hover:text-white" href="/event">{t("nav.event")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{t("footer.tools")}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" href="/assistant">{t("nav.assistant")}</Link></li>
            <li><Link className="hover:text-white" href="/plan-my-trip">{t("nav.plan")}</Link></li>
            <li><Link className="hover:text-white" href="/quiz">{t("nav.quiz")}</Link></li>
            <li><Link className="hover:text-white" href="/itineraries">{t("nav.itineraries")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{t("footer.contact")}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="flex items-center gap-2"><MapPin className="size-4" /> Trincomalee, Sri Lanka</li>
            <li><a className="flex items-center gap-2 hover:text-white" href={`mailto:${contactEmail}`}><Mail className="size-4" /> {contactEmail}</a></li>
            <li><FeedbackButton /></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Trinco AI Travel Guide. {t("footer.rights")}</p>
          <p className="max-w-xl md:text-right">{t("footer.disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}
