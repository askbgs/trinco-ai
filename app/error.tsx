"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center">
      <AlertTriangle className="size-14 text-coral" />
      <h1 className="mt-6 font-display text-3xl font-semibold">{t("common.error")}</h1>
      {error.digest && <p className="mt-2 text-xs text-navy/40">Ref: {error.digest}</p>}
      <Button className="mt-8" onClick={reset}>{t("common.retry")}</Button>
    </div>
  );
}
