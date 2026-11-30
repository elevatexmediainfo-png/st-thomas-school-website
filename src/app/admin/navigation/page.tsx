import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { SortableList, SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { deleteNavigationItem, reorderNavigation, saveNavigationItem } from "./actions";

const locationLabels: Record<string, { label: string; help: string }> = {
  HEADER: { label: "Main menu", help: "The menu at the top of every page. A highlighted link is shown as a button." },
  TOPBAR: { label: "Top bar links", help: "Small links above the main menu." },
  FOOTER_EXPLORE: { label: "Footer — Explore", help: "First link column in the footer." },
  FOOTER_HELPFUL: { label: "Footer — Helpful links", help: "Second link column in the footer." },
  FOOTER_CONTACT: { label: "Footer — Contact", help: "Third link column in the footer." },
};

export default async function NavigationAdminPage({ searchParams }: { searchParams: Promise<{ edit?: string; add?: string; result?: string; error?: string }> }) {
  await requireAdmin("content");
  const query = await searchParams;
  const [items, pages] = await Promise.all([
    prisma.navigationItem.findMany({ orderBy: [{ location: "asc" }, { sortOrder: "asc" }] }),
    prisma.page.findMany({ select: { slug: true, title: true }, orderBy: { title: "asc" } }),
  ]);
  const editing = query.edit ? items.find((item) => item.id === query.edit) : undefined;
  const addTo = query.add && query.add in locationLabels ? query.add : undefined;

  return <AdminShell title="Navigation Menu" description="Edit the links in the main menu, top bar and footer.">
    <AdminFeedback result={query.result} error={query.error} />
    {(editing || addTo) && <section className="admin-card" id="nav-form">
      <h2>{editing ? `Edit link: ${editing.label}` : `Add a link to ${locationLabels[addTo!].label}`}</h2>
      <form className="admin-form" action={saveNavigationItem}>
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <div className="admin-form-grid">
          <label>Link text<input name="label" required maxLength={60} defaultValue={editing?.label ?? ""} /></label>
          <label>Link address<input name="href" required maxLength={500} list="nav-pages" placeholder="/about or https://…" defaultValue={editing?.href ?? ""} /></label>
          <label>Menu<select name="location" defaultValue={editing?.location ?? addTo}>{Object.entries(locationLabels).map(([value, info]) => <option key={value} value={value}>{info.label}</option>)}</select></label>
        </div>
        <datalist id="nav-pages">{["/", "/about", "/academics", "/administration", "/leadership", "/admissions", "/news", "/news/notices", "/events", "/gallery", "/achievements", "/downloads", "/contact"].map((href) => <option key={href} value={href} />)}{pages.map((page) => <option key={page.slug} value={`/pages/${page.slug}`}>{page.title}</option>)}</datalist>
        <div className="admin-checkboxes">
          <label><input type="checkbox" name="enabled" defaultChecked={editing?.enabled ?? true} /> Show this link</label>
          <label><input type="checkbox" name="isHighlighted" defaultChecked={editing?.isHighlighted ?? false} /> Highlight as a button (main menu)</label>
          <label><input type="checkbox" name="openInNewTab" defaultChecked={editing?.openInNewTab ?? false} /> Open in a new tab</label>
        </div>
        <div className="admin-form-actions"><SubmitButton>{editing ? "Save link" : "Add link"}</SubmitButton><Link className="admin-link-button" href="/admin/navigation">Cancel</Link></div>
      </form>
    </section>}

    {Object.entries(locationLabels).map(([location, info]) => {
      const list = items.filter((item) => item.location === location);
      return <section className="admin-card" key={location}>
        <div className="admin-toolbar" style={{ padding: 0 }}><div><h2>{info.label}</h2><p className="admin-form-note">{info.help}</p></div><Link className="button button-outline-dark" href={`/admin/navigation?add=${location}#nav-form`}>Add link</Link></div>
        {list.length ? <>
          <form action={reorderNavigation}><input type="hidden" name="location" value={location} /><SortableList key={list.map((i) => i.id).join(",")} items={list.map((item) => ({ id: item.id, label: item.label, meta: `${item.href}${item.enabled ? "" : " · hidden"}${item.isHighlighted ? " · button" : ""}`, muted: !item.enabled }))}><SubmitButton className="button button-outline-dark">Save order</SubmitButton></SortableList></form>
          <div className="admin-row-actions">{list.map((item) => <span key={item.id} className="admin-row-actions"><Link className="admin-link-button" href={`/admin/navigation?edit=${item.id}#nav-form`}>Edit “{item.label}”</Link><AdminDeleteButton action={deleteNavigationItem} id={item.id} label={`the "${item.label}" link`} /></span>)}</div>
        </> : <p className="admin-form-note">No links yet. This area is hidden on the website until a link is added.</p>}
      </section>;
    })}
  </AdminShell>;
}
