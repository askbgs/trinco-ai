import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { UserTable } from "@/components/admin/user-table";

export default async function AdminUsers() {
  const admin = await requireAdminPage();
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { id: true, name: true, email: true, role: true, preferredLanguage: true, createdAt: true, _count: { select: { itineraries: true, conversations: true } } },
  });
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Users</h1>
      <p className="mb-6 mt-1 text-sm text-navy/60">{users.length} registered users.</p>
      <UserTable currentId={admin.id} users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))} />
    </div>
  );
}
