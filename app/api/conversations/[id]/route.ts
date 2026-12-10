import { db } from "@/lib/db";
import { ApiError, handler, json } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const conversation = await db.conversation.findFirst({
    where: { id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" }, select: { id: true, role: true, content: true, createdAt: true } } },
  });
  if (!conversation) throw new ApiError(404, "NOT_FOUND", "Conversation not found");
  return json({ conversation });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const res = await db.conversation.deleteMany({ where: { id, userId: user.id } });
  if (res.count === 0) throw new ApiError(404, "NOT_FOUND", "Conversation not found");
  return json({ deleted: true });
});
