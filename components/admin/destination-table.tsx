"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, ImageOff, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { Input, Select } from "@/components/ui/input";
import { ConfirmButton } from "@/components/ui/confirm";
import { cn } from "@/lib/utils";

type Row = {
  id: string; name: string; slug: string; region: string; featured: boolean; verificationStatus: "VERIFIED" | "PENDING_VERIFICATION" | "DRAFT";
  imageUrl: string | null; updatedAt: string; category: { name: string }; _count: { favorites: number; translations: number };
};

const statusStyle = { VERIFIED: "bg-emerald-50 text-emerald-700", PENDING_VERIFICATION: "bg-amber-50 text-amber-800", DRAFT: "bg-navy/5 text-navy/60" };

export function DestinationTable({ rows, initialStatus }: { rows: Row[]; initialStatus: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const list = useMemo(() => rows.filter((r) => (!status || r.verificationStatus === status) && (!q || `${r.name} ${r.slug} ${r.region}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, status]);

  async function patch(id: string, body: Partial<Pick<Row, "featured" | "verificationStatus">>) {
    try {
      await api(`/api/admin/destinations/${id}`, { method: "PATCH", json: body });
      toast.success("Updated");
      router.refresh();
    } catch {
      toast.error("Update failed");
    }
  }

  return (
    <div className="rounded-2xl bg-white shadow-soft ring-1 ring-navy/5">
      <div className="flex flex-wrap gap-3 border-b border-navy/5 p-4">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="max-w-xs" aria-label="Search destinations" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-56" aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="VERIFIED">Verified</option>
          <option value="PENDING_VERIFICATION">Pending verification</option>
          <option value="DRAFT">Draft (hidden)</option>
        </Select>
        <span className="ml-auto self-center text-sm text-navy/50">{list.length} of {rows.length}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand-50 text-left text-xs uppercase tracking-wider text-navy/50">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-center">Featured</th>
              <th className="px-4 py-3 text-center">Info</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {list.map((r) => (
              <tr key={r.id} className="hover:bg-sand-50/60">
                <td className="px-4 py-3">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-navy/45">{r.region} · /{r.slug}</p>
                </td>
                <td className="px-4 py-3 text-navy/70">{r.category.name}</td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Status for ${r.name}`}
                    value={r.verificationStatus}
                    onChange={(e) => patch(r.id, { verificationStatus: e.target.value as Row["verificationStatus"] })}
                    className={cn("rounded-full px-2.5 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ocean-500", statusStyle[r.verificationStatus])}
                  >
                    <option value="VERIFIED">Verified</option>
                    <option value="PENDING_VERIFICATION">Pending</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-center">
                  <button type="button" onClick={() => patch(r.id, { featured: !r.featured })} aria-pressed={r.featured} aria-label={`Toggle featured for ${r.name}`} className="rounded-full p-1.5 hover:bg-navy/5">
                    <Star className={cn("size-5", r.featured ? "fill-sun text-sun" : "text-navy/25")} />
                  </button>
                </td>
                <td className="px-4 py-3 text-center text-xs text-navy/50">
                  <span title="Translations">{r._count.translations} tr</span> · <span title="Favorites">♥ {r._count.favorites}</span>
                  {!r.imageUrl && <ImageOff className="ml-1 inline size-3.5 text-amber-600" aria-label="No photo" />}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    {r.verificationStatus !== "DRAFT" && (
                      <Link href={`/destinations/${r.slug}`} target="_blank" className="rounded-full p-2 text-navy/50 hover:bg-navy/5" aria-label="View"><ExternalLink className="size-4" /></Link>
                    )}
                    <Link href={`/admin/destinations/${r.id}`} className="rounded-full p-2 text-navy/50 hover:bg-ocean-50 hover:text-ocean-600" aria-label="Edit"><Pencil className="size-4" /></Link>
                    <ConfirmButton
                      title={`Delete ${r.name}?`}
                      onConfirm={async () => {
                        try {
                          await api(`/api/admin/destinations/${r.id}`, { method: "DELETE" });
                          toast.success("Deleted");
                          router.refresh();
                        } catch {
                          toast.error("Delete failed");
                        }
                      }}
                    >
                      <button type="button" className="rounded-full p-2 text-navy/40 hover:bg-red-50 hover:text-red-600" aria-label="Delete"><Trash2 className="size-4" /></button>
                    </ConfirmButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
