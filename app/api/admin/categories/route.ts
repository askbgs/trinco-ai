import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { categoryInputSchema } from "@/lib/validation/schemas";

export const GET = handler(async () => {
  await requireAdmin();
  return json({ categories: await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { destinations: true } } } }) });
});

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, categoryInputSchema);
  const clash = await db.category.findFirst({ where: { OR: [{ slug: body.slug }, { name: body.name }] }, select: { id: true } });
  if (clash) throw new ApiError(409, "DUPLICATE", "A category with this name or slug already exists");
  return json({ category: await db.category.create({ data: body }) }, 201);
});
