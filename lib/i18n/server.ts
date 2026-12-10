import "server-only";
import { cookies, headers } from "next/headers";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { translate, translateRaw, type TFunction } from "./messages";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const accept = (await headers()).get("accept-language") ?? "";
  if (/\bta\b/i.test(accept)) return "ta";
  if (/\bsi\b/i.test(accept)) return "si";
  return defaultLocale;
}

export async function getTranslator(): Promise<{ locale: Locale; t: TFunction; raw: <T>(key: string) => T }> {
  const locale = await getLocale();
  return {
    locale,
    t: (key, vars) => translate(locale, key, vars),
    raw: <T,>(key: string) => translateRaw<T>(locale, key),
  };
}
