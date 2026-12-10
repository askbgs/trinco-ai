import { ApiError, handler, json } from "@/lib/api";
import { getDestinationBySlug } from "@/lib/destinations";
import { getLocale } from "@/lib/i18n/server";
import { isLocale } from "@/lib/i18n/config";

export const GET = handler(async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const { slug } = await ctx.params;
  const lang = new URL(req.url).searchParams.get("lang");
  const destination = await getDestinationBySlug(slug.slice(0, 120), isLocale(lang) ? lang : await getLocale());
  if (!destination) throw new ApiError(404, "NOT_FOUND", "Destination not found");
  return json({ destination });
});
