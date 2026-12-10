import { Star } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { Badge } from "@/components/ui/badge";
import { DeleteFeedbackButton } from "@/components/admin/delete-feedback-button";

export default async function AdminFeedback() {
  await requireAdminPage();
  const items = await db.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 500, include: { user: { select: { name: true, email: true } } } });
  const avg = items.length ? items.reduce((s, f) => s + f.rating, 0) / items.length : 0;
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Feedback</h1>
      <p className="mb-6 mt-1 text-sm text-navy/60">{items.length} responses{items.length ? ` · average ${avg.toFixed(1)} / 5` : ""}</p>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-10 text-center text-navy/50 shadow-soft">No feedback yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((f) => (
            <div key={f.id} className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
              <div className="flex shrink-0">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= f.rating ? "size-4 fill-sun text-sun" : "size-4 text-navy/15"} />)}</div>
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap text-sm">{f.comment || <span className="text-navy/40">(no comment)</span>}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-navy/50">
                  <Badge variant={f.source === "event" ? "teal" : "sand"}>{f.source}</Badge>
                  {f.user ? `${f.user.name} · ${f.user.email}` : "Anonymous"} · {f.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </p>
              </div>
              <DeleteFeedbackButton id={f.id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
