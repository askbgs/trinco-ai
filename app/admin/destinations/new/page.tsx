import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { DestinationForm } from "@/components/admin/destination-form";

export default async function NewDestination() {
  await requireAdminPage();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  return (
    <div>
      <h1 className="mb-6 font-display text-3xl font-semibold">New destination</h1>
      <DestinationForm categories={categories} />
    </div>
  );
}
