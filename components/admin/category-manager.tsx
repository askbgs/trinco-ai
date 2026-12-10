"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/fetcher";
import { slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmButton } from "@/components/ui/confirm";

type Cat = { id?: string; name: string; slug: string; description: string; nameTa: string; nameSi: string; icon: string; sortOrder: number; count?: number };
const blank: Cat = { name: "", slug: "", description: "", nameTa: "", nameSi: "", icon: "", sortOrder: 0 };

export function CategoryManager({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Cat | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!editing) return;
    setBusy(true);
    try {
      const { id, count: _c, ...body } = editing;
      void _c;
      if (id) await api(`/api/admin/categories/${id}`, { method: "PUT", json: body });
      else await api("/api/admin/categories", { method: "POST", json: body });
      toast.success("Category saved");
      setEditing(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  const row = (c: Cat) =>
    editing && editing.id === c.id ? (
      <tr key={c.id ?? "new"} className="bg-ocean-50/40">
        <td className="p-2"><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: editing.id ? editing.slug : slugify(e.target.value) })} placeholder="Name" aria-label="Name" /></td>
        <td className="p-2"><Input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="slug" aria-label="Slug" /></td>
        <td className="p-2"><Input lang="ta" value={editing.nameTa} onChange={(e) => setEditing({ ...editing, nameTa: e.target.value })} placeholder="தமிழ்" aria-label="Tamil name" /></td>
        <td className="p-2"><Input lang="si" value={editing.nameSi} onChange={(e) => setEditing({ ...editing, nameSi: e.target.value })} placeholder="සිංහල" aria-label="Sinhala name" /></td>
        <td className="p-2"><Input type="number" value={editing.sortOrder} onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })} aria-label="Sort order" className="w-20" /></td>
        <td className="p-2 text-right">
          <div className="flex justify-end gap-1">
            <Button size="sm" onClick={save} loading={busy}><Save /></Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(null)} aria-label="Cancel"><X /></Button>
          </div>
        </td>
      </tr>
    ) : (
      <tr key={c.id} className="hover:bg-sand-50/60">
        <td className="px-4 py-3 font-medium">{c.name}</td>
        <td className="px-4 py-3 text-navy/60">{c.slug}</td>
        <td className="px-4 py-3" lang="ta">{c.nameTa}</td>
        <td className="px-4 py-3" lang="si">{c.nameSi}</td>
        <td className="px-4 py-3 text-navy/60">{c.sortOrder} · {c.count ?? 0} dest.</td>
        <td className="px-4 py-3">
          <div className="flex justify-end gap-1">
            <button type="button" onClick={() => setEditing(c)} className="rounded-full p-2 text-navy/50 hover:bg-ocean-50 hover:text-ocean-600" aria-label={`Edit ${c.name}`}><Pencil className="size-4" /></button>
            <ConfirmButton title={`Delete ${c.name}?`} onConfirm={async () => { try { await api(`/api/admin/categories/${c.id}`, { method: "DELETE" }); toast.success("Deleted"); router.refresh(); } catch (err) { toast.error(err instanceof ClientApiError ? err.message : "Delete failed"); } }}>
              <button type="button" className="rounded-full p-2 text-navy/40 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${c.name}`}><Trash2 className="size-4" /></button>
            </ConfirmButton>
          </div>
        </td>
      </tr>
    );

  return (
    <div className="rounded-2xl bg-white shadow-soft ring-1 ring-navy/5">
      <div className="flex justify-end border-b border-navy/5 p-4">
        <Button onClick={() => setEditing({ ...blank, sortOrder: categories.length })} disabled={Boolean(editing && !editing.id)}><Plus /> New category</Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand-50 text-left text-xs uppercase tracking-wider text-navy/50">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Tamil</th><th className="px-4 py-3">Sinhala</th><th className="px-4 py-3">Order</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {editing && !editing.id && row(editing)}
            {categories.map(row)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
