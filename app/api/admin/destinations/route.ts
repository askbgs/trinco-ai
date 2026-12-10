import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { destinationInputSchema } from "@/lib/validation/schemas";
import { mapsSearchUrl } from "@/lib/maps/links";
import { logger } from "@/lib/logger";

export const GET = handler(async () => {
  await requireAdmin();
  const destinations = await db.destination.findMany({
    orderBy: [{ updatedAt: "desc" }],
    include: { category: { select: { name: true } }, _count: { select: { favorites: true } } },
  });
  return json({ destinations });
});

export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const { translations, ...input } = await parseBody(req, destinationInputSchema, 100_000);
  if (await db.destination.findUnique({ where: { slug: input.slug }, select: { id: true } })) {
    throw new ApiError(409, "SLUG_TAKEN", "A destination with this slug already exists");
  }
  if (!(await db.category.findUnique({ where: { id: input.categoryId }, select: { id: true } }))) {
    throw new ApiError(400, "INVALID_CATEGORY", "Category not found");
  }
  const dest = await db.destination.create({
    data: {
      ...input,
      mapsUrl: input.mapsUrl ?? mapsSearchUrl(input.latitude, input.longitude),
      translations: { create: translations.filter((t) => t.localizedName && t.localizedDescription) },
    },
  });
  logger.info("admin.destination.create", { adminId: admin.id, destinationId: dest.id });
  return json({ destination: dest }, 201);
});
