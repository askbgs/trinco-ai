import Link from "next/link";
import { Compass } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const { t } = await getTranslator();
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center">
      <Compass className="size-14 text-ocean-500" />
      <h1 className="mt-6 font-display text-4xl font-semibold">{t("errors.notFoundTitle")}</h1>
      <p className="mt-3 text-navy/60">{t("errors.notFoundText")}</p>
      <Button asChild className="mt-8"><Link href="/">{t("errors.goHome")}</Link></Button>
    </div>
  );
}
