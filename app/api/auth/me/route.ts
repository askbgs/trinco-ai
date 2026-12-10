import { handler, json } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";

export const GET = handler(async () => json({ user: await getCurrentUser() }));
