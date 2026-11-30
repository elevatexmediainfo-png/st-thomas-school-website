import Link from "next/link";
import { AdminDocumentField, StatusSelect, SubmitButton } from "@/components/admin-ui";
import { saveDownload } from "@/app/admin/downloads/actions";
import { toDateTimeInput } from "@/lib/school-time";

export const downloadCategoryOptions = ["Admission Forms", "Prospectus", "Academic Calendar", "Holiday List", "Fee Structure", "School Rules", "Circulars", "Forms", "Other Documents"];

type DownloadValue = { id: string; title: string; category: string; description: string | null; fileUrl: string; fileKey: string | null; fileName: string | null; status: string; publishDate: Date | null };

export function DownloadForm({ item }: { item?: DownloadValue }) {
  const known = !item || downloadCategoryOptions.includes(item.category);
  return <form className="admin-form" action={saveDownload}>
    <input type="hidden" name="id" value={item?.id ?? ""} />
    <div className="admin-form-grid">
      <label>Document title<input name="title" required maxLength={200} defaultValue={item?.title} /></label>
      <label>Category<select name="category" defaultValue={known ? item?.category ?? "Other Documents" : ""}>{downloadCategoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}<option value="">Other (type below)</option></select></label>
      <label>Other category (optional)<input name="categoryOther" maxLength={120} defaultValue={known ? "" : item?.category} /></label>
      <label>Publish date (IST)<input name="publishDate" type="datetime-local" defaultValue={toDateTimeInput(item?.publishDate)} /><small>Newest documents are listed first. Scheduled documents appear at this time.</small></label>
      <StatusSelect value={item?.status ?? "PUBLISHED"} showPublishAt={false} />
    </div>
    <label>Description<textarea name="description" rows={3} maxLength={2000} defaultValue={item?.description ?? ""} /></label>
    <AdminDocumentField label="Document (PDF)" urlName="fileUrl" keyName="fileKey" fileNameName="fileName" initialUrl={item?.fileUrl} initialKey={item?.fileKey} initialName={item?.fileName} help="Upload a PDF, or paste an https:// link. Upload a new PDF to replace the file — the old one stays in the Media Library." />
    <p className="admin-form-note">Documents in a category containing “Admission” also appear on the Admissions page.</p>
    <div className="admin-form-actions"><SubmitButton>{item ? "Save document" : "Add document"}</SubmitButton><Link className="button button-outline-dark" href="/admin/downloads">Cancel</Link></div>
  </form>;
}
