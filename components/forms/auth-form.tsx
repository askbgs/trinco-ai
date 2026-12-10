"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, LogIn, Mail, User, UserPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { api, ClientApiError } from "@/lib/fetcher";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { FacebookIcon, GoogleIcon } from "@/components/auth/brand-icons";
import { cn } from "@/lib/utils";

type Providers = { google: boolean; facebook: boolean };

export function AuthForm({ mode, providers, showUnconfigured }: { mode: "login" | "register"; providers: Providers; showUnconfigured: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") ?? "/";
  const nextUrl = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const oauthError = params.get("error")?.match(/^oauth_([a-z_]+)$/)?.[1];
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [social, setSocial] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    oauthError ? t(`auth.oauthErrors.${oauthError}`) : params.get("error") === "rate_limited" ? t("common.rateLimited") : null,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "register" && form.password.length < 8) return setError(t("auth.passwordHint"));
    setBusy(true);
    try {
      await api(`/api/auth/${mode}`, { method: "POST", json: mode === "login" ? { email: form.email, password: form.password } : form });
      router.push(nextUrl);
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError(err.code === "INVALID_CREDENTIALS" ? t("auth.invalid") : err.code === "EMAIL_TAKEN" ? t("auth.emailTaken") : err.status === 429 ? t("common.rateLimited") : err.status === 400 ? t("common.required") : t("common.error"));
      } else setError(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const socialButtons = [
    { id: "google", label: t("auth.continueGoogle"), icon: <GoogleIcon className="size-5" />, enabled: providers.google, cls: "bg-white text-navy ring-1 ring-navy/15 hover:bg-sand-50 hover:ring-navy/25" },
    { id: "facebook", label: t("auth.continueFacebook"), icon: <FacebookIcon className="size-5" />, enabled: providers.facebook, cls: "bg-[#1877F2] text-white hover:bg-[#166FE5]" },
  ].filter((b) => b.enabled || showUnconfigured);

  return (
    <div className="space-y-6">
      {socialButtons.length > 0 && (
        <>
          <div className="grid gap-3">
            {socialButtons.map((b) =>
              b.enabled ? (
                <a
                  key={b.id}
                  href={`/api/auth/oauth/${b.id}?next=${encodeURIComponent(nextUrl)}`}
                  onClick={() => setSocial(b.id)}
                  aria-busy={social === b.id}
                  className={cn("flex h-12 items-center justify-center gap-3 rounded-2xl text-[15px] font-semibold shadow-sm transition active:scale-[0.99]", b.cls, social && social !== b.id && "pointer-events-none opacity-60")}
                >
                  {b.icon} {b.label}
                </a>
              ) : (
                <span key={b.id} className={cn("flex h-12 cursor-not-allowed items-center justify-center gap-3 rounded-2xl text-[15px] font-semibold opacity-45", b.cls)} title={`${b.label} — ${t("auth.socialNotConfigured")}`} aria-disabled>
                  {b.icon} {b.label}
                </span>
              ),
            )}
          </div>
          <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-navy/40">
            <span className="h-px flex-1 bg-navy/10" /> {t("auth.orEmail")} <span className="h-px flex-1 bg-navy/10" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        {mode === "register" && (
          <div>
            <Label htmlFor="name">{t("auth.name")}</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-navy/40" />
              <Input id="name" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-12 rounded-2xl pl-10" />
            </div>
          </div>
        )}
        <div>
          <Label htmlFor="email">{t("auth.email")}</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-navy/40" />
            <Input id="email" type="email" autoComplete="email" inputMode="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-12 rounded-2xl pl-10" />
          </div>
        </div>
        <div>
          <Label htmlFor="password">{t("auth.password")}</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-navy/40" />
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 8 : 1}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              aria-describedby={mode === "register" ? "pw-hint" : undefined}
              className="h-12 rounded-2xl pl-10 pr-11"
            />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")} aria-pressed={show} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-navy/50 hover:bg-navy/5 hover:text-navy">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {mode === "register" && <p id="pw-hint" className="mt-1 text-xs text-navy/50">{t("auth.passwordHint")}</p>}
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" className="h-12 w-full rounded-2xl text-[15px]" loading={busy}>
          {mode === "login" ? <><LogIn /> {t("nav.login")}</> : <><UserPlus /> {t("nav.register")}</>}
        </Button>
      </form>

      <p className="text-center text-sm text-navy/60">
        {mode === "login" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <Link className="font-semibold text-ocean-600 hover:underline" href={`/${mode === "login" ? "register" : "login"}${nextUrl !== "/" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}>
          {mode === "login" ? t("nav.register") : t("nav.login")}
        </Link>
      </p>
      <p className="text-center text-sm"><Link className="text-navy/50 underline-offset-4 hover:text-navy hover:underline" href="/">{t("auth.continueGuest")}</Link></p>
    </div>
  );
}
