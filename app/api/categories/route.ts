import { handler, json } from "@/lib/api";
import { listCategories } from "@/lib/destinations";
import { getLocale } from "@/lib/i18n/server";

export const GET = handler(async () => json({ categories: await listCategories(await getLocale()) }));
