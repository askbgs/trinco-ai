"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "./dialog";
import { Button } from "./button";
import { useI18n } from "@/lib/i18n/client";

export function ConfirmButton({
  onConfirm,
  title,
  children,
  description,
  variant = "danger",
  confirmLabel,
}: {
  onConfirm: () => Promise<void> | void;
  title: string;
  description?: string;
  children: React.ReactNode;
  variant?: "danger" | "primary";
  confirmLabel?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent title={title} description={description ?? t("common.confirmDelete")}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
          <Button
            variant={variant}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel ?? t("common.delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
