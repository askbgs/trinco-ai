import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { CategoryManager } from "@/components/admin/category-manager";

export default async function AdminCategories() {
  await requireAdminPage();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { destinations: true } } } });
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Categories</h1>
      <p className="mb-6 mt-1 text-sm text-navy/60">Names in English, Tamil and Sinhala. Categories in use cannot be deleted.</p>
      <CategoryManager categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", nameTa: c.nameTa ?? "", nameSi: c.nameSi ?? "", icon: c.icon ?? "", sortOrder: c.sortOrder, count: c._count.destinations }))} />
    </div>
  );
}
