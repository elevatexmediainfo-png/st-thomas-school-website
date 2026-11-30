import Link from "next/link";
import { AdminMediaField } from "@/components/admin-media-field";
import { RichTextEditor, StatusSelect, SubmitButton } from "@/components/admin-ui";
import { savePage } from "@/app/admin/pages/actions";
import { toDateTimeInput } from "@/lib/school-time";

export type PageFormValue = {
  id?: string; title?: string; slug?: string; description?: string | null; body?: string | null;
  heroImageUrl?: string | null; heroImageKey?: string | null; heroImageAlt?: string | null;
  status?: string; publishAt?: Date | null; seoTitle?: string | null; seoDescription?: string | null; ogImageUrl?: string | null; canonicalUrl?: string | null; noIndex?: boolean;
};

export function PageForm({ page }: { page: PageFormValue }) {
  return <form className="admin-form" action={savePage}>
    <input type="hidden" name="id" value={page.id ?? ""} />
    <div className="admin-form-grid">
      <label>Page title<input name="title" required maxLength={200} defaultValue={page.title ?? ""} /></label>
      <label>Web address<input name="slug" maxLength={120} pattern="[a-z0-9-]*" placeholder="school-rules" defaultValue={page.slug ?? ""} /><small>Lower-case letters, numbers and dashes. The page will be at /pages/your-address. Leave empty to create it from the title.</small></label>
    </div>
    <label>Short description (shown under the title and in search results)<textarea name="description" rows={2} maxLength={500} defaultValue={page.description ?? ""} /></label>
    <AdminMediaField label="Banner image (optional)" urlName="heroImageUrl" keyName="heroImageKey" altName="heroImageAlt" initialUrl={page.heroImageUrl} initialKey={page.heroImageKey} initialAlt={page.heroImageAlt} placement="Top of the page" recommendedDimensions="2100 × 900 px" aspectRatio="21:9" guidance="A wide photo related to the page." />
    <RichTextEditor name="body" label="Page content" defaultValue={page.body} rows={18} help="Use the toolbar for headings, lists, links, images and YouTube videos. Press Preview to see the result." />
    <details className="admin-form-disclosure"><summary>Search engine &amp; sharing settings (optional)</summary>
      <div className="admin-form-grid">
        <label>SEO title<input name="seoTitle" maxLength={70} defaultValue={page.seoTitle ?? ""} /></label>
        <label>SEO description<input name="seoDescription" maxLength={200} defaultValue={page.seoDescription ?? ""} /></label>
        <label>Social sharing image link<input name="ogImageUrl" maxLength={1000} placeholder="https://…" defaultValue={page.ogImageUrl ?? ""} /></label>
        <label>Canonical URL<input name="canonicalUrl" maxLength={1000} placeholder="https://…" defaultValue={page.canonicalUrl ?? ""} /></label>
      </div>
      <label className="admin-checkboxes"><input type="checkbox" name="noIndex" defaultChecked={page.noIndex ?? false} /> Hide this page from search engines</label>
    </details>
    <div className="admin-form-grid"><StatusSelect value={page.status === "DRAFT" || !page.status ? "PUBLISHED" : page.status} label="When I press Publish, set status to" publishAt={toDateTimeInput(page.publishAt)} /></div>
    <div className="admin-form-actions">
      <SubmitButton name="intent" value="publish">Publish</SubmitButton>
      <SubmitButton name="intent" value="draft" className="button button-outline-dark">Save draft</SubmitButton>
      {page.id && <Link className="admin-link-button" href={`/admin/pages/${page.id}/preview`} target="_blank">Preview ↗</Link>}
    </div>
    <p className="admin-form-note">Save draft keeps a published page unchanged until you press Publish.</p>
  </form>;
}
