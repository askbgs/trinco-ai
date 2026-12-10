import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthForm } from "@/components/forms/auth-form";
import { AuthShell } from "@/components/forms/auth-shell";
import { enabledOAuthProviders } from "@/lib/auth/oauth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser().catch(() => null)) redirect("/");
  const { t } = await getTranslator();
  return (
    <AuthShell title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
      <Suspense><AuthForm mode="login" providers={enabledOAuthProviders()} showUnconfigured={process.env.NODE_ENV !== "production"} /></Suspense>
    </AuthShell>
  );
}
