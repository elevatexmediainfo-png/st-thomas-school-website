import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { SubmitButton } from "@/components/admin-ui";
import { requireAdmin, roleLabels } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";
import { createAdminUser, resetAdminPassword, updateAdminUser } from "./actions";

const roleHelp: Record<string, string> = {
  SUPER_ADMIN: "Everything, including site settings, users and the activity log.",
  CONTENT_ADMIN: "All website content, media, admissions and enquiries. No users or site settings.",
  ADMISSION_MANAGER: "Only the Admissions page and admission enquiries.",
};
const extraErrors: Record<string, string> = { password: "Passwords must be at least 12 characters (and match when confirming).", "duplicate-email": "An account with that email already exists.", self: "You cannot deactivate your own account." };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ add?: string; edit?: string; result?: string; error?: string }> }) {
  const actor = await requireAdmin("users");
  const query = await searchParams;
  const users = await prisma.adminUser.findMany({ orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }], select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true } });
  const editing = query.edit ? users.find((u) => u.id === query.edit) : undefined;
  return <AdminShell title="Users & Roles" description="Who can sign in to the admin panel, and what they can change.">
    {query.error && extraErrors[query.error] ? <p className="admin-feedback is-error" role="alert">{extraErrors[query.error]}</p> : <AdminFeedback result={query.result} error={query.error} />}
    <section className="admin-card"><h2>Roles</h2><dl className="admin-detail-list">{Object.entries(roleLabels).flatMap(([role, label]) => [<dt key={`${role}-t`}>{label}</dt>, <dd key={`${role}-d`}>{roleHelp[role]}</dd>])}</dl></section>
    <section className="admin-card">
      <div className="admin-toolbar" style={{ padding: 0 }}><h2>Accounts</h2><Link className="button button-dark" href="/admin/users?add=1#user-form">Add user</Link></div>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last sign-in</th><th></th></tr></thead><tbody>{users.map((u) => <tr key={u.id}>
        <td><strong>{u.name}{u.id === actor.id ? " (you)" : ""}</strong><small>{u.email}</small></td>
        <td>{roleLabels[u.role as keyof typeof roleLabels]}</td>
        <td><span className={`admin-status-pill ${u.isActive ? "is-published" : "is-archived"}`}>{u.isActive ? "Active" : "Deactivated"}</span></td>
        <td>{u.lastLoginAt ? formatSchoolDateTime(u.lastLoginAt) : "Never"}</td>
        <td><Link className="admin-link-button" href={`/admin/users?edit=${u.id}#user-form`}>Edit</Link></td>
      </tr>)}</tbody></table></div>
      <p className="admin-form-note">Accounts are never deleted, so the activity log stays complete. Deactivate an account to remove access immediately.</p>
    </section>
    {query.add && <section className="admin-card" id="user-form"><h2>Add a user</h2>
      <form className="admin-form" action={createAdminUser}>
        <div className="admin-form-grid">
          <label>Full name<input name="name" required maxLength={160} /></label>
          <label>Email (used to sign in)<input name="email" type="email" required maxLength={254} autoComplete="off" /></label>
          <label>Role<select name="role" defaultValue="CONTENT_ADMIN">{Object.entries(roleLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Initial password (12+ characters)<input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" /><small>Share it privately; the user can change it under My Account.</small></label>
        </div>
        <div className="admin-form-actions"><SubmitButton>Create account</SubmitButton><Link className="admin-link-button" href="/admin/users">Cancel</Link></div>
      </form>
    </section>}
    {editing && <section className="admin-card" id="user-form"><h2>Edit {editing.name}</h2>
      <form className="admin-form" action={updateAdminUser}>
        <input type="hidden" name="id" value={editing.id} />
        <div className="admin-form-grid">
          <label>Full name<input name="name" required maxLength={160} defaultValue={editing.name} /></label>
          <label>Role<select name="role" defaultValue={editing.role}>{Object.entries(roleLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        <label className="admin-checkboxes"><input type="checkbox" name="isActive" defaultChecked={editing.isActive} /> Account active (can sign in)</label>
        <div className="admin-form-actions"><SubmitButton>Save</SubmitButton><Link className="admin-link-button" href="/admin/users">Cancel</Link></div>
      </form>
      <form className="admin-form" action={resetAdminPassword}>
        <input type="hidden" name="id" value={editing.id} />
        <label>Set a new password (12+ characters)<input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" /></label>
        <div className="admin-form-actions"><SubmitButton className="button button-outline-dark">Reset password</SubmitButton></div>
      </form>
    </section>}
  </AdminShell>;
}
