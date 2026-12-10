import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";
import { getTranslator } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { getCurrentUser } from "@/lib/auth/session";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ChromeGate } from "@/components/layout/chrome-gate";
import { appUrl } from "@/lib/utils";
import { logger } from "@/lib/logger";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    metadataBase: new URL(appUrl()),
    title: { default: `${t("meta.title")} — ${t("home.heroTitle")}`, template: `%s · ${t("meta.title")}` },
    description: t("meta.description"),
    applicationName: "Trinco AI Travel Guide",
    openGraph: { title: t("meta.title"), description: t("meta.tagline"), type: "website" },
    icons: { icon: "/icon.svg" },
  };
}

export const viewport: Viewport = { themeColor: "#0B1F33", width: "device-width", initialScale: 1 };

async function safeUser() {
  try {
    return await getCurrentUser();
  } catch (err) {
    logger.error("Session lookup failed", { error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getTranslator();
  const user = await safeUser();
  return (
    <html lang={locale}>
      <body className="min-h-dvh">
        <I18nProvider locale={locale}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow-lift">
            Skip to content
          </a>
          <SiteHeader user={user ? { name: user.name, role: user.role } : null} />
          <main id="main">{children}</main>
          <ChromeGate>
            <SiteFooter />
          </ChromeGate>
          <Toaster position="top-center" richColors closeButton />
        </I18nProvider>
      </body>
    </html>
  );
}
