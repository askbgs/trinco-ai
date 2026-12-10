import { db } from "@/lib/db";
import { handler, json, parseBody } from "@/lib/api";
import { analyticsSchema } from "@/lib/validation/schemas";
import { checkBurst, getClientKey } from "@/lib/ai/rate-limit";

/** Anonymous event counter. Respects Do-Not-Track / Global Privacy Control. Stores no IP, UA or user id. */
export const POST = handler(async (req: Request) => {
  if (req.headers.get("dnt") === "1" || req.headers.get("sec-gpc") === "1") return json({ recorded: false });
  checkBurst(`analytics:${getClientKey(req, null)}`, 30);
  const body = await parseBody(req, analyticsSchema, 1000);
  await db.analyticsEvent.create({ data: { type: body.type, path: body.path?.split("?")[0] ?? null, sessionId: body.sessionId ?? null } });
  return json({ recorded: true }, 201);
});
