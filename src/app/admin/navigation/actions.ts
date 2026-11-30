"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { checkbox, linkOrNull, readOrder, text } from "@/lib/form";
import { prisma } from "@/lib/prisma";

const locations = ["HEADER", "TOPBAR", "FOOTER_EXPLORE", "FOOTER_HELPFUL", "FOOTER_CONTACT"] as const;
type Location = (typeof locations)[number];

function done(query: string): never {
  revalidatePath("/", "layout");
  redirect(`/admin/navigation?${query}`);
}

export async function saveNavigationItem(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const location = text(form, "location", 40) as Location;
  const label = text(form, "label", 60);
  const href = linkOrNull(form, "href");
  if (!label || !(locations as readonly string[]).includes(location)) redirect("/admin/navigation?error=required");
  if (!href.ok || !href.value) redirect(`/admin/navigation?error=invalid-link${id ? `&edit=${id}` : ""}`);
  const data = { location, label, href: href.value, openInNewTab: checkbox(form, "openInNewTab"), isHighlighted: checkbox(form, "isHighlighted"), enabled: checkbox(form, "enabled") };
  if (id) {
    await prisma.navigationItem.update({ where: { id }, data });
    await logAudit(actor, "update", "NavigationItem", id, label);
    done("result=saved");
  }
  const last = await prisma.navigationItem.aggregate({ where: { location }, _max: { sortOrder: true } });
  const created = await prisma.navigationItem.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 10 } });
  await logAudit(actor, "create", "NavigationItem", created.id, label);
  done("result=created");
}

export async function reorderNavigation(form: FormData) {
  const actor = await requireAdmin("content");
  const ids = readOrder(form);
  await prisma.$transaction(ids.map((id, index) => prisma.navigationItem.updateMany({ where: { id }, data: { sortOrder: (index + 1) * 10 } })));
  await logAudit(actor, "reorder", "NavigationItem", null, text(form, "location", 40));
  done("result=reordered");
}

export async function deleteNavigationItem(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const item = await prisma.navigationItem.findUnique({ where: { id } });
  if (!item) redirect("/admin/navigation?error=not-found");
  await prisma.navigationItem.delete({ where: { id } });
  await logAudit(actor, "delete", "NavigationItem", id, item.label);
  done("result=deleted");
}
