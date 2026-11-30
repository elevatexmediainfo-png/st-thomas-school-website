import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminMediaField } from "@/components/admin-media-field";
import { SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { updateSchoolSettings } from "./settings-actions";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ result?: string; error?: string }> }) {
  await requireAdmin("settings");
  const [query, s] = await Promise.all([searchParams, prisma.schoolSetting.findUnique({ where: { id: "school" } })]);
  return <AdminShell title="Site Settings" description="School identity, logo, header, footer and the announcement bar. Visible on every page.">
    <AdminFeedback result={query.result} error={query.error} />
    <p className="admin-form-note" style={{ margin: "16px auto 0", maxWidth: 1176, padding: "0 24px" }}>Other settings: <Link href="/admin/contact">Contact details</Link> · <Link href="/admin/school-information">About-school content</Link> · <Link href="/admin/navigation">Menus</Link> · <Link href="/admin/seo">SEO</Link> · <Link href="/admin/users">Users &amp; roles</Link></p>
    <form className="admin-form admin-card" action={updateSchoolSettings}>
      <h2>School identity</h2>
      <div className="admin-form-grid">
        <label>School name<input name="schoolName" required maxLength={160} defaultValue={s?.schoolName ?? ""} /></label>
        <label>Tagline (under the name)<input name="tagline" maxLength={160} defaultValue={s?.tagline ?? ""} /></label>
        <label>Affiliation / recognition line (top bar — only verified details)<input name="affiliationText" maxLength={200} defaultValue={s?.affiliationText ?? ""} placeholder="Leave empty if not confirmed" /></label>
      </div>
      <div className="admin-form-grid">
        <AdminMediaField label="Logo" urlName="logoUrl" keyName="logoKey" altName="logoAlt" initialUrl={s?.logoUrl} initialKey={s?.logoKey} placement="Header, footer and admin panel" recommendedDimensions="512 × 512 px" aspectRatio="1:1 (square)" guidance="Transparent PNG of the school crest. Leave empty to keep the current logo." />
        <AdminMediaField label="Favicon (browser tab icon)" urlName="faviconUrl" keyName="faviconKey" altName="faviconAlt" initialUrl={s?.faviconUrl} initialKey={s?.faviconKey} placement="Browser tab and bookmarks" recommendedDimensions="512 × 512 px" aspectRatio="1:1" guidance="Simple square icon. Leave empty to keep the current icon." />
      </div>
      <h2>Footer</h2>
      <div className="admin-form-grid">
        <label>Footer text<textarea name="footerText" rows={2} maxLength={500} defaultValue={s?.footerText ?? ""} /></label>
        <label>Copyright line<input name="copyrightText" maxLength={200} defaultValue={s?.copyrightText ?? ""} placeholder={`© ${new Date().getFullYear()} ${s?.schoolName ?? ""}`} /></label>
      </div>
      <h2>Announcement bar</h2>
      <p className="admin-form-note">A short coloured message above the header on every page, e.g. “Admissions open for 2027-28”.</p>
      <div className="admin-form-grid">
        <label>Announcement text<input name="announcementText" maxLength={300} defaultValue={s?.announcementText ?? ""} /></label>
        <label>Announcement link (optional)<input name="announcementLink" maxLength={500} placeholder="/admissions" defaultValue={s?.announcementLink ?? ""} /></label>
      </div>
      <label className="admin-checkboxes"><input type="checkbox" name="announcementEnabled" defaultChecked={s?.announcementEnabled ?? false} /> Show the announcement bar</label>
      <div className="admin-form-actions"><SubmitButton>Save settings</SubmitButton></div>
    </form>
  </AdminShell>;
}
