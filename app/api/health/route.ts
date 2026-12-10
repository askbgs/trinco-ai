import { db } from "@/lib/db";
import { isAiConfigured } from "@/lib/ai/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  let database = "ok";
  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    database = "error";
  }
  const ok = database === "ok";
  return Response.json(
    {
      status: ok ? "ok" : "degraded",
      database,
      ai: (await isAiConfigured().catch(() => false)) ? "configured" : "not_configured",
      maps: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? "configured" : "not_configured",
      latencyMs: Date.now() - started,
    },
    { status: ok ? 200 : 503 },
  );
}
