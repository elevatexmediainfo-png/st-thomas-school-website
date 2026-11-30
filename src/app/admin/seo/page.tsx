import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { seoManagedPaths, siteBaseUrl } from "@/lib/seo";
import { savePageSeo, saveGlobalSeo } from "./actions";

export default async function SeoAdmin({ searchParams }: { searchParams: Promise<{ path?: string; result?: string; error?: string }> }) {
  await requireAdmin("content");
  const query = await searchParams;
  const [settings, entries] = await Promise.all([prisma.schoolSetting.findUnique({ where: { id: "school" } }), prisma.seoEntry.findMany()]);
  const selected = seoManagedPaths.find((item) => item.path === query.path);
  const entry = selected ? entries.find((e) => e.path === selected.path) : undefined;
  const base = siteBaseUrl(settings?.canonicalBaseUrl);
  return <AdminShell title="SEO" description="Control how the website appears in Google and when shared on WhatsApp or social media.">
    <AdminFeedback result={query.result} error={query.error} />
    <section className="admin-card">
      <h2>Website defaults</h2>
      <p className="admin-form-note">Used on every page unless a page has its own values below. News, events, albums and custom pages use their own titles automatically. The sitemap is at <a href="/sitemap.xml" target="_blank">/sitemap.xml</a>.</p>
      <form className="admin-form" action={saveGlobalSeo}>
        <div className="admin-form-grid">
          <label>Homepage title<input name="seoTitle" maxLength={70} defaultValue={settings?.seoTitle ?? ""} placeholder={settings?.schoolName ?? ""} /></label>
          <label>Website address (for search engines)<input name="canonicalBaseUrl" maxLength={200} placeholder="https://stthomasschoolbhilai.com" defaultValue={settings?.canonicalBaseUrl ?? ""} /></label>
        </div>
        <label>Default description (about 150 characters)<textarea name="seoDescription" rows={2} maxLength={200} defaultValue={settings?.seoDescription ?? ""} /></label>
        <div className="admin-form-grid">
          <label>Keywords (comma separated, optional)<input name="seoKeywords" maxLength={300} defaultValue={settings?.seoKeywords ?? ""} /></label>
          <label>Default sharing image link<input name="ogImageUrl" maxLength={1000} placeholder="https://… (copy from Media Library)" defaultValue={settings?.ogImageUrl ?? ""} /></label>
        </div>
        <label className="admin-checkboxes"><input type="checkbox" name="allowIndexing" defaultChecked={settings?.allowIndexing ?? true} /> Allow search engines to list this website (untick only for a test site)</label>
        <div className="admin-form-actions"><SubmitButton>Save defaults</SubmitButton></div>
      </form>
    </section>
    <section className="admin-card">
      <h2>Page-by-page settings</h2>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Page</th><th>Search title</th><th></th></tr></thead><tbody>{seoManagedPaths.map((item) => { const e = entries.find((x) => x.path === item.path); return <tr key={item.path}><td><strong>{item.label}</strong><small>{base}{item.path === "/" ? "" : item.path}</small></td><td>{e?.title || <small>Default</small>}{e?.noIndex && <small>Hidden from search</small>}</td><td><Link className="admin-link-button" href={`/admin/seo?path=${encodeURIComponent(item.path)}#page-seo`}>Edit</Link></td></tr>; })}</tbody></table></div>
    </section>
    {selected && <section className="admin-card" id="page-seo">
      <h2>SEO for {selected.label}</h2>
      <form className="admin-form" action={savePageSeo}>
        <input type="hidden" name="path" value={selected.path} />
        <div className="admin-form-grid">
          <label>Search title (about 60 characters)<input name="title" maxLength={70} defaultValue={entry?.title ?? ""} /></label>
          <label>Search description (about 150 characters)<input name="description" maxLength={200} defaultValue={entry?.description ?? ""} /></label>
          <label>Sharing title<input name="ogTitle" maxLength={90} defaultValue={entry?.ogTitle ?? ""} /></label>
          <label>Sharing description<input name="ogDescription" maxLength={200} defaultValue={entry?.ogDescription ?? ""} /></label>
          <label>Sharing image link<input name="ogImageUrl" maxLength={1000} defaultValue={entry?.ogImageUrl ?? ""} /></label>
          <label>Canonical URL (advanced)<input name="canonicalUrl" maxLength={1000} defaultValue={entry?.canonicalUrl ?? ""} /></label>
        </div>
        <label className="admin-checkboxes"><input type="checkbox" name="noIndex" defaultChecked={entry?.noIndex ?? false} /> Hide this page from search engines</label>
        <div className="admin-form-actions"><SubmitButton>Save</SubmitButton><Link className="admin-link-button" href="/admin/seo">Close</Link></div>
      </form>
    </section>}
  </AdminShell>;
}
