import { handler, json } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminStats } from "@/lib/admin-stats";

export const GET = handler(async () => {
  await requireAdmin();
  return json(await getAdminStats());
});
