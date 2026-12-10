import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { destinationInputSchema } from "@/lib/validation/schemas";
import { mapsSearchUrl } from "@/lib/maps/links";
import { logger } from "@/lib/logger";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const destination = await db.destination.findUnique({ where: { id }, include: { translations: true } });
  if (!destination) throw new ApiError(404, "NOT_FOUND", "Destination not found");
  return json({ destination });
});

export const PUT = handler(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const { translations, ...input } = await parseBody(req, destinationInputSchema, 100_000);
  const existing = await db.destination.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Destination not found");
  const clash = await db.destination.findFirst({ where: { slug: input.slug, NOT: { id } }, select: { id: true } });
  if (clash) throw new ApiError(409, "SLUG_TAKEN", "A destination with this slug already exists");
  const destination = await db.$transaction(async (tx) => {
    const d = await tx.destination.update({
      where: { id },
      data: { ...input, mapsUrl: input.mapsUrl ?? mapsSearchUrl(input.latitude, input.longitude) },
    });
    for (const t of translations) {
      if (!t.localizedName || !t.localizedDescription) {
        await tx.destinationTranslation.deleteMany({ where: { destinationId: id, language: t.language } });
        continue;
      }
      await tx.destinationTranslation.upsert({
        where: { destinationId_language: { destinationId: id, language: t.language } },
        update: t,
        create: { ...t, destinationId: id },
      });
    }
    return d;
  });
  logger.info("admin.destination.update", { adminId: admin.id, destinationId: id });
  return json({ destination });
});

/** PATCH supports quick toggles from the list view (featured / verification status). */
export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, destinationInputSchema.pick({ featured: true, verificationStatus: true }).partial());
  const destination = await db.destination.update({ where: { id }, data: body }).catch(() => null);
  if (!destination) throw new ApiError(404, "NOT_FOUND", "Destination not found");
  return json({ destination });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const res = await db.destination.deleteMany({ where: { id } });
  if (res.count === 0) throw new ApiError(404, "NOT_FOUND", "Destination not found");
  logger.info("admin.destination.delete", { adminId: admin.id, destinationId: id });
  return json({ deleted: true });
});
