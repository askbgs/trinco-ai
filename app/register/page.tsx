import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthForm } from "@/components/forms/auth-form";
import { AuthShell } from "@/components/forms/auth-shell";
import { enabledOAuthProviders } from "@/lib/auth/oauth";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  if (await getCurrentUser().catch(() => null)) redirect("/");
  const { t } = await getTranslator();
  return (
    <AuthShell title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
      <Suspense><AuthForm mode="register" providers={enabledOAuthProviders()} showUnconfigured={process.env.NODE_ENV !== "production"} /></Suspense>
    </AuthShell>
  );
}
