import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth/guards";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return (
    <div className="container-page grid gap-8 pb-10 pt-24 lg:grid-cols-[220px_1fr]">
      <AdminNav name={admin.name} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
