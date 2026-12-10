"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Compass, Heart, LogOut, Map, Menu, MessageCircle, Route, Shield, Sparkles, Trophy, User } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "./language-switcher";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

type HeaderUser = { name: string; role: "USER" | "ADMIN" } | null;

export function SiteHeader({ user }: { user: HeaderUser }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const overHero = pathname === "/" || pathname === "/event";
  const transparent = overHero && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/destinations", label: t("nav.destinations"), icon: Map },
    { href: "/assistant", label: t("nav.assistant"), icon: MessageCircle },
    { href: "/plan-my-trip", label: t("nav.plan"), icon: Sparkles },
    { href: "/quiz", label: t("nav.quiz"), icon: Trophy },
  ];
  const userLinks = user
    ? [
        { href: "/itineraries", label: t("nav.itineraries"), icon: Route },
        { href: "/favorites", label: t("nav.favorites"), icon: Heart },
        { href: "/account", label: t("nav.account"), icon: User },
        ...(user.role === "ADMIN" ? [{ href: "/admin", label: t("nav.admin"), icon: Shield }] : []),
      ]
    : [];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  if (pathname === "/login" || pathname === "/register") return null; // auth pages have their own top bar

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "no-print fixed inset-x-0 top-0 z-40 transition-all duration-300",
        transparent ? "bg-transparent" : "border-b border-navy/5 bg-white/85 shadow-sm backdrop-blur-xl",
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Trinco AI Travel Guide — home">
          <Logo light={transparent} />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3.5 py-2 text-sm font-medium transition",
                transparent ? "text-white/90 hover:bg-white/10 hover:text-white" : "text-navy/75 hover:bg-navy/5 hover:text-navy",
                isActive(l.href) && (transparent ? "bg-white/15 text-white" : "bg-ocean-50 text-ocean-700"),
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher tone={transparent ? "dark" : "light"} className="hidden sm:inline-flex" />
          <div className="hidden lg:flex lg:items-center lg:gap-2">
            {user ? (
              <>
                {userLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    title={l.label}
                    aria-label={l.label}
                    className={cn("rounded-full p-2 transition", transparent ? "text-white hover:bg-white/10" : "text-navy/70 hover:bg-navy/5", isActive(l.href) && "text-ocean-600")}
                  >
                    <l.icon className="size-5" />
                  </Link>
                ))}
                <Button variant={transparent ? "glass" : "ghost"} size="sm" onClick={logout}>
                  <LogOut /> {t("nav.logout")}
                </Button>
              </>
            ) : (
              <Button asChild variant={transparent ? "glass" : "secondary"} size="sm">
                <Link href="/login">{t("nav.login")}</Link>
              </Button>
            )}
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button
                className={cn("rounded-full p-2 lg:hidden", transparent ? "text-white hover:bg-white/10" : "text-navy hover:bg-navy/5")}
                aria-label={t("nav.menu")}
              >
                <Menu className="size-6" />
              </button>
            </DialogTrigger>
            <DialogContent title={t("nav.menu")} side="right">
              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {[{ href: "/", label: t("nav.home"), icon: Compass }, ...links, ...userLinks].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-3 rounded-xl px-3 py-3 font-medium text-navy/80 hover:bg-navy/5", isActive(l.href) && l.href !== "/" && "bg-ocean-50 text-ocean-700")}
                  >
                    <l.icon className="size-5" /> {l.label}
                  </Link>
                ))}
                <Link href="/event" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 font-medium text-navy/80 hover:bg-navy/5">
                  <Sparkles className="size-5 text-teal-brand" /> {t("nav.event")}
                </Link>
              </nav>
              <div className="mt-6 space-y-3 border-t border-navy/10 pt-6">
                <LanguageSwitcher />
                {user ? (
                  <Button variant="secondary" className="w-full" onClick={logout}>
                    <LogOut /> {t("nav.logout")}
                  </Button>
                ) : (
                  <div className="grid gap-2">
                    <Button asChild onClick={() => setOpen(false)}><Link href="/login">{t("nav.login")}</Link></Button>
                    <Button asChild variant="secondary" onClick={() => setOpen(false)}><Link href="/register">{t("nav.register")}</Link></Button>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
