import { db } from "@/lib/db";
import { ApiError, handler, parseBody } from "@/lib/api";
import { chatRequestSchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { enforceAiLimits } from "@/lib/ai/rate-limit";
import { logAiUsage, toAiError, type AiUsage } from "@/lib/ai/common";
import { aiStream, modelLabel, requireAi, type ChatTurn, type StreamChunk } from "@/lib/ai/engine";
import { ASSISTANT_SYSTEM_PROMPT, chatContextBlock } from "@/lib/ai/prompts";
import { destinationContextForAI } from "@/lib/destinations";
import { detectLanguage } from "@/lib/ai/language";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  const body = await parseBody(req, chatRequestSchema, 40_000);
  const cfg = await requireAi(); // fail fast with 503 if not configured
  const { key } = await enforceAiLimits(req, user);

  // Build trusted history: from the DB for signed-in users, from the client (bounded) for guests.
  let conversationId: string | null = null;
  let history: { role: "user" | "assistant"; content: string }[] = [];
  const detected = detectLanguage(body.message);
  if (user) {
    if (body.conversationId) {
      const convo = await db.conversation.findFirst({ where: { id: body.conversationId, userId: user.id }, select: { id: true } });
      if (!convo) throw new ApiError(404, "NOT_FOUND", "Conversation not found");
      conversationId = convo.id;
      const msgs = await db.message.findMany({ where: { conversationId }, orderBy: { createdAt: "desc" }, take: 20, select: { role: true, content: true } });
      history = msgs.reverse();
    } else {
      const convo = await db.conversation.create({
        data: { userId: user.id, title: body.message.slice(0, 80), language: detected },
        select: { id: true },
      });
      conversationId = convo.id;
    }
    await db.message.create({ data: { conversationId, role: "user", content: body.message } });
  } else {
    history = body.history.slice(-12);
  }

  const context = await destinationContextForAI({ limit: 40 });
  const turns: ChatTurn[] = [
    { role: "user", content: chatContextBlock(context, body.language, body.itineraryContext) },
    { role: "assistant", content: "Understood. I will use the database as my primary source and follow all rules." },
    ...history.map((m) => ({ role: m.role, content: m.content.slice(0, 6000) })),
    { role: "user", content: body.message },
  ];

  const startedAt = Date.now();
  let stream: AsyncGenerator<StreamChunk>;
  const model = modelLabel(cfg);
  try {
    ({ stream } = await aiStream({ config: cfg, system: ASSISTANT_SYSTEM_PROMPT, turns, maxTokens: 2048 }));
  } catch (err) {
    const apiErr = toAiError(err);
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "CHAT", model, success: false, errorCode: apiErr.code, startedAt });
    throw apiErr;
  }

  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      let usage: AiUsage | undefined;
      let errorCode: string | undefined;
      try {
        for await (const chunk of stream) {
          if (chunk.usage) usage = chunk.usage;
          const text = chunk.text;
          if (text) {
            full += text;
            controller.enqueue(encoder.encode(text));
          }
        }
        if (!full.trim()) {
          full = "Sorry, I couldn't generate an answer for that. Could you rephrase your question?";
          controller.enqueue(encoder.encode(full));
        }
      } catch (err) {
        const apiErr = toAiError(err);
        errorCode = apiErr.code;
        controller.enqueue(encoder.encode(`\n\n⚠️ ${apiErr.message}`));
      } finally {
        controller.close();
        if (user && conversationId && full.trim()) {
          await db.message.create({ data: { conversationId, role: "assistant", content: full } }).catch((e) => logger.warn("save message failed", { e: String(e) }));
          await db.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } }).catch(() => undefined);
        }
        await logAiUsage({ userId: user?.id, clientKey: key, feature: "CHAT", model, usage, success: !errorCode, errorCode, startedAt, meta: { lang: detected } });
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
      ...(conversationId ? { "X-Conversation-Id": conversationId } : {}),
    },
  });
});
