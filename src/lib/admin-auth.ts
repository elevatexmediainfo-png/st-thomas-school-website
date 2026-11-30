import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type AdminRoleName = "SUPER_ADMIN" | "CONTENT_ADMIN" | "ADMISSION_MANAGER";

// Areas of the admin panel. Every server action and protected page names the area it touches.
export type AdminArea = "content" | "admissions" | "enquiries" | "settings" | "users" | "media";

const permissions: Record<AdminRoleName, AdminArea[]> = {
  SUPER_ADMIN: ["content", "admissions", "enquiries", "settings", "users", "media"],
  CONTENT_ADMIN: ["content", "admissions", "enquiries", "media"],
  ADMISSION_MANAGER: ["admissions", "enquiries"],
};

export const roleLabels: Record<AdminRoleName, string> = {
  SUPER_ADMIN: "Super administrator",
  CONTENT_ADMIN: "Content editor",
  ADMISSION_MANAGER: "Admission manager",
};

export function canAccess(role: string | null | undefined, area: AdminArea) {
  return Boolean(role && role in permissions && permissions[role as AdminRoleName].includes(area));
}

export type AdminActor = { id: string; name: string; email: string; role: AdminRoleName };

// Server-side authorization: re-reads the account on every call so a deactivated or
// downgraded administrator loses access immediately, not when the session expires.
export async function getAdminActor(): Promise<AdminActor | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.adminUser.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, role: true, isActive: true } });
  if (!user?.isActive) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role as AdminRoleName };
}

export async function requireAdmin(area: AdminArea = "content"): Promise<AdminActor> {
  const actor = await getAdminActor();
  if (!actor) redirect("/admin/login");
  if (!canAccess(actor.role, area)) redirect("/admin?error=forbidden");
  return actor;
}

export async function logAudit(actor: Pick<AdminActor, "id" | "email"> | null, action: string, entity: string, entityId?: string | null, summary?: string | null) {
  try {
    await prisma.auditLog.create({ data: { actorId: actor?.id ?? null, actorEmail: actor?.email ?? null, action, entity, entityId: entityId ?? null, summary: summary?.slice(0, 500) ?? null } });
  } catch {
    // Audit logging must never block the admin's change.
    console.error("Audit log write failed.");
  }
}
