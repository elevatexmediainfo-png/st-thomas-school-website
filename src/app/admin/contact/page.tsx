import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { saveContactDetails } from "./actions";

export default async function AdminContactPage({ searchParams }: { searchParams: Promise<{ result?: string; error?: string }> }) {
  await requireAdmin("content");
  const [query, s] = await Promise.all([searchParams, prisma.schoolSetting.findUnique({ where: { id: "school" } })]);
  return <AdminShell title="Contact Details" description="One place for the address, phone, email and links. They update the header, footer, contact page and homepage together.">
    <AdminFeedback result={query.result} error={query.error} />
    <form className="admin-form admin-card" action={saveContactDetails}>
      <h2>School office</h2>
      <div className="admin-form-grid">
        <label>Address<textarea name="address" rows={3} maxLength={300} defaultValue={s?.address ?? ""} /></label>
        <label>Office timings<textarea name="officeTimings" rows={3} maxLength={300} defaultValue={s?.officeTimings ?? ""} placeholder="Mon–Sat, 8:00 am – 2:00 pm" /></label>
        <label>Phone<input name="phone" maxLength={40} defaultValue={s?.phone ?? ""} /></label>
        <label>Email<input name="email" type="email" maxLength={254} defaultValue={s?.email ?? ""} /></label>
        <label>WhatsApp number (optional)<input name="whatsappNumber" maxLength={20} defaultValue={s?.whatsappNumber ?? ""} placeholder="+91…" /></label>
        <label>School website<input name="websiteUrl" maxLength={500} defaultValue={s?.websiteUrl ?? ""} /></label>
      </div>
      <label>Contact page introduction<textarea name="contactDescription" rows={3} maxLength={2000} defaultValue={s?.contactDescription ?? ""} /></label>
      <h2>Map</h2>
      <div className="admin-form-grid">
        <label>Google Maps link (opens in Maps)<input name="mapLink" maxLength={1000} defaultValue={s?.mapLink ?? ""} /></label>
        <label>Google Maps embed link (optional)<input name="mapEmbedUrl" maxLength={2000} defaultValue={s?.mapEmbedUrl ?? ""} placeholder="https://www.google.com/maps/embed?pb=…" /><small>In Google Maps: Share → Embed a map → copy only the address inside src=&quot;…&quot;.</small></label>
        <label>Latitude (optional)<input name="mapLatitude" maxLength={20} defaultValue={s?.mapLatitude?.toString() ?? ""} /></label>
        <label>Longitude (optional)<input name="mapLongitude" maxLength={20} defaultValue={s?.mapLongitude?.toString() ?? ""} /></label>
      </div>
      <h2>Social media</h2>
      <p className="admin-form-note">Icons appear in the footer only for links you fill in.</p>
      <div className="admin-form-grid">
        <label>Facebook<input name="facebookUrl" maxLength={500} defaultValue={s?.facebookUrl ?? ""} /></label>
        <label>Instagram<input name="instagramUrl" maxLength={500} defaultValue={s?.instagramUrl ?? ""} /></label>
        <label>YouTube<input name="youtubeUrl" maxLength={500} defaultValue={s?.youtubeUrl ?? ""} /></label>
      </div>
      <div className="admin-form-actions"><SubmitButton>Save contact details</SubmitButton></div>
    </form>
  </AdminShell>;
}
