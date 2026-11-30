"use client";

import { useState } from "react";
import { AdminMediaField } from "@/components/admin-media-field";
import { ItemsEditor, RichTextEditor, SubmitButton } from "@/components/admin-ui";
import { saveHomeSection } from "@/app/admin/home-builder/actions";

type Item = { title: string; description?: string; href?: string };
export type HomeSectionFormValue = {
  id?: string; type: string; eyebrow?: string | null; title?: string | null; description?: string | null;
  imageUrl?: string | null; imageKey?: string | null; imageAlt?: string | null; ctaLabel?: string | null; ctaHref?: string | null; enabled?: boolean;
  content?: { items?: Item[]; secondaryCtaLabel?: string; secondaryCtaHref?: string; note?: string; body?: string; useSchoolAbout?: boolean };
};

const withItems = new Set(["quick_links", "academics", "school_life", "highlights"]);
const withImage = new Set(["hero", "about", "custom"]);
const withSecondary = new Set(["hero", "admissions"]);
const withCta = new Set(["hero", "about", "principal", "academics", "school_life", "highlights", "facilities", "achievements", "notices", "events", "gallery", "admissions", "custom"]);

export function HomeSectionForm({ value, types, hasDraft }: { value: HomeSectionFormValue; types: Record<string, { label: string; help: string }>; hasDraft?: boolean }) {
  const [type, setType] = useState(value.type);
  const c = value.content ?? {};
  return <form className="admin-form" action={saveHomeSection}>
    <input type="hidden" name="id" value={value.id ?? ""} />
    {value.id ? <input type="hidden" name="type" value={type} /> : <label>Section type<select name="type" value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(types).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}</select></label>}
    <p className="admin-form-note">{types[type]?.help}</p>
    {hasDraft && <p className="admin-feedback is-warning">This section has unpublished draft changes (shown below). Use <strong>Preview</strong> to check them, then <strong>Publish</strong>.</p>}
    <div className="admin-form-grid">
      <label>Small heading (eyebrow)<input name="eyebrow" maxLength={120} defaultValue={value.eyebrow ?? ""} /></label>
      <label>Heading<input name="title" maxLength={200} defaultValue={value.title ?? ""} /><small>Wrap words in *stars* to show them in the accent style.</small></label>
    </div>
    <label>Description<textarea name="description" rows={3} maxLength={2000} defaultValue={value.description ?? ""} /></label>
    {type === "about" && <label className="admin-checkboxes"><input type="checkbox" name="useSchoolAbout" defaultChecked={c.useSchoolAbout !== false} /> Use the &ldquo;About school&rdquo; text from Website Content (untick to use the description above)</label>}
    {type === "hero" && <label>Banner note (small line at the bottom)<input name="note" maxLength={120} defaultValue={c.note ?? ""} /></label>}
    {type === "custom" && <RichTextEditor name="body" label="Section text" defaultValue={c.body} rows={8} />}
    {withItems.has(type) && <ItemsEditor name="items" defaultValue={c.items} itemLabel={type === "quick_links" ? "Link card" : "Card"} />}
    {withImage.has(type) && <AdminMediaField label={type === "hero" ? "Banner image" : "Section image"} urlName="imageUrl" keyName="imageKey" altName="imageAlt" initialUrl={value.imageUrl} initialKey={value.imageKey} initialAlt={value.imageAlt} placement={type === "hero" ? "Full-width homepage banner" : "Beside the section text"} recommendedDimensions={type === "hero" ? "1920 × 1080 px" : "1200 × 900 px"} aspectRatio={type === "hero" ? "16:9" : "4:3"} guidance={type === "hero" ? "Wide campus or student photos. Leave empty to use the Website Content hero image." : "A clear, relevant school photo."} />}
    {withCta.has(type) && <div className="admin-form-grid">
      <label>Button text<input name="ctaLabel" maxLength={80} defaultValue={value.ctaLabel ?? ""} /></label>
      <label>Button link<input name="ctaHref" maxLength={300} placeholder="/admissions" defaultValue={value.ctaHref ?? ""} /></label>
      {withSecondary.has(type) && <><label>Second button text<input name="secondaryCtaLabel" maxLength={80} defaultValue={c.secondaryCtaLabel ?? ""} /></label><label>Second button link<input name="secondaryCtaHref" maxLength={300} defaultValue={c.secondaryCtaHref ?? ""} /></label></>}
    </div>}
    <label className="admin-checkboxes"><input type="checkbox" name="enabled" defaultChecked={value.enabled ?? true} /> Show this section on the homepage</label>
    <div className="admin-form-actions">
      <SubmitButton name="intent" value="publish">Publish</SubmitButton>
      <SubmitButton name="intent" value="draft" className="button button-outline-dark">{value.id ? "Save draft" : "Save as hidden draft"}</SubmitButton>
    </div>
  </form>;
}
