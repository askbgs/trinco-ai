"use client";

import { useEffect } from "react";

/** Anonymous page-view counter for event mode. Random per-tab id; no personal data. */
export function EventTracker() {
  useEffect(() => {
    let sid: string | null = null;
    try {
      sid = sessionStorage.getItem("trinco_sid");
      if (!sid) {
        sid = crypto.randomUUID().slice(0, 18);
        sessionStorage.setItem("trinco_sid", sid);
      }
    } catch {
      /* ignore */
    }
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "event.view", path: "/event", sessionId: sid ?? undefined }),
      keepalive: true,
    }).catch(() => undefined);
  }, []);
  return null;
}
