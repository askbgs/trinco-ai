import { db } from "@/lib/db";
import { handler, json } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";

export const GET = handler(async () => {
  const user = await requireUser();
  const conversations = await db.conversation.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: { id: true, title: true, language: true, updatedAt: true },
  });
  return json({ conversations });
});
