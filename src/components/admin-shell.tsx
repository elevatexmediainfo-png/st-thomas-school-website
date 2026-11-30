import Link from "next/link";
import Image from "next/image";
import { AdminSignOut } from "@/components/admin-sign-out";
import { AdminNavigation } from "@/components/admin-navigation";
import { canAccess, getAdminActor, roleLabels, type AdminArea } from "@/lib/admin-auth";
import { getSiteSettings } from "@/lib/site";

const allAreas: AdminArea[] = ["content", "admissions", "enquiries", "settings", "users", "media"];

export async function AdminShell({ children, title, description }: { children: React.ReactNode; title: string; description?: string }) {
  const [actor, site] = await Promise.all([getAdminActor(), getSiteSettings()]);
  const areas = allAreas.filter((area) => canAccess(actor?.role, area));
  const logo = site.logoUrl;
  return <div className="admin-panel"><a className="skip-link" href="#admin-main">Skip to content</a><aside className="admin-sidebar"><Link className="admin-sidebar-brand" href="/admin"><Image className="brand-logo" src={logo} alt={`${site.schoolName} logo`} width={48} height={48} unoptimized={logo.startsWith("http")} /><span><strong>{site.schoolName}</strong><small>Administration</small></span></Link><AdminNavigation areas={areas} /></aside><main className="admin-main" id="admin-main"><header className="admin-main-header"><div className="admin-main-heading"><Image className="admin-header-logo" src={logo} alt="" width={54} height={54} unoptimized={logo.startsWith("http")} /><div><p className="eyebrow">Admin panel</p><h1>{title}</h1>{description && <p>{description}</p>}</div></div><div className="admin-header-actions"><div className="admin-user-info"><strong>{actor?.name || "Administrator"}</strong><span>{actor?.email}</span><small>{actor ? roleLabels[actor.role] : ""}</small></div><Link className="admin-header-home" href="/" target="_blank">View website ↗</Link><AdminSignOut /></div></header>{children}</main></div>;
}

export function AdminTableEmpty({ message }: { message: string }) {
  return <div className="admin-empty"><strong>No records yet</strong><p>{message}</p></div>;
}
