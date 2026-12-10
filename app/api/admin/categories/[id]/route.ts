import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { categoryInputSchema } from "@/lib/validation/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handler(async (req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, categoryInputSchema);
  const clash = await db.category.findFirst({ where: { OR: [{ slug: body.slug }, { name: body.name }], NOT: { id } }, select: { id: true } });
  if (clash) throw new ApiError(409, "DUPLICATE", "A category with this name or slug already exists");
  const category = await db.category.update({ where: { id }, data: body }).catch(() => null);
  if (!category) throw new ApiError(404, "NOT_FOUND", "Category not found");
  return json({ category });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const count = await db.destination.count({ where: { categoryId: id } });
  if (count > 0) throw new ApiError(409, "IN_USE", `Category is used by ${count} destination(s). Reassign them first.`);
  const res = await db.category.deleteMany({ where: { id } });
  if (res.count === 0) throw new ApiError(404, "NOT_FOUND", "Category not found");
  return json({ deleted: true });
});
