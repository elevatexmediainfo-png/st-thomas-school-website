import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { RichTextEditor, SortableList, StatusSelect, SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { publicationLabels } from "@/lib/visibility";
import { deleteAcademicSection, reorderAcademicSections, saveAcademicSection } from "./actions";

const builtIn = new Set(["overview", "programs", "classes", "curriculum", "subjects", "teaching-methodology", "examination-system", "co-curricular-activities"]);
const pathFor = (key: string) => (key === "overview" ? "/academics" : key === "programs" ? "/academics (Overview page)" : `/academics/${key}`);

export default async function AcademicsAdmin({ searchParams }: { searchParams: Promise<{ edit?: string; new?: string; result?: string; error?: string }> }) {
  await requireAdmin("content");
  const query = await searchParams;
  const sections = await prisma.academicSection.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] });
  const editing = query.edit ? sections.find((s) => s.id === query.edit) : undefined;
  return <AdminShell title="Academics" description="Edit the Academics pages: overview, classes, curriculum, teaching methods, examinations, timings and any extra sections.">
    <AdminFeedback result={query.result} error={query.error} />
    <p className="admin-form-note" style={{ margin: "16px auto 0", maxWidth: 1176, padding: "0 24px" }}>Only publish information confirmed by the school (board affiliation, examination policy, timings). Subjects, calendar dates and activities have their own lists: <Link href="/admin/subjects">Subjects</Link> · <Link href="/admin/academic-calendar">Academic Calendar</Link> · <Link href="/admin/co-curricular">Co-curricular</Link>.</p>
    <div className="admin-two-column">
      <section className="admin-card">
        <h2>Page order</h2>
        <p className="admin-form-note">Controls the order of the Academics menu.</p>
        <form action={reorderAcademicSections}><SortableList key={sections.map((s) => s.id).join(",")} items={sections.map((s) => ({ id: s.id, label: s.title, meta: `${publicationLabels[s.status]} · ${pathFor(s.key)}`, muted: s.status !== "PUBLISHED" }))}><SubmitButton>Save order</SubmitButton></SortableList></form>
      </section>
      <section className="admin-card">
        <div className="admin-toolbar" style={{ padding: 0 }}><h2>Sections</h2><Link className="button button-dark" href="/admin/academics?new=1#academic-form">Add section</Link></div>
        <div className="admin-table-wrap"><table className="admin-table"><tbody>{sections.map((s) => <tr key={s.id}>
          <td><strong>{s.title}</strong><small>{pathFor(s.key)}</small></td>
          <td><span className={`admin-status-pill is-${s.status.toLowerCase()}`}>{publicationLabels[s.status]}</span></td>
          <td><div className="admin-row-actions"><Link className="admin-link-button" href={`/admin/academics?edit=${s.id}#academic-form`}>Edit</Link>{s.status === "PUBLISHED" && s.key !== "programs" && <Link className="admin-link-button" href={s.key === "overview" ? "/academics" : `/academics/${s.key}`} target="_blank">View ↗</Link>}{!builtIn.has(s.key) && <AdminDeleteButton action={deleteAcademicSection} id={s.id} label={`the "${s.title}" section`} />}</div></td>
        </tr>)}</tbody></table></div>
      </section>
    </div>
    {(editing || query.new) && <section className="admin-card" id="academic-form">
      <h2>{editing ? `Edit: ${editing.title}` : "Add an academic section"}</h2>
      <form className="admin-form" action={saveAcademicSection}>
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <div className="admin-form-grid">
          <label>Page heading<input name="title" required maxLength={200} defaultValue={editing?.title ?? ""} /></label>
          {!editing && <label>Web address<input name="key" maxLength={80} pattern="[a-z0-9-]*" placeholder="assessment" /><small>The page will be at /academics/your-address.</small></label>}
        </div>
        <label>Introduction (shown under the heading)<textarea name="summary" rows={2} maxLength={600} defaultValue={editing?.summary ?? ""} /></label>
        <RichTextEditor name="body" label="Content" defaultValue={editing?.body} rows={16} help="Tip: start a line with ### (the “Card” button) to show that part as a card, like the existing Academics pages." />
        <div className="admin-form-grid"><StatusSelect value={editing?.status ?? "DRAFT"} allowScheduled={false} /></div>
        <div className="admin-form-actions"><SubmitButton>{editing ? "Save" : "Create"}</SubmitButton><Link className="admin-link-button" href="/admin/academics">Cancel</Link></div>
      </form>
    </section>}
  </AdminShell>;
}
