import type { Locale } from "@/lib/i18n/config";

/** Script-based language detection for Tamil / Sinhala / English. */
export function detectLanguage(text: string): Locale {
  const ta = (text.match(/[஀-௿]/g) ?? []).length;
  const si = (text.match(/[඀-෿]/g) ?? []).length;
  if (ta === 0 && si === 0) return "en";
  return ta >= si ? "ta" : "si";
}
