"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { api, ClientApiError } from "@/lib/fetcher";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") ?? "/";
  const nextUrl = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "register" && form.password.length < 8) {
      setError(t("auth.passwordHint"));
      return;
    }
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

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {mode === "register" && (
        <div>
          <Label htmlFor="name">{t("auth.name")}</Label>
          <Input id="name" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
      )}
      <div>
        <Label htmlFor="email">{t("auth.email")}</Label>
        <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </div>
      <div>
        <Label htmlFor="password">{t("auth.password")}</Label>
        <Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : 1} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-describedby={mode === "register" ? "pw-hint" : undefined} />
        {mode === "register" && <p id="pw-hint" className="mt-1 text-xs text-navy/50">{t("auth.passwordHint")}</p>}
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" className="w-full" size="lg" loading={busy}>
        {mode === "login" ? <><LogIn /> {t("nav.login")}</> : <><UserPlus /> {t("nav.register")}</>}
      </Button>
      <p className="text-center text-sm text-navy/60">
        {mode === "login" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <Link className="font-semibold text-ocean-600 hover:underline" href={`/${mode === "login" ? "register" : "login"}${nextUrl !== "/" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}>
          {mode === "login" ? t("nav.register") : t("nav.login")}
        </Link>
      </p>
      <p className="text-center text-sm"><Link className="text-navy/50 hover:text-navy" href="/">{t("auth.continueGuest")}</Link></p>
    </form>
  );
}
