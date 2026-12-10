import en from "@/messages/en.json";
import ta from "@/messages/ta.json";
import si from "@/messages/si.json";
import type { Locale } from "./config";

export type Messages = typeof en;
export const allMessages: Record<Locale, Messages> = { en, ta: ta as Messages, si: si as Messages };

type Vars = Record<string, string | number>;

function lookup(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

export function translate(locale: Locale, key: string, vars?: Vars): string {
  let value = lookup(allMessages[locale], key);
  if (typeof value !== "string") value = lookup(allMessages.en, key);
  if (typeof value !== "string") return key;
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** For arrays / objects in the message files (e.g. example lists). Falls back to English. */
export function translateRaw<T = unknown>(locale: Locale, key: string): T {
  const value = lookup(allMessages[locale], key);
  return (value ?? lookup(allMessages.en, key)) as T;
}

export type TFunction = (key: string, vars?: Vars) => string;
