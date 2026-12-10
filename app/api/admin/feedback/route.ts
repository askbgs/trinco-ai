import { db } from "@/lib/db";
import { handler, json } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";

export const GET = handler(async () => {
  await requireAdmin();
  const feedback = await db.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 500, include: { user: { select: { name: true, email: true } } } });
  return json({ feedback });
});
