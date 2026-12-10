import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { registerSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/session";
import { checkBurst, getClientKey } from "@/lib/ai/rate-limit";
import { getLocale } from "@/lib/i18n/server";

export const POST = handler(async (req: Request) => {
  checkBurst(`auth:${getClientKey(req, null)}`, 10);
  const body = await parseBody(req, registerSchema);
  const exists = await db.user.findUnique({ where: { email: body.email }, select: { id: true } });
  if (exists) throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
  const user = await db.user.create({
    data: { name: body.name, email: body.email, passwordHash: await hashPassword(body.password), preferredLanguage: await getLocale() },
    select: { id: true, name: true, email: true, role: true },
  });
  await setSessionCookie(user.id, user.role);
  return json({ user }, 201);
});
