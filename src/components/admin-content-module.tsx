import Link from "next/link";
import type { ReactNode } from "react";
import { AdminShell, AdminTableEmpty } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { AdminMediaField } from "@/components/admin-media-field";
import { AdminImagesField, type GalleryImage } from "@/components/admin-images-field";
import { RichTextEditor, StatusSelect, SubmitButton } from "@/components/admin-ui";
import { saveContent, deleteContent } from "@/app/admin/content-actions";
import { contentModels, type FieldDef } from "@/lib/content-models";
import { formatSchoolDate, toDateInput } from "@/lib/school-time";
import { publicationLabels } from "@/lib/visibility";

type Row = Record<string, unknown> & { id: string };

function Field({ field, record }: { field: FieldDef; record?: Row }) {
  const value = record?.[field.name];
  switch (field.type) {
    case "textarea": return <label className="admin-span-2">{field.label}<textarea name={field.name} rows={4} maxLength={field.max} required={field.required} defaultValue={(value as string) ?? ""} /></label>;
    case "richtext": return <RichTextEditor name={field.name} label={field.label} defaultValue={value as string} rows={6} />;
    case "date": return <label>{field.label}<input type="date" name={field.name} required={field.required} defaultValue={toDateInput(value as Date | null)} /></label>;
    case "number": return <label>{field.label}<input type="number" name={field.name} min={0} max={9999} defaultValue={(value as number) ?? 0} /><small>Lower numbers appear first.</small></label>;
    case "select": return <label>{field.label}<select name={field.name} defaultValue={(value as string) ?? field.options?.[0]?.[0]}>{field.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
    case "checkbox": return <label className="admin-checkboxes"><input type="checkbox" name={field.name} defaultChecked={Boolean(value)} /> {field.label}</label>;
    case "image": return <AdminMediaField label={field.label} urlName="imageUrl" keyName="imageKey" altName="imageAlt" initialUrl={record?.imageUrl as string} initialKey={record?.imageKey as string} initialAlt={record?.imageAlt as string} />;
    case "images": return <AdminImagesField name={field.name} label={field.label} initial={Array.isArray(value) ? value as GalleryImage[] : []} />;
    default: return <label>{field.label}<input name={field.name} maxLength={field.max} required={field.required} defaultValue={(value as string) ?? ""} /></label>;
  }
}

function describe(field: FieldDef | undefined, value: unknown) {
  if (value instanceof Date) return formatSchoolDate(value);
  if (field?.options) return field.options.find(([v]) => v === value)?.[1] ?? String(value ?? "");
  return String(value ?? "");
}

// Generic list + create/edit form for simple content types (see src/lib/content-models.ts).
export function AdminContentModule({ model, records, extraContent, query }: { model: string; records: Row[]; extraContent?: ReactNode; query: { q?: string; edit?: string; new?: string; result?: string; error?: string; status?: string } }) {
  const def = contentModels[model];
  const subtitleField = def.fields.find((f) => f.name === def.subtitleField);
  const dateField = def.fields.find((f) => f.type === "date");
  const term = query.q?.trim().toLowerCase();
  const visible = records.filter((record) => (!term || def.fields.some((f) => typeof record[f.name] === "string" && (record[f.name] as string).toLowerCase().includes(term))) && (!query.status || record.status === query.status));
  const editing = query.edit ? records.find((r) => r.id === query.edit) : undefined;
  const showForm = Boolean(editing || query.new);
  return <AdminShell title={def.title} description={def.description}>
    <AdminFeedback result={query.result} error={query.error} />
    {extraContent}
    <form className="admin-filter-bar" method="get">
      <label>Search<input name="q" defaultValue={query.q} /></label>
      {def.hasStatus && <label>Status<select name="status" defaultValue={query.status ?? ""}><option value="">All</option>{Object.entries(publicationLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
      <button className="button button-dark" type="submit">Filter</button>
      <Link className="button button-outline-dark" href={`/admin/${model}?new=1#content-form`}>Add new</Link>
      {def.publicPath && <Link className="admin-link-button" href={def.publicPath} target="_blank">View on website ↗</Link>}
    </form>
    {showForm && <section className="admin-card" id="content-form">
      <h2>{editing ? `Edit: ${String(editing[def.titleField] ?? "")}` : `Add to ${def.title}`}</h2>
      <form className="admin-form" action={saveContent}>
        <input type="hidden" name="model" value={model} />
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <div className="admin-form-grid">{def.fields.map((field) => <Field key={field.name} field={field} record={editing} />)}{def.hasStatus && <StatusSelect value={(editing?.status as string) ?? "PUBLISHED"} allowScheduled={false} />}</div>
        <div className="admin-form-actions"><SubmitButton>{editing ? "Save changes" : "Create"}</SubmitButton><Link className="admin-link-button" href={`/admin/${model}`}>Cancel</Link></div>
      </form>
    </section>}
    <section className="admin-card">
      <p className="admin-form-note">{visible.length} of {records.length} records</p>
      {visible.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th>{dateField && <th>{dateField.label}</th>}{def.hasStatus && <th>Status</th>}<th>Actions</th></tr></thead><tbody>{visible.map((record) => <tr key={record.id}>
        <td><strong>{String(record[def.titleField] ?? "")}</strong>{subtitleField && <small>{describe(subtitleField, record[subtitleField.name])}</small>}</td>
        {dateField && <td>{describe(dateField, record[dateField.name]) || "—"}</td>}
        {def.hasStatus && <td><span className={`admin-status-pill is-${String(record.status).toLowerCase()}`}>{publicationLabels[String(record.status)] ?? String(record.status)}</span></td>}
        <td><div className="admin-row-actions"><Link className="admin-link-button" href={`/admin/${model}?edit=${record.id}#content-form`}>Edit</Link><AdminDeleteButton action={deleteContent} model={model} id={record.id} label={`"${String(record[def.titleField] ?? "this record")}"`} /></div></td>
      </tr>)}</tbody></table></div> : <AdminTableEmpty message={records.length ? "Nothing matches your filters." : `No ${def.title.toLowerCase()} yet. Use Add new to create one.`} />}
    </section>
  </AdminShell>;
}
