import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { userRoleSchema } from "@/lib/validation/schemas";
import { logger } from "@/lib/logger";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const { role } = await parseBody(req, userRoleSchema);
  if (id === admin.id && role !== "ADMIN") throw new ApiError(400, "SELF_DEMOTE", "You can't remove your own admin role");
  const user = await db.user.update({ where: { id }, data: { role }, select: { id: true, role: true } }).catch(() => null);
  if (!user) throw new ApiError(404, "NOT_FOUND", "User not found");
  logger.info("admin.user.role", { adminId: admin.id, userId: id, role });
  return json({ user });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (id === admin.id) throw new ApiError(400, "SELF_DELETE", "You can't delete your own account here");
  const res = await db.user.deleteMany({ where: { id } });
  if (res.count === 0) throw new ApiError(404, "NOT_FOUND", "User not found");
  logger.info("admin.user.delete", { adminId: admin.id, userId: id });
  return json({ deleted: true });
});
