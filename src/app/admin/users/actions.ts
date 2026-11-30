"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AdminRole } from "@/generated/prisma/client";
import { getAdminActor, logAudit, requireAdmin, roleLabels } from "@/lib/admin-auth";
import { text } from "@/lib/form";
import { prisma } from "@/lib/prisma";

const roles = Object.keys(roleLabels) as AdminRole[];
const validPassword = (value: string) => value.length >= 12 && Buffer.byteLength(value, "utf8") <= 72;

async function activeSuperAdmins(excludeId?: string) {
  return prisma.adminUser.count({ where: { role: "SUPER_ADMIN", isActive: true, ...(excludeId ? { NOT: { id: excludeId } } : {}) } });
}

export async function createAdminUser(form: FormData) {
  const actor = await requireAdmin("users");
  const name = text(form, "name", 160);
  const email = text(form, "email", 254).toLowerCase();
  const role = text(form, "role", 40) as AdminRole;
  const password = typeof form.get("password") === "string" ? form.get("password") as string : "";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !roles.includes(role)) redirect("/admin/users?error=invalid&add=1");
  if (!validPassword(password)) redirect("/admin/users?error=password&add=1");
  if (await prisma.adminUser.count({ where: { email } })) redirect("/admin/users?error=duplicate-email&add=1");
  const user = await prisma.adminUser.create({ data: { name, email, role, passwordHash: await bcrypt.hash(password, 12), isActive: true } });
  await logAudit(actor, "create", "AdminUser", user.id, `${email} (${roleLabels[role]})`);
  revalidatePath("/admin/users");
  redirect("/admin/users?result=created");
}

export async function updateAdminUser(form: FormData) {
  const actor = await requireAdmin("users");
  const id = text(form, "id", 64);
  const role = text(form, "role", 40) as AdminRole;
  const isActive = form.get("isActive") === "on";
  const name = text(form, "name", 160);
  const user = await prisma.adminUser.findUnique({ where: { id } });
  if (!user || !roles.includes(role) || !name) redirect("/admin/users?error=invalid");
  // Never lock the school out: the last active super administrator cannot be demoted or deactivated.
  const losingSuper = user.role === "SUPER_ADMIN" && user.isActive && (role !== "SUPER_ADMIN" || !isActive);
  if (losingSuper && (await activeSuperAdmins(id)) === 0) redirect("/admin/users?error=last-admin");
  if (id === actor.id && !isActive) redirect("/admin/users?error=self");
  await prisma.adminUser.update({ where: { id }, data: { name, role, isActive } });
  await logAudit(actor, "update", "AdminUser", id, `${user.email}: ${roleLabels[role]}${isActive ? "" : ", deactivated"}`);
  revalidatePath("/admin/users");
  redirect("/admin/users?result=saved");
}

export async function resetAdminPassword(form: FormData) {
  const actor = await requireAdmin("users");
  const id = text(form, "id", 64);
  const password = typeof form.get("password") === "string" ? form.get("password") as string : "";
  if (!validPassword(password)) redirect(`/admin/users?error=password&edit=${id}`);
  const user = await prisma.adminUser.update({ where: { id }, data: { passwordHash: await bcrypt.hash(password, 12) } });
  await logAudit(actor, "reset-password", "AdminUser", id, user.email);
  redirect("/admin/users?result=saved");
}

// Any signed-in administrator can change their own password.
export async function changeOwnPassword(form: FormData) {
  const actor = await getAdminActor();
  if (!actor) redirect("/admin/login");
  const current = typeof form.get("current") === "string" ? form.get("current") as string : "";
  const next = typeof form.get("next") === "string" ? form.get("next") as string : "";
  const confirm = typeof form.get("confirm") === "string" ? form.get("confirm") as string : "";
  const user = await prisma.adminUser.findUnique({ where: { id: actor.id } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) redirect("/admin/account?error=current");
  if (!validPassword(next) || next !== confirm) redirect("/admin/account?error=password");
  await prisma.adminUser.update({ where: { id: actor.id }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  await logAudit(actor, "change-password", "AdminUser", actor.id);
  redirect("/admin/account?result=saved");
}
