"use client";

import { createContext, useCallback, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, type Locale } from "./config";
import { translate, translateRaw, type TFunction } from "./messages";

type Ctx = {
  locale: Locale;
  t: TFunction;
  raw: <T>(key: string) => T;
  setLocale: (locale: Locale) => void;
  pending: boolean;
};

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      try {
        localStorage.setItem(LOCALE_COOKIE, next);
      } catch {
        /* storage unavailable */
      }
      // Persist to the account profile when signed in (ignored for guests).
      fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLanguage: next }),
      }).catch(() => undefined);
      startTransition(() => router.refresh());
    },
    [router],
  );

  const value = useMemo<Ctx>(
    () => ({
      locale,
      t: (key, vars) => translate(locale, key, vars),
      raw: <T,>(key: string) => translateRaw<T>(locale, key),
      setLocale,
      pending,
    }),
    [locale, setLocale, pending],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
