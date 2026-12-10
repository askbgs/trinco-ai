"use client";

import { Globe } from "lucide-react";
import { locales, localeNames, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { locale, setLocale, t, pending } = useI18n();
  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <Globe className={cn("pointer-events-none absolute left-2.5 size-4", tone === "dark" ? "text-white/80" : "text-navy/60")} aria-hidden />
      <select
        aria-label={t("nav.language")}
        value={locale}
        disabled={pending}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className={cn(
          "h-9 cursor-pointer appearance-none rounded-full py-0 pl-8 pr-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ocean-500",
          tone === "dark" ? "bg-white/10 text-white ring-1 ring-white/25 [&>option]:text-navy" : "bg-white text-navy ring-1 ring-navy/10",
        )}
      >
        {locales.map((l) => (
          <option key={l} value={l} lang={l}>
            {localeNames[l].native}
          </option>
        ))}
      </select>
    </div>
  );
}
