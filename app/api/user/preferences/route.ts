import { db } from "@/lib/db";
import { handler, json, parseBody } from "@/lib/api";
import { preferencesSchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth/session";

/** Persists the preferred language for signed-in users; a no-op for guests (cookie/localStorage handle them). */
export const PUT = handler(async (req: Request) => {
  const body = await parseBody(req, preferencesSchema);
  const user = await getCurrentUser();
  if (!user) return json({ saved: false });
  await db.user.update({ where: { id: user.id }, data: { preferredLanguage: body.preferredLanguage } });
  return json({ saved: true });
});
