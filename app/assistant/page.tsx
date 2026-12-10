import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isAiConfigured } from "@/lib/ai/settings";
import { ChatInterface } from "@/components/assistant/chat-interface";
import { limits } from "@/lib/ai/rate-limit";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("assistant.title"), description: t("assistant.subtitle") };
}

export default async function AssistantPage() {
  const user = await getCurrentUser().catch(() => null);
  return (
    <div className="pt-16">
      <Suspense>
        <ChatInterface signedIn={Boolean(user)} aiConfigured={await isAiConfigured().catch(() => false)} guestLimit={limits.guestDaily()} />
      </Suspense>
    </div>
  );
}
