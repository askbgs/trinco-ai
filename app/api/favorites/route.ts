import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { favoriteSchema } from "@/lib/validation/schemas";
import { requireUser } from "@/lib/auth/guards";

export const GET = handler(async () => {
  const user = await requireUser();
  const favorites = await db.favorite.findMany({ where: { userId: user.id }, select: { destinationId: true } });
  return json({ destinationIds: favorites.map((f) => f.destinationId) });
});

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { destinationId } = await parseBody(req, favoriteSchema);
  const dest = await db.destination.findUnique({ where: { id: destinationId }, select: { id: true } });
  if (!dest) throw new ApiError(404, "NOT_FOUND", "Destination not found");
  await db.favorite.upsert({
    where: { userId_destinationId: { userId: user.id, destinationId } },
    update: {},
    create: { userId: user.id, destinationId },
  });
  return json({ favorited: true }, 201);
});

export const DELETE = handler(async (req: Request) => {
  const user = await requireUser();
  const { destinationId } = await parseBody(req, favoriteSchema);
  await db.favorite.deleteMany({ where: { userId: user.id, destinationId } });
  return json({ favorited: false });
});
