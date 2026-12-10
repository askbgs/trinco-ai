"use client";

import type { ItineraryData, TripPreferences } from "@/types/itinerary";

const DRAFT_KEY = "trinco_itinerary_draft";
const PENDING_KEY = "trinco_pending_stops";

export type Draft = { prefs: TripPreferences; data: ItineraryData; title: string; savedId?: string | null };

export function loadDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft | null) {
  try {
    if (d) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

export function getPendingStops(): { slug: string; name: string }[] {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function addPendingStop(stop: { slug: string; name: string }) {
  const list = getPendingStops().filter((s) => s.slug !== stop.slug);
  list.push(stop);
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(-10)));
  } catch {
    /* ignore */
  }
}

export function clearPendingStops() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}
