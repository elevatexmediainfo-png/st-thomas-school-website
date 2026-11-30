import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { AdminDocumentField, RichTextEditor, SortableList, StatusSelect, SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { classRangeWarning } from "@/lib/admission-classes";
import { prisma } from "@/lib/prisma";
import { toDateInput } from "@/lib/school-time";
import { publicationLabels } from "@/lib/visibility";
import { deleteFaq, reorderFaqs, saveAdmissions, saveFaq } from "./actions";

const lines = (value: unknown) => Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").join("\n") : "";
const dateLines = (value: unknown) => Array.isArray(value) ? value.map((d) => d && typeof d === "object" ? `${(d as { date?: string }).date ?? ""} | ${(d as { label?: string }).label ?? ""}` : "").filter(Boolean).join("\n") : "";

export default async function AdminAdmissionsPage({ searchParams }: { searchParams: Promise<{ result?: string; error?: string; faq?: string }> }) {
  await requireAdmin("admissions");
  const query = await searchParams;
  const [settings, faqs, newEnquiries] = await Promise.all([
    prisma.admissionSetting.findUnique({ where: { id: "admissions" } }),
    prisma.admissionFaq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.enquiry.count({ where: { status: "NEW" } }),
  ]);
  const classes = Array.isArray(settings?.availableClasses) ? settings.availableClasses.filter((c): c is string => typeof c === "string") : [];
  const warning = classRangeWarning(settings?.headline, settings?.introduction, classes);
  const editingFaq = query.faq && query.faq !== "new" ? faqs.find((f) => f.id === query.faq) : undefined;
  return <AdminShell title="Admissions Page" description="Everything shown on the public Admissions page. Leave a field empty to hide it — never publish unconfirmed details.">
    <AdminFeedback result={query.result} error={query.error} />
    {warning && <p className="admin-feedback is-warning" style={{ margin: "24px auto 0", maxWidth: 1176 }}>⚠ {warning}</p>}
    <div className="admin-toolbar"><p>{settings?.isPublished ? "Admissions page is published." : "Admissions details are hidden (only the enquiry form is shown)."}</p><div className="admin-row-actions"><Link className="button button-outline-dark" href="/admin/admissions/enquiries">Enquiries{newEnquiries ? ` (${newEnquiries} new)` : ""}</Link><Link className="admin-link-button" href="/admissions" target="_blank">View page ↗</Link></div></div>
    <section className="admin-card">
      <form className="admin-form" action={saveAdmissions}>
        <div className="admin-form-grid">
          <label>Headline<input name="headline" maxLength={200} defaultValue={settings?.headline ?? ""} /></label>
          <label>Available classes (one per line)<textarea name="availableClasses" rows={5} defaultValue={lines(settings?.availableClasses)} /><small>These also appear in the enquiry form&apos;s class list.</small></label>
        </div>
        <label>Introduction<textarea name="introduction" rows={3} maxLength={3000} defaultValue={settings?.introduction ?? ""} /></label>
        <div className="admin-form-grid">
          <label>Admission period starts<input name="startDate" type="date" defaultValue={toDateInput(settings?.startDate)} /></label>
          <label>Admission period ends<input name="endDate" type="date" defaultValue={toDateInput(settings?.endDate)} /></label>
          <label>Admission process (one step per line)<textarea name="admissionProcess" rows={6} defaultValue={lines(settings?.admissionProcess)} /></label>
          <label>Required documents (one per line)<textarea name="requiredDocuments" rows={6} defaultValue={lines(settings?.requiredDocuments)} /></label>
          <label>Eligibility<textarea name="eligibility" rows={4} maxLength={3000} defaultValue={settings?.eligibility ?? ""} /></label>
          <label>Important dates (one per line: date | what happens)<textarea name="importantDates" rows={4} placeholder="15 Jan 2027 | Registration opens" defaultValue={dateLines(settings?.importantDates)} /></label>
          <label>Short instructions (one per line)<textarea name="importantInstructions" rows={4} defaultValue={lines(settings?.importantInstructions)} /></label>
          <label>Admissions office contact<textarea name="contactInformation" rows={4} maxLength={1000} defaultValue={settings?.contactInformation ?? ""} /></label>
        </div>
        <RichTextEditor name="ageCriteria" label="Age criteria" defaultValue={settings?.ageCriteria} rows={4} />
        <RichTextEditor name="applicationInstructions" label="Application instructions" defaultValue={settings?.applicationInstructions} rows={6} />
        <RichTextEditor name="guidelines" label="Admission guidelines" defaultValue={settings?.guidelines} rows={6} />
        <RichTextEditor name="feeInformation" label="Fee information (only if approved for publication)" defaultValue={settings?.feeInformation} rows={5} help="Leave empty to hide the fee section entirely." />
        <div className="admin-form-grid">
          <label>Downloadable form title<input name="formTitle" maxLength={200} defaultValue={settings?.formTitle ?? ""} placeholder="Admission form" /></label>
          <label>Form description<input name="formDescription" maxLength={1000} defaultValue={settings?.formDescription ?? ""} /></label>
        </div>
        <AdminDocumentField label="Admission form (PDF)" urlName="formUrl" keyName="formKey" initialUrl={settings?.formUrl} help="Other documents in a Downloads category containing “Admission” are also listed automatically." />
        <label className="admin-checkboxes"><input type="checkbox" name="published" defaultChecked={settings?.isPublished ?? false} /> Show these admission details on the public Admissions page</label>
        <div className="admin-form-actions"><SubmitButton>Save admissions page</SubmitButton></div>
      </form>
    </section>
    <section className="admin-card" id="faqs">
      <div className="admin-toolbar" style={{ padding: 0 }}><div><h2>Admission FAQs</h2><p className="admin-form-note">Questions and answers shown on the Admissions page.</p></div><Link className="button button-outline-dark" href="/admin/admissions?faq=new#faq-form">Add question</Link></div>
      {faqs.length > 0 && <form action={reorderFaqs}><SortableList key={faqs.map((f) => f.id).join(",")} items={faqs.map((f) => ({ id: f.id, label: f.question, meta: publicationLabels[f.status], muted: f.status !== "PUBLISHED" }))}><SubmitButton className="button button-outline-dark">Save order</SubmitButton></SortableList></form>}
      <div className="admin-row-actions">{faqs.map((f) => <span key={f.id} className="admin-row-actions"><Link className="admin-link-button" href={`/admin/admissions?faq=${f.id}#faq-form`}>Edit “{f.question.slice(0, 40)}”</Link><AdminDeleteButton action={deleteFaq} id={f.id} label="this question" /></span>)}</div>
      {(editingFaq || query.faq === "new") && <form className="admin-form" id="faq-form" action={saveFaq}>
        <input type="hidden" name="id" value={editingFaq?.id ?? ""} />
        <label>Question<input name="question" required maxLength={300} defaultValue={editingFaq?.question ?? ""} /></label>
        <RichTextEditor name="answer" label="Answer" defaultValue={editingFaq?.answer} rows={5} required />
        <div className="admin-form-grid"><StatusSelect value={editingFaq?.status ?? "PUBLISHED"} allowScheduled={false} /></div>
        <div className="admin-form-actions"><SubmitButton>Save question</SubmitButton><Link className="admin-link-button" href="/admin/admissions#faqs">Cancel</Link></div>
      </form>}
    </section>
  </AdminShell>;
}
