"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/fetcher";
import { Input, Select } from "@/components/ui/input";
import { ConfirmButton } from "@/components/ui/confirm";

type U = { id: string; name: string; email: string; role: "USER" | "ADMIN"; preferredLanguage: string; createdAt: string; _count: { itineraries: number; conversations: number } };

export function UserTable({ users, currentId }: { users: U[]; currentId: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const list = useMemo(() => users.filter((u) => !q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())), [users, q]);
  return (
    <div className="rounded-2xl bg-white shadow-soft ring-1 ring-navy/5">
      <div className="border-b border-navy/5 p-4"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email…" className="max-w-sm" aria-label="Search users" /></div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand-50 text-left text-xs uppercase tracking-wider text-navy/50">
            <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Language</th><th className="px-4 py-3">Activity</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {list.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3"><p className="font-medium">{u.name}</p><p className="text-xs text-navy/50">{u.email}</p></td>
                <td className="px-4 py-3">
                  <Select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    disabled={u.id === currentId}
                    className="h-9 w-28"
                    onChange={async (e) => {
                      try {
                        await api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { role: e.target.value } });
                        toast.success("Role updated");
                        router.refresh();
                      } catch (err) {
                        toast.error(err instanceof ClientApiError ? err.message : "Update failed");
                      }
                    }}
                  >
                    <option value="USER">User</option>
                    <option value="ADMIN">Admin</option>
                  </Select>
                </td>
                <td className="px-4 py-3 uppercase text-navy/60">{u.preferredLanguage}</td>
                <td className="px-4 py-3 text-navy/60">{u._count.itineraries} trips · {u._count.conversations} chats</td>
                <td className="px-4 py-3 text-navy/60">{u.createdAt.slice(0, 10)}</td>
                <td className="px-4 py-3 text-right">
                  {u.id !== currentId && (
                    <ConfirmButton title={`Delete ${u.email}?`} description="Their itineraries, conversations and favorites will be deleted too." onConfirm={async () => { try { await api(`/api/admin/users/${u.id}`, { method: "DELETE" }); toast.success("User deleted"); router.refresh(); } catch { toast.error("Delete failed"); } }}>
                      <button type="button" className="rounded-full p-2 text-navy/40 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${u.email}`}><Trash2 className="size-4" /></button>
                    </ConfirmButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
