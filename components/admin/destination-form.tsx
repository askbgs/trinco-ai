"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/fetcher";
import { slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { DestinationImage } from "@/components/destinations/destination-image";
import { ImageUploader } from "./image-uploader";

type Translation = { language: "ta" | "si"; localizedName: string; localizedDescription: string; localizedFullDescription: string; localizedTravelTips: string; reviewed: boolean };
export type DestinationFormValues = {
  id?: string;
  name: string; slug: string; description: string; fullDescription: string; categoryId: string; region: string; address: string;
  latitude: number; longitude: number; imageUrl: string; imageCredit: string; gallery: string[]; tags: string[]; thingsToDo: string[];
  estimatedVisitDuration: string; visitMinutes: number | null; bestSeason: string; accessibilityInfo: string; familyFriendly: boolean;
  culturalInformation: string; travelTips: string; howToGetThere: string; mapsUrl: string; featured: boolean; popularity: number;
  verificationStatus: "VERIFIED" | "PENDING_VERIFICATION" | "DRAFT"; translations: Translation[];
};

const empty: DestinationFormValues = {
  name: "", slug: "", description: "", fullDescription: "", categoryId: "", region: "Trincomalee", address: "", latitude: 8.5874, longitude: 81.2152,
  imageUrl: "", imageCredit: "", gallery: [], tags: [], thingsToDo: [], estimatedVisitDuration: "", visitMinutes: 60, bestSeason: "", accessibilityInfo: "",
  familyFriendly: true, culturalInformation: "", travelTips: "", howToGetThere: "", mapsUrl: "", featured: false, popularity: 0, verificationStatus: "PENDING_VERIFICATION",
  translations: [
    { language: "ta", localizedName: "", localizedDescription: "", localizedFullDescription: "", localizedTravelTips: "", reviewed: false },
    { language: "si", localizedName: "", localizedDescription: "", localizedFullDescription: "", localizedTravelTips: "", reviewed: false },
  ],
};

const TAGS = ["beaches", "history", "culture", "temples", "wildlife", "adventure", "food", "photography", "relaxation", "family", "nature"];

export function DestinationForm({ categories, initial }: { categories: { id: string; name: string }[]; initial?: DestinationFormValues }) {
  const router = useRouter();
  const [v, setV] = useState<DestinationFormValues>(initial ?? { ...empty, categoryId: categories[0]?.id ?? "" });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newImg, setNewImg] = useState("");
  const set = <K extends keyof DestinationFormValues>(k: K, val: DestinationFormValues[K]) => setV((p) => ({ ...p, [k]: val }));
  const setTr = (lang: "ta" | "si", patch: Partial<Translation>) => setV((p) => ({ ...p, translations: p.translations.map((t) => (t.language === lang ? { ...t, ...patch } : t)) }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = v;
      const payload = { ...body, thingsToDo: body.thingsToDo.filter(Boolean), gallery: body.gallery.filter(Boolean) };
      if (id) await api(`/api/admin/destinations/${id}`, { method: "PUT", json: payload });
      else await api("/api/admin/destinations", { method: "POST", json: payload });
      toast.success("Destination saved");
      router.push("/admin/destinations");
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError && Array.isArray(err.details)) {
        const map: Record<string, string> = {};
        for (const d of err.details as { path: string; message: string }[]) map[d.path] = d.message;
        setErrors(map);
        toast.error("Please fix the highlighted fields");
      } else toast.error(err instanceof ClientApiError ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  const field = (k: keyof DestinationFormValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} value={String(v[k] ?? "")} onChange={(e) => set(k, (props.type === "number" ? Number(e.target.value) : e.target.value) as never)} aria-invalid={Boolean(errors[k])} {...props} />
      <FieldError>{errors[k]}</FieldError>
    </div>
  );
  const area = (k: keyof DestinationFormValues, label: string, rows = 3) => (
    <div>
      <Label htmlFor={k}>{label}</Label>
      <Textarea id={k} rows={rows} value={String(v[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} aria-invalid={Boolean(errors[k])} />
      <FieldError>{errors[k]}</FieldError>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-6">
      <Section title="Basics">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" required value={v.name} onChange={(e) => setV((p) => ({ ...p, name: e.target.value, slug: p.id ? p.slug : slugify(e.target.value) }))} aria-invalid={Boolean(errors.name)} />
            <FieldError>{errors.name}</FieldError>
          </div>
          {field("slug", "Slug (URL)", { required: true, pattern: "[a-z0-9]+(-[a-z0-9]+)*" })}
          <div>
            <Label htmlFor="categoryId">Category</Label>
            <Select id="categoryId" value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          {field("region", "Region / district", { required: true })}
          <div className="md:col-span-2">{area("description", "Short description (cards, max 400 chars)", 2)}</div>
          <div className="md:col-span-2">{area("fullDescription", "Full description (blank line = new paragraph)", 6)}</div>
        </div>
      </Section>

      <Section title="Location & map">
        <div className="grid gap-4 md:grid-cols-3">
          {field("latitude", "Latitude", { type: "number", step: "0.0001", required: true })}
          {field("longitude", "Longitude", { type: "number", step: "0.0001", required: true })}
          {field("address", "Address / location")}
          <div className="md:col-span-3">{field("mapsUrl", "Google Maps URL (optional — generated from coordinates if blank)", { type: "url" })}</div>
          <div className="md:col-span-3">{area("howToGetThere", "How to get there", 2)}</div>
        </div>
      </Section>

      <Section title="Images">
        <div className="grid gap-4 md:grid-cols-[240px_1fr]">
          <div>
            <DestinationImage src={v.imageUrl || null} alt="Hero preview" seed={v.slug || "preview"} className="aspect-[4/3] w-full rounded-xl" />
            {v.imageUrl && (
              <Button size="sm" variant="ghost" className="mt-2 text-red-600" onClick={() => set("imageUrl", "")}><Trash2 /> Remove hero image</Button>
            )}
          </div>
          <div className="space-y-4">
            <div>
              <Label>Hero image</Label>
              <ImageUploader compact label={v.imageUrl ? "Replace hero image — drop or click" : "Upload hero image — drop or click to browse"} onUploaded={([url]) => set("imageUrl", url)} />
            </div>
            <details className="rounded-xl bg-sand-50 p-3 text-sm ring-1 ring-navy/5" open={Boolean(errors.imageUrl)}>
              <summary className="cursor-pointer font-medium text-navy/70">…or paste an image URL</summary>
              <div className="mt-3">{field("imageUrl", "Hero image URL (https)", { type: "url", placeholder: "https://…" })}</div>
            </details>
            {field("imageCredit", "Image credit / licence (e.g. photographer, CC BY-SA 4.0)")}
          </div>
        </div>
        <div className="mt-5">
          <Label>Gallery</Label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {v.gallery.map((g, i) => (
              <div key={g + i} className="relative">
                <DestinationImage src={g} alt={`Gallery ${i + 1}`} seed={`${v.slug}-${i}`} className="aspect-[4/3] w-full rounded-xl" />
                <button type="button" onClick={() => set("gallery", v.gallery.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-red-600 shadow" aria-label="Remove image"><Trash2 className="size-3.5" /></button>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <ImageUploader multiple label="Upload gallery images — drop or click to browse (several at once)" onUploaded={(urls) => setV((p) => ({ ...p, gallery: [...p.gallery, ...urls].slice(0, 12) }))} />
          </div>
          <p className="mt-3 text-xs font-medium text-navy/60">…or add by URL</p>
          <div className="mt-1 flex gap-2">
            <Input type="url" value={newImg} onChange={(e) => setNewImg(e.target.value)} placeholder="https://… (add gallery image URL)" aria-label="Gallery image URL" />
            <Button variant="secondary" onClick={() => { if (/^https:\/\//.test(newImg)) { set("gallery", [...v.gallery, newImg]); setNewImg(""); } else toast.error("Use an https:// image URL"); }}><ImagePlus /> Add</Button>
          </div>
          <FieldError>{errors.gallery}</FieldError>
          <p className="mt-2 text-xs text-navy/50">Up to 12 gallery images. Only upload photos you have the rights to use, and record the credit above.</p>
        </div>
      </Section>

      <Section title="Tourism information">
        <div className="grid gap-4 md:grid-cols-3">
          {field("estimatedVisitDuration", "Visit duration (label)", { placeholder: "1–2 hours" })}
          <div>
            <Label htmlFor="visitMinutes">Typical visit (minutes, used by AI)</Label>
            <Input id="visitMinutes" type="number" min={0} max={1440} value={v.visitMinutes ?? ""} onChange={(e) => set("visitMinutes", e.target.value ? Number(e.target.value) : null)} />
          </div>
          {field("popularity", "Popularity (0–1000, sort order)", { type: "number", min: 0, max: 1000 })}
          <div className="md:col-span-3">{area("bestSeason", "Best season to visit", 2)}</div>
          {area("culturalInformation", "Cultural information")}
          {area("accessibilityInfo", "Accessibility notes")}
          {area("travelTips", "Travel tips")}
        </div>
        <div className="mt-4">
          <Label>Things to do (one per line)</Label>
          <Textarea rows={4} value={v.thingsToDo.join("\n")} onChange={(e) => set("thingsToDo", e.target.value.split("\n").map((x) => x.trimStart()).slice(0, 15))} />
        </div>
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium text-navy/80">Interest tags (used for filters and AI matching)</legend>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((tag) => (
              <label key={tag} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-sand-50 px-3 py-1.5 text-sm ring-1 ring-navy/10">
                <input type="checkbox" checked={v.tags.includes(tag)} onChange={(e) => set("tags", e.target.checked ? [...v.tags, tag] : v.tags.filter((x) => x !== tag))} /> {tag}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="Publishing">
        <div className="flex flex-wrap items-center gap-6">
          <div className="w-64">
            <Label htmlFor="status">Verification status</Label>
            <Select id="status" value={v.verificationStatus} onChange={(e) => set("verificationStatus", e.target.value as DestinationFormValues["verificationStatus"])}>
              <option value="VERIFIED">Verified (reviewed by admin)</option>
              <option value="PENDING_VERIFICATION">Pending verification (public, flagged)</option>
              <option value="DRAFT">Draft (hidden from public)</option>
            </Select>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured</label>
          <label className="inline-flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={v.familyFriendly} onChange={(e) => set("familyFriendly", e.target.checked)} /> Family friendly</label>
        </div>
      </Section>

      {v.translations.map((tr) => (
        <Section key={tr.language} title={tr.language === "ta" ? "Tamil translation (தமிழ்)" : "Sinhala translation (සිංහල)"}>
          <div className="grid gap-4 md:grid-cols-2" lang={tr.language}>
            <div>
              <Label>Name</Label>
              <Input value={tr.localizedName} onChange={(e) => setTr(tr.language, { localizedName: e.target.value })} />
            </div>
            <label className="inline-flex items-center gap-2 self-end pb-3 text-sm font-medium"><input type="checkbox" checked={tr.reviewed} onChange={(e) => setTr(tr.language, { reviewed: e.target.checked })} /> Reviewed by a native speaker</label>
            <div className="md:col-span-2">
              <Label>Short description</Label>
              <Textarea rows={2} value={tr.localizedDescription} onChange={(e) => setTr(tr.language, { localizedDescription: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Full description (optional — English is shown if blank)</Label>
              <Textarea rows={4} value={tr.localizedFullDescription} onChange={(e) => setTr(tr.language, { localizedFullDescription: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Travel tips (optional)</Label>
              <Textarea rows={2} value={tr.localizedTravelTips} onChange={(e) => setTr(tr.language, { localizedTravelTips: e.target.value })} />
            </div>
          </div>
          <p className="mt-2 text-xs text-navy/50">Leave name and description blank to remove this translation.</p>
        </Section>
      ))}

      <div className="sticky bottom-4 flex justify-end gap-2 rounded-2xl bg-white/90 p-3 shadow-lift ring-1 ring-navy/5 backdrop-blur">
        <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" loading={busy}><Save /> Save destination</Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </section>
  );
}
