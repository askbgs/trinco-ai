import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { loginSchema } from "@/lib/validation/schemas";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/session";
import { checkBurst, getClientKey } from "@/lib/ai/rate-limit";
import { LOCALE_COOKIE } from "@/lib/i18n/config";

// Dummy hash so unknown emails take as long as wrong passwords (prevents user enumeration by timing).
let dummyHash: Promise<string> | null = null;

export const POST = handler(async (req: Request) => {
  checkBurst(`auth:${getClientKey(req, null)}`, 10);
  const body = await parseBody(req, loginSchema);
  const user = await db.user.findUnique({ where: { email: body.email } });
  dummyHash ??= hashPassword("not-a-real-password");
  const ok = await verifyPassword(body.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !user.passwordHash || !ok) throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  await setSessionCookie(user.id, user.role);
  (await cookies()).set(LOCALE_COOKIE, user.preferredLanguage, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, preferredLanguage: user.preferredLanguage } });
});
