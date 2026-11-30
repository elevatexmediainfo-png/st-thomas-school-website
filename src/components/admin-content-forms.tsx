import Link from "next/link";
import { AdminMediaField } from "@/components/admin-media-field";
import { AdminDocumentField, RichTextEditor, StatusSelect, SubmitButton } from "@/components/admin-ui";
import { createEvent, createNotice, updateEvent, updateNotice } from "@/app/admin/admin-actions";
import { toDateInput, toDateTimeInput } from "@/lib/school-time";

type Notice = { id: string; type: "NEWS" | "NOTICE"; title: string; slug: string; description: string | null; content: string | null; category: string; documentUrl: string | null; documentKey?: string | null; documentName?: string | null; imageUrl: string | null; imageKey: string | null; imageAlt: string | null; status: string; isPinned: boolean; isArchived: boolean; publishDate: Date | null; expiresAt?: Date | null };
type EventRecord = { id: string; title: string; slug: string; description: string | null; eventDate: Date | null; endDate?: Date | null; eventTime: string | null; endTime?: string | null; venue: string | null; category: string; imageUrl: string | null; imageKey: string | null; imageAlt: string | null; status: string; isFeatured: boolean; publication: string };

function Field({ label, name, value, type = "text", required = false, max = 200, help }: { label: string; name: string; value?: string | null; type?: string; required?: boolean; max?: number; help?: string }) {
  return <label>{label}<input name={name} type={type} defaultValue={value ?? ""} required={required} maxLength={type === "text" ? max : undefined} />{help && <small>{help}</small>}</label>;
}

export function NoticeForm({ notice, type = notice?.type ?? "NOTICE" }: { notice?: Notice; type?: "NEWS" | "NOTICE" }) {
  const action = notice ? updateNotice : createNotice;
  const isNews = type === "NEWS";
  const basePath = isNews ? "/admin/news" : "/admin/notices";
  return <form className="admin-form" action={action}>
    <input type="hidden" name="id" value={notice?.id ?? ""} /><input type="hidden" name="contentType" value={type} />
    <div className="admin-form-grid">
      <Field label={isNews ? "News title" : "Notice title"} name="title" value={notice?.title} required />
      <Field label="Category" name="category" value={notice?.category} required max={120} help="For example: Academic, Admissions, Holiday, Examination" />
      <Field label="Web address (optional)" name="slug" value={notice?.slug} max={120} help="Created from the title if left empty." />
      <Field label="Publish date & time (IST)" name="publishDate" value={toDateTimeInput(notice?.publishDate)} type="datetime-local" help="Shown on the notice. For Scheduled items this is when it goes live." />
      <Field label="Expiry date & time (optional)" name="expiresAt" value={toDateTimeInput(notice?.expiresAt)} type="datetime-local" help="After this time it moves out of current notices automatically." />
      <StatusSelect value={notice?.status ?? "DRAFT"} allowScheduled showPublishAt={false} />
    </div>
    <label>Short summary<textarea name="description" defaultValue={notice?.description ?? ""} rows={3} maxLength={500} /></label>
    <RichTextEditor name="content" label="Full content" defaultValue={notice?.content} rows={10} />
    <AdminDocumentField label="PDF attachment (optional)" urlName="documentUrl" keyName="documentKey" fileNameName="documentName" initialUrl={notice?.documentUrl} initialKey={notice?.documentKey} initialName={notice?.documentName} />
    <AdminMediaField label={isNews ? "Cover image" : "Notice image"} urlName="imageUrl" keyName="imageKey" altName="imageAlt" initialUrl={notice?.imageUrl} initialKey={notice?.imageKey} initialAlt={notice?.imageAlt} />
    <div className="admin-checkboxes"><label><input type="checkbox" name="pinned" defaultChecked={notice?.isPinned} /> Pin as important (shown first)</label>{!isNews && <label><input type="checkbox" name="archived" defaultChecked={notice?.isArchived} /> Move to the notice archive</label>}</div>
    <p className="admin-form-note">Scheduled items use the publish date above as the go-live time.</p>
    <div className="admin-form-actions"><SubmitButton>{notice ? `Save ${isNews ? "news" : "notice"}` : `Add ${isNews ? "news" : "notice"}`}</SubmitButton><Link className="button button-outline-dark" href={basePath}>Cancel</Link></div>
  </form>;
}

export function EventForm({ event }: { event?: EventRecord }) {
  const action = event ? updateEvent : createEvent;
  return <form className="admin-form" action={action}>
    <input type="hidden" name="id" value={event?.id ?? ""} />
    <div className="admin-form-grid">
      <Field label="Event name" name="title" value={event?.title} required />
      <Field label="Category" name="category" value={event?.category} required max={120} help="For example: Sports, Cultural, Academic" />
      <Field label="Start date" name="eventDate" value={toDateInput(event?.eventDate)} type="date" />
      <Field label="End date (multi-day events)" name="endDate" value={toDateInput(event?.endDate)} type="date" />
      <Field label="Start time" name="eventTime" value={event?.eventTime} max={40} help="For example: 9:00 am" />
      <Field label="End time" name="endTime" value={event?.endTime} max={40} />
      <Field label="Venue" name="venue" value={event?.venue} />
      <Field label="Web address (optional)" name="slug" value={event?.slug} max={120} />
      <StatusSelect name="publication" value={event?.publication ?? "DRAFT"} allowScheduled={false} />
    </div>
    <p className="admin-form-note">Upcoming, ongoing and past are worked out automatically from the dates (India time). An event whose end date has passed never shows as upcoming.</p>
    <RichTextEditor name="description" label="Description" defaultValue={event?.description} rows={8} />
    <AdminMediaField label="Cover image" urlName="imageUrl" keyName="imageKey" altName="imageAlt" initialUrl={event?.imageUrl} initialKey={event?.imageKey} initialAlt={event?.imageAlt} />
    <p className="admin-form-note">Event photos: create a Gallery album and link it to this event.</p>
    <div className="admin-checkboxes"><label><input type="checkbox" name="featured" defaultChecked={event?.isFeatured} /> Featured</label></div>
    <div className="admin-form-actions"><SubmitButton>{event ? "Save event" : "Add event"}</SubmitButton><Link className="button button-outline-dark" href="/admin/events">Cancel</Link></div>
  </form>;
}

export function ContentFeedback({ status, error }: { status?: string; error?: string }) {
  const statusMessage: Record<string, string> = { created: "Content added successfully.", updated: "Changes saved successfully.", deleted: "Content deleted successfully." };
  const errorMessage: Record<string, string> = { required: "Fill in the required fields (scheduled items need a publish date).", invalid: "Check the dates (the end/expiry must be after the start) and field lengths.", "duplicate-slug": "That web address is already in use. Change the optional slug or title.", "not-found": "That record could not be found." };
  if (status && statusMessage[status]) return <p className="admin-feedback success" role="status">{statusMessage[status]}</p>;
  if (error && errorMessage[error]) return <p className="admin-feedback error" role="alert">{errorMessage[error]}</p>;
  return null;
}
