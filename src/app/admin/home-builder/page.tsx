import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { SortableList, SubmitButton } from "@/components/admin-ui";
import { HomeSectionForm, type HomeSectionFormValue } from "@/components/admin-home-section-form";
import { homeSectionTypes, toSectionView } from "@/components/home-sections";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { deleteHomeSection, discardHomeDraft, reorderHomeSections, toggleHomeSection } from "./actions";

export default async function HomeBuilderPage({ searchParams }: { searchParams: Promise<{ edit?: string; new?: string; result?: string; error?: string }> }) {
  await requireAdmin("content");
  const query = await searchParams;
  const rows = await prisma.homeSection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const editing = query.edit ? rows.find((row) => row.id === query.edit) : undefined;
  const editValue: HomeSectionFormValue | undefined = editing ? (() => { const view = toSectionView(editing, true); return { ...view, imageKey: (editing.draft as { imageKey?: string } | null)?.imageKey ?? editing.imageKey, content: view.content }; })() : undefined;
  const label = (type: string) => homeSectionTypes[type]?.label ?? type;

  return <AdminShell title="Homepage Builder" description="Choose which sections appear on the homepage, in what order, and what they say.">
    <AdminFeedback result={query.result} error={query.error} />
    <div className="admin-toolbar"><p>{rows.filter((r) => r.enabled).length} of {rows.length} sections visible</p><div className="admin-row-actions"><Link className="button button-outline-dark" href="/admin/home-builder/preview" target="_blank">Preview homepage ↗</Link><Link className="button button-dark" href="/admin/home-builder?new=1#section-form">Add section</Link></div></div>

    <div className="admin-two-column">
      <section className="admin-card">
        <h2>Section order</h2>
        <p className="admin-form-note">Drag sections (or use the arrows) and press <strong>Save order</strong>. Hidden sections are greyed out.</p>
        <form action={reorderHomeSections}>
          <SortableList key={rows.map((row) => `${row.id}:${row.enabled}`).join(",")} items={rows.map((row) => ({ id: row.id, label: row.title?.replaceAll("*", "") || label(row.type), meta: `${label(row.type)}${row.enabled ? "" : " · hidden"}${row.draft ? " · unpublished changes" : ""}`, muted: !row.enabled }))}>
            <SubmitButton>Save order</SubmitButton>
          </SortableList>
        </form>
      </section>

      <section className="admin-card">
        <h2>Sections</h2>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Section</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {rows.map((row) => <tr key={row.id}>
            <td><strong>{row.title?.replaceAll("*", "") || label(row.type)}</strong><small>{label(row.type)}</small></td>
            <td><span className={`admin-status-pill ${row.enabled ? "is-published" : "is-draft"}`}>{row.enabled ? "Visible" : "Hidden"}</span>{row.draft ? <small>Draft changes</small> : null}</td>
            <td><div className="admin-row-actions"><Link className="admin-link-button" href={`/admin/home-builder?edit=${row.id}#section-form`}>Edit</Link><form action={toggleHomeSection}><input type="hidden" name="id" value={row.id} /><button className="admin-link-button" type="submit">{row.enabled ? "Hide" : "Show"}</button></form>{row.draft ? <form action={discardHomeDraft}><input type="hidden" name="id" value={row.id} /><button className="admin-link-button" type="submit">Discard draft</button></form> : null}<AdminDeleteButton action={deleteHomeSection} id={row.id} label={`the "${row.title?.replaceAll("*", "") || label(row.type)}" section`} /></div></td>
          </tr>)}
        </tbody></table></div>
      </section>
    </div>

    {(editValue || query.new) && <section className="admin-card" id="section-form">
      <h2>{editValue ? `Edit: ${editValue.title?.replaceAll("*", "") || label(editValue.type)}` : "Add a homepage section"}</h2>
      <HomeSectionForm key={editValue?.id ?? "new"} value={editValue ?? { type: "custom", enabled: true }} types={homeSectionTypes} hasDraft={Boolean(editing?.draft)} />
    </section>}
  </AdminShell>;
}
