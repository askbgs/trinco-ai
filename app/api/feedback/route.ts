import { db } from "@/lib/db";
import { handler, json, parseBody } from "@/lib/api";
import { feedbackSchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { checkBurst, getClientKey } from "@/lib/ai/rate-limit";

export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  checkBurst(`feedback:${getClientKey(req, user)}`, 5);
  const body = await parseBody(req, feedbackSchema, 4000);
  const fb = await db.feedback.create({ data: { userId: user?.id ?? null, rating: body.rating, comment: body.comment || null, source: body.source } });
  return json({ id: fb.id }, 201);
});
