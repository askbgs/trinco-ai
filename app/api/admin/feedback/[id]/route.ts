import { db } from "@/lib/db";
import { ApiError, handler, json } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";

export const DELETE = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const res = await db.feedback.deleteMany({ where: { id } });
  if (res.count === 0) throw new ApiError(404, "NOT_FOUND", "Feedback not found");
  return json({ deleted: true });
});
