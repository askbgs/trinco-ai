import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";
import { AuthCarousel } from "@/components/auth/auth-carousel";
import { Logo } from "@/components/layout/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

/** Split-screen auth layout: photo carousel (left / top on mobile) + form panel. */
export async function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { t, raw } = await getTranslator();
  const perks = raw<string[]>("auth.perks");
  return (
    <div className="min-h-dvh bg-sand-50 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* Carousel — desktop */}
      <div className="relative hidden p-4 lg:block">
        <div className="sticky top-4 h-[calc(100dvh-2rem)]">
          <AuthCarousel className="h-full rounded-[2rem] shadow-lift" />
          <div className="pointer-events-none absolute left-8 top-8 flex items-center gap-3">
            <span className="pointer-events-auto rounded-2xl bg-navy/30 px-3 py-2 backdrop-blur-md">
              <Link href="/" aria-label="Trinco AI Travel Guide — home"><Logo light /></Link>
            </span>
          </div>
          <ul className="pointer-events-none absolute bottom-44 left-8 hidden flex-wrap gap-2 2xl:flex">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur-md ring-1 ring-white/20">
                <CheckCircle2 className="size-4 text-teal-brand" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between px-5 pt-5 sm:px-10 lg:pt-8">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-navy/70 transition hover:bg-navy/5 hover:text-navy">
            <ArrowLeft className="size-4" /> <span className="hidden sm:inline">{t("nav.home")}</span>
            <span className="sm:hidden"><Logo /></span>
          </Link>
          <LanguageSwitcher />
        </div>

        {/* Carousel — mobile banner */}
        <div className="px-5 pt-4 lg:hidden">
          <AuthCarousel compact className="h-56 rounded-3xl shadow-soft sm:h-72" />
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[420px] animate-fade-up">
            <h1 className="font-display text-4xl font-semibold tracking-tight text-navy">{title}</h1>
            <p className="mt-2 text-navy/60">{subtitle}</p>
            <p className="mt-1 text-sm text-ocean-600">{t("auth.brandLine")}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
        <p className="px-5 pb-6 text-center text-xs text-navy/40 sm:px-10">© {new Date().getFullYear()} Trinco AI Travel Guide</p>
      </div>
    </div>
  );
}
