"use server";
import { requireAdmin as requireAdminArea } from "@/lib/admin-auth";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { $Enums } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { isSafeMediaReference } from "@/lib/media-validation";
import { removeReplacedMedia } from "@/lib/media-cleanup";
import { requireLeadershipAdmin, revalidateLeadership } from "@/lib/leadership-admin";
import { validateLeadership, type LeadershipStatus } from "@/lib/leadership-validation";
import { isTrustedMediaUrl } from "@/lib/media-storage";

async function requireAdmin() {
	await requireAdminArea("content");
}

function text(formData: FormData, name: string) {
	const value = formData.get(name);
	return typeof value === "string" ? value.trim() : "";
}

function optionalText(formData: FormData, name: string) {
	return text(formData, name) || null;
}

function statusValue(formData: FormData): $Enums.PublicationStatus {
	const value = text(formData, "status");
	if (value === "DRAFT" || value === "UNPUBLISHED") return value;
	return $Enums.PublicationStatus.PUBLISHED;
}

export async function saveFaculty(formData: FormData) {
	await requireAdmin();
	const id = text(formData, "id");
	const fullName = text(formData, "fullName");
	const designation = text(formData, "designation");
	const category = text(formData, "category");
	const photoUrl = optionalText(formData, "photoUrl");
	const photoKey = optionalText(formData, "photoKey");
	const photoAlt = optionalText(formData, "photoAlt");
	const allowedCategories = Object.values($Enums.FacultyCategory);

	if (!fullName || !designation || !allowedCategories.includes(category as $Enums.FacultyCategory)) {
		redirect(`/admin/faculty?error=required${id ? `&edit=${encodeURIComponent(id)}` : ""}`);
	}
	if (fullName.length > 160 || designation.length > 160 || (photoAlt?.length ?? 0) > 240 || !isSafeMediaReference(photoUrl, photoKey)) {
		redirect(`/admin/faculty?error=invalid${id ? `&edit=${encodeURIComponent(id)}` : ""}`);
	}

	const data = {
		fullName,
		designation,
		department: optionalText(formData, "department"),
		subject: optionalText(formData, "subject"),
		qualification: optionalText(formData, "qualification"),
		experience: optionalText(formData, "experience")?.slice(0, 120) ?? null,
		sortOrder: Math.max(0, Math.min(9999, Number.parseInt(text(formData, "sortOrder"), 10) || 0)),
		photoUrl,
		photoKey,
		photoAlt,
		category: category as $Enums.FacultyCategory,
		status: statusValue(formData),
	};

	if (id) {
		const existing = await prisma.facultyMember.findUnique({ where: { id }, select: { photoKey: true } });
		await prisma.facultyMember.update({ where: { id }, data });
		await removeReplacedMedia(existing?.photoKey ?? null, photoKey);
	} else await prisma.facultyMember.create({ data });

	revalidatePath("/admin/faculty");
	revalidatePath("/administration/faculty-staff");
	redirect(`/admin/faculty?status=${id ? "updated" : "created"}`);
}

export async function deleteFaculty(formData: FormData) {
	await requireAdmin();
	const id = text(formData, "id");
	if (id) {
		const existing = await prisma.facultyMember.findUnique({ where: { id }, select: { photoKey: true } });
		await prisma.facultyMember.delete({ where: { id } });
		await removeReplacedMedia(existing?.photoKey ?? null, null);
	}
	revalidatePath("/admin/faculty");
	revalidatePath("/administration/faculty-staff");
	redirect("/admin/faculty?status=deleted");
}

// Supporting photos: JSON [{ url, key?, alt }] from the multi-photo field; null when invalid.
function facilityImages(formData: FormData): { url: string; key?: string; alt: string }[] | null {
	try {
		const parsed: unknown = JSON.parse(text(formData, "images") || "[]");
		if (!Array.isArray(parsed)) return null;
		const images = parsed.slice(0, 30).map((raw) => {
			const item = (raw ?? {}) as Record<string, unknown>;
			const url = typeof item.url === "string" ? item.url : "";
			const key = typeof item.key === "string" && item.key ? item.key : null;
			return url && isSafeMediaReference(url, key) ? { url, ...(key ? { key } : {}), alt: typeof item.alt === "string" ? item.alt.slice(0, 240) : "" } : null;
		});
		return images.includes(null) ? null : images as { url: string; key?: string; alt: string }[];
	} catch {
		return null;
	}
}

export async function saveFacility(formData: FormData) {
	await requireAdmin();
	const id = text(formData, "id");
	const name = text(formData, "name");
	const category = text(formData, "category") || name;
	const imageUrl = optionalText(formData, "imageUrl");
	const imageKey = optionalText(formData, "imageKey");
	const imageAlt = optionalText(formData, "imageAlt");
	if (!name) redirect(`/admin/facilities?error=required${id ? `&edit=${encodeURIComponent(id)}` : ""}`);
	if (name.length > 160 || category.length > 120 || (imageAlt?.length ?? 0) > 240 || !isSafeMediaReference(imageUrl, imageKey)) {
		redirect(`/admin/facilities?error=invalid${id ? `&edit=${encodeURIComponent(id)}` : ""}`);
	}

	const images = facilityImages(formData);
	if (images === null) redirect(`/admin/facilities?error=invalid${id ? `&edit=${encodeURIComponent(id)}` : ""}`);
	const data = {
		name,
		category,
		description: optionalText(formData, "description"),
		imageUrl,
		imageKey,
		imageAlt,
		icon: optionalText(formData, "icon")?.slice(0, 8) ?? null,
		images: images ?? [],
		sortOrder: Math.max(0, Math.min(9999, Number.parseInt(text(formData, "sortOrder"), 10) || 0)),
		status: statusValue(formData),
	};

	if (id) {
		const existing = await prisma.facility.findUnique({ where: { id }, select: { imageKey: true } });
		await prisma.facility.update({ where: { id }, data });
		await removeReplacedMedia(existing?.imageKey ?? null, imageKey);
	} else await prisma.facility.create({ data });

	revalidatePath("/admin/facilities");
	revalidatePath("/academics/facilities");
	redirect(`/admin/facilities?status=${id ? "updated" : "created"}`);
}

export async function deleteFacility(formData: FormData) {
	await requireAdmin();
	const id = text(formData, "id");
	if (id) {
		const existing = await prisma.facility.findUnique({ where: { id }, select: { imageKey: true } });
		await prisma.facility.delete({ where: { id } });
		await removeReplacedMedia(existing?.imageKey ?? null, null);
	}
	revalidatePath("/admin/facilities");
	revalidatePath("/academics/facilities");
	redirect("/admin/facilities?status=deleted");
}

export async function updatePrincipal(formData: FormData) {
	await requireLeadershipAdmin();
	const principalName = text(formData, "principalName");
	const principalDesignation = text(formData, "principalDesignation");
	const principalMessage = text(formData, "principalMessage");
	const previous = await prisma.schoolSetting.findUnique({ where: { id: "school" } });
	const principalPhotoUrl = formData.has("principalPhotoUrl") ? optionalText(formData, "principalPhotoUrl") : (previous?.principalPhotoUrl ?? null);
	const principalPhotoKey = formData.has("principalPhotoKey") ? optionalText(formData, "principalPhotoKey") : (previous?.principalPhotoKey ?? null);
	const principalPhotoAlt = formData.has("principalPhotoAlt") ? optionalText(formData, "principalPhotoAlt") : (previous?.principalPhotoAlt ?? null);
	const principalSummary = optionalText(formData, "principalSummary");
	const principalDeskTitle = optionalText(formData, "principalDeskTitle");
	const principalStatus = text(formData, "principalStatus");
	const principalSortOrder = text(formData, "principalSortOrder");
	const invalid = validateLeadership({ fullName: principalName, designation: principalDesignation, message: principalMessage, summary: principalSummary ?? "", status: principalStatus, sortOrder: principalSortOrder, photoAlt: principalPhotoAlt ?? "" });
	// Existing references stay compatible; newly assigned managed keys must match their URL.
	const unchangedMedia = principalPhotoKey === previous?.principalPhotoKey && principalPhotoUrl === previous?.principalPhotoUrl;
	if (invalid || (principalDeskTitle?.length ?? 0) > 160 || !isSafeMediaReference(principalPhotoUrl, principalPhotoKey) || (!unchangedMedia && principalPhotoKey && !isTrustedMediaUrl(principalPhotoUrl!, principalPhotoKey))) {
		redirect("/admin/principal?error=invalid");
	}
	const data = { principalName, principalDesignation, principalMessage, principalPhotoUrl, principalPhotoKey, principalPhotoAlt, principalSummary, principalDeskTitle, principalStatus: principalStatus as LeadershipStatus, principalSortOrder: Number(principalSortOrder), principalProfileUpdatedAt: new Date() };
	const version = text(formData, "version");
	if (previous) {
		if (!version || version === "new" || Number.isNaN(Date.parse(version))) redirect("/admin/principal?error=conflict");
		const result = await prisma.schoolSetting.updateMany({ where: { id: "school", updatedAt: new Date(version) }, data });
		if (!result.count) redirect("/admin/principal?error=conflict");
	} else {
		if (version !== "new") redirect("/admin/principal?error=conflict");
		try { await prisma.schoolSetting.create({ data: { id: "school", ...data } }); }
		catch (error) { if (typeof error === "object" && error && "code" in error && error.code === "P2002") redirect("/admin/principal?error=conflict"); throw error; }
	}
	await removeReplacedMedia(previous?.principalPhotoKey ?? null, principalPhotoKey);
	revalidateLeadership();
	redirect("/admin/principal?status=saved");
}

export async function updateSportsMessage(formData: FormData) {
	await requireAdmin();
	const sportsMessageAuthorName = text(formData, "sportsMessageAuthorName");
	const sportsMessageAuthorRole = optionalText(formData, "sportsMessageAuthorRole");
	const sportsMessage = text(formData, "sportsMessage");
	if (!sportsMessageAuthorName || !sportsMessage) redirect("/admin/sports?error=required");
	if (sportsMessageAuthorName.length > 160 || (sportsMessageAuthorRole?.length ?? 0) > 160 || sportsMessage.length > 12000) {
		redirect("/admin/sports?error=invalid");
	}

	await prisma.schoolSetting.upsert({
		where: { id: "school" },
		create: { id: "school", sportsMessageAuthorName, sportsMessageAuthorRole, sportsMessage },
		update: { sportsMessageAuthorName, sportsMessageAuthorRole, sportsMessage },
	});
	revalidatePath("/academics/sports");
	redirect("/admin/sports?status=message-saved");
}
