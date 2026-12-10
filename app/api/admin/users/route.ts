import { db } from "@/lib/db";
import { handler, json } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";

export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80);
  const users = await db.user.findMany({
    where: q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, name: true, email: true, role: true, preferredLanguage: true, createdAt: true, _count: { select: { itineraries: true, conversations: true } } },
  });
  return json({ users });
});
