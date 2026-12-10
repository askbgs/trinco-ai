import type { Metadata } from "next";
import Link from "next/link";
import { Heart, MessageCircle, Route } from "lucide-react";
import { db } from "@/lib/db";
import { getTranslator } from "@/lib/i18n/server";
import { requireUserPage } from "@/lib/auth/guards";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUserPage("/account");
  const { t } = await getTranslator();
  const full = await db.user.findUnique({ where: { id: user.id }, select: { createdAt: true, _count: { select: { itineraries: true, favorites: true, conversations: true } } } });
  const stats = [
    { icon: Route, label: t("nav.itineraries"), value: full?._count.itineraries ?? 0, href: "/itineraries" },
    { icon: Heart, label: t("nav.favorites"), value: full?._count.favorites ?? 0, href: "/favorites" },
    { icon: MessageCircle, label: t("assistant.history"), value: full?._count.conversations ?? 0, href: "/assistant" },
  ];
  return (
    <div className="container-page max-w-3xl pb-10 pt-28">
      <h1 className="font-display text-4xl font-semibold">{t("auth.accountTitle")}</h1>
      <div className="mt-8 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xl font-semibold">{user.name}</p>
            <p className="text-sm text-navy/60">{user.email}</p>
            <p className="mt-1 text-xs text-navy/45">{t("auth.memberSince")} {full?.createdAt.toISOString().slice(0, 10)}</p>
          </div>
          <Badge variant={user.role === "ADMIN" ? "dark" : "default"}>{t("auth.role")}: {user.role}</Badge>
        </div>
        <div className="mt-6 border-t border-navy/5 pt-6">
          <p className="mb-2 text-sm font-medium text-navy/70">{t("auth.preferredLanguage")}</p>
          <LanguageSwitcher />
        </div>
      </div>
      <h2 className="mb-4 mt-10 text-lg font-semibold">{t("auth.stats")}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5 transition hover:shadow-lift">
            <s.icon className="size-6 text-ocean-500" />
            <p className="mt-3 text-3xl font-semibold tabular-nums">{s.value}</p>
            <p className="text-sm text-navy/60">{s.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
