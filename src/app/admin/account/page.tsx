import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { SubmitButton } from "@/components/admin-ui";
import { getAdminActor, roleLabels } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { changeOwnPassword } from "@/app/admin/users/actions";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ result?: string; error?: string }> }) {
  const actor = await getAdminActor();
  if (!actor) redirect("/admin/login");
  const query = await searchParams;
  return <AdminShell title="My Account" description={`${actor.name} · ${actor.email} · ${roleLabels[actor.role]}`}>
    {query.error === "current" ? <p className="admin-feedback is-error" role="alert">Your current password is not correct.</p> : query.error === "password" ? <p className="admin-feedback is-error" role="alert">The new password must be at least 12 characters and both entries must match.</p> : <AdminFeedback result={query.result} />}
    <section className="admin-card"><h2>Change password</h2>
      <form className="admin-form" action={changeOwnPassword}>
        <div className="admin-form-grid">
          <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
          <label>New password (12+ characters)<input name="next" type="password" required minLength={12} maxLength={72} autoComplete="new-password" /></label>
          <label>Confirm new password<input name="confirm" type="password" required minLength={12} maxLength={72} autoComplete="new-password" /></label>
        </div>
        <div className="admin-form-actions"><SubmitButton>Change password</SubmitButton></div>
      </form>
    </section>
  </AdminShell>;
}
