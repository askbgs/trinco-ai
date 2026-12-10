"use client";

import { useState } from "react";
import { MessageSquareHeart, Star } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { api, ClientApiError } from "@/lib/fetcher";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function FeedbackForm({ source = "app", onDone }: { source?: "app" | "event"; onDone?: () => void }) {
  const { t } = useI18n();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return;
    setBusy(true);
    try {
      await api("/api/feedback", { method: "POST", json: { rating, comment, source } });
      setDone(true);
      toast.success(source === "event" ? t("event.feedbackThanks") : t("feedback.thanks"));
      onDone?.();
    } catch (err) {
      toast.error(err instanceof ClientApiError && err.status === 429 ? t("common.rateLimited") : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="rounded-xl bg-teal-50 p-4 text-sm font-medium text-teal-800">{source === "event" ? t("event.feedbackThanks") : t("feedback.thanks")}</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-navy/80">{t("event.rating")}</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} / 5`} aria-pressed={rating === n} className="rounded-full p-1 transition hover:scale-110">
              <Star className={cn("size-8", n <= rating ? "fill-sun text-sun" : "text-navy/20")} />
            </button>
          ))}
        </div>
      </fieldset>
      <Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder={t("feedback.placeholder")} aria-label={t("event.comment")} />
      <Button type="submit" loading={busy} disabled={!rating}>{t("common.submit")}</Button>
    </form>
  );
}

export function FeedbackButton() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="flex items-center gap-2 hover:text-white">
          <MessageSquareHeart className="size-4" /> {t("footer.feedback")}
        </button>
      </DialogTrigger>
      <DialogContent title={t("feedback.title")}>
        <FeedbackForm onDone={() => setTimeout(() => setOpen(false), 1200)} />
      </DialogContent>
    </Dialog>
  );
}
