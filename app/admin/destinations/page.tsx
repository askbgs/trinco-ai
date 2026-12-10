import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { DestinationTable } from "@/components/admin/destination-table";

export default async function AdminDestinations({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage();
  const { status } = await searchParams;
  const rows = await db.destination.findMany({
    orderBy: [{ region: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, region: true, featured: true, verificationStatus: true, imageUrl: true, updatedAt: true, category: { select: { name: true } }, _count: { select: { favorites: true, translations: true } } },
  });
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Destinations</h1>
          <p className="mt-1 text-sm text-navy/60">Manage content, images, translations, featured flags and verification status.</p>
        </div>
        <Button asChild><Link href="/admin/destinations/new"><Plus /> New destination</Link></Button>
      </div>
      <DestinationTable rows={rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }))} initialStatus={status ?? ""} />
    </div>
  );
}
