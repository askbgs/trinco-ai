"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { ConfirmButton } from "@/components/ui/confirm";

export function DeleteFeedbackButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <ConfirmButton title="Delete feedback?" onConfirm={async () => { try { await api(`/api/admin/feedback/${id}`, { method: "DELETE" }); toast.success("Deleted"); router.refresh(); } catch { toast.error("Delete failed"); } }}>
      <button type="button" className="rounded-full p-2 text-navy/40 hover:bg-red-50 hover:text-red-600" aria-label="Delete feedback"><Trash2 className="size-4" /></button>
    </ConfirmButton>
  );
}
