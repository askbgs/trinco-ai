"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Search, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

export function HeroSearch() {
  const { t, raw } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");
  const examples = raw<string[]>("home.examples");

  function go(query: string) {
    const text = query.trim();
    if (!text) return;
    router.push(`/assistant?q=${encodeURIComponent(text)}`);
  }

  return (
    <div className="w-full max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="flex items-center gap-2 rounded-full bg-white/95 p-1.5 pl-5 shadow-lift ring-1 ring-white/60 backdrop-blur"
        role="search"
      >
        <Search className="size-5 shrink-0 text-ocean-500" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={500}
          placeholder={t("home.searchPlaceholder")}
          aria-label={t("home.searchPlaceholder")}
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-navy placeholder:text-navy/45 focus:outline-none"
        />
        <Button type="submit" className="h-11 shrink-0 px-5">
          <Sparkles /> <span className="hidden sm:inline">{t("home.searchButton")}</span>
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-white/70">{t("home.tryAsking")}</span>
        {examples.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => go(ex)}
            className="rounded-full bg-white/10 px-3 py-1.5 text-left text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
          >
            {ex}
          </button>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg" variant="teal">
          <Link href="/plan-my-trip">
            <Sparkles /> {t("home.planButton")}
          </Link>
        </Button>
        <Button asChild size="lg" variant="glass">
          <Link href="/destinations">
            <Compass /> {t("home.exploreButton")} <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}
