import { prisma } from "@/lib/prisma";
import { getMediaStorage } from "@/lib/media-storage";

// Files recorded in the Media Library are reusable across pages, so replacing them on one
// record never deletes the file: staff remove unused files from the Media Library instead.
async function isLibraryAsset(key: string) {
	return (await prisma.mediaAsset.count({ where: { key } })) > 0;
}

export async function removeReplacedMedia(previousKey: string | null, nextKey: string | null) {
	if (!previousKey || previousKey === nextKey) return;
	const storage = getMediaStorage();
	if (!storage) return;
	try {
		if (await isLibraryAsset(previousKey) || await isMediaReferenced(previousKey)) return;
		await storage.delete(previousKey);
	} catch {
		console.error("Media provider cleanup failed; the old object may require manual cleanup.");
	}
}

// Every place a managed file can be used. Keys can be shared across modules, so never delete a file still in use.
export async function findMediaReferences(key: string): Promise<string[]> {
	// Documents are referenced by their website path (/files/<asset id>/...), images by their Cloudinary public ID.
	const document = key.startsWith("school/docs/") ? await prisma.mediaAsset.findUnique({ where: { key }, select: { id: true } }) : null;
	const publicId = document ? `files/${document.id}` : key.replace(/\.(jpg|png|webp|avif)$/i, "");
	const needle = `%/${publicId}%`;
	const ref = (keyField: string, urlField: string) => ({ OR: [{ [keyField]: key }, { [urlField]: { contains: `/${publicId}` } }] });
	const checks: [string, Promise<number>][] = [
		["Leadership profile", prisma.leadershipMember.count({ where: ref("photoKey", "photoUrl") })],
		["Faculty & staff", prisma.facultyMember.count({ where: ref("photoKey", "photoUrl") })],
		["Facility", prisma.facility.count({ where: ref("imageKey", "imageUrl") })],
		["News / notice", prisma.notice.count({ where: { OR: [{ imageKey: key }, { documentKey: key }, { imageUrl: { contains: `/${publicId}` } }, { documentUrl: { contains: `/${publicId}` } }, { content: { contains: `/${publicId}` } }] } })],
		["Event", prisma.event.count({ where: { OR: [{ imageKey: key }, { imageUrl: { contains: `/${publicId}` } }, { description: { contains: `/${publicId}` } }] } })],
		["Achievement", prisma.achievement.count({ where: ref("imageKey", "imageUrl") })],
		["Gallery photo", prisma.galleryPhoto.count({ where: ref("imageKey", "imageUrl") })],
		["Gallery cover", prisma.galleryAlbum.count({ where: ref("coverImageKey", "coverImage") })],
		["Co-curricular activity", prisma.coCurricularActivity.count({ where: ref("imageKey", "imageUrl") })],
		["Sport", prisma.sport.count({ where: ref("imageKey", "imageUrl") })],
		["Download", prisma.download.count({ where: { OR: [{ fileKey: key }, { fileUrl: { contains: `/${publicId}` } }] } })],
		["Page", prisma.page.count({ where: { OR: [{ heroImageKey: key }, { heroImageUrl: { contains: `/${publicId}` } }, { ogImageUrl: { contains: `/${publicId}` } }, { body: { contains: `/${publicId}` } }] } })],
		["Homepage section", prisma.homeSection.count({ where: { OR: [{ imageKey: key }, { imageUrl: { contains: `/${publicId}` } }] } })],
		["Academic section", prisma.academicSection.count({ where: { body: { contains: `/${publicId}` } } })],
		["SEO", prisma.seoEntry.count({ where: { ogImageUrl: { contains: `/${publicId}` } } })],
		["Admissions", prisma.admissionSetting.count({ where: { formUrl: { contains: `/${publicId}` } } })],
		["Website settings", prisma.schoolSetting.count({ where: { OR: [
			{ principalPhotoKey: key }, { heroImageKey: key }, { introImageKey: key }, { logoKey: key }, { faviconKey: key }, { ogImageKey: key },
			{ galleryImageOneKey: key }, { galleryImageTwoKey: key }, { galleryImageThreeKey: key }, { galleryImageFourKey: key }, { galleryImageFiveKey: key },
			...["principalPhotoUrl", "heroImageUrl", "introImageUrl", "logoUrl", "faviconUrl", "ogImageUrl", "galleryImageOneUrl", "galleryImageTwoUrl", "galleryImageThreeUrl", "galleryImageFourUrl", "galleryImageFiveUrl"].map((field) => ({ [field]: { contains: `/${publicId}` } })),
		] } })],
		// JSON columns (supporting photos, section drafts/items) are matched as text.
		["Facility / sport photos, homepage drafts", prisma.$queryRaw<{ n: number }[]>`SELECT (
			(SELECT count(*) FROM "Facility" WHERE "images"::text LIKE ${needle}) +
			(SELECT count(*) FROM "Sport" WHERE "images"::text LIKE ${needle}) +
			(SELECT count(*) FROM "HomeSection" WHERE "content"::text LIKE ${needle} OR "draft"::text LIKE ${needle}) +
			(SELECT count(*) FROM "Page" WHERE "draft"::text LIKE ${needle}))::int AS n`.then((rows) => rows[0]?.n ?? 0)],
	];
	const counts = await Promise.all(checks.map(([, count]) => count));
	return checks.filter((_, i) => counts[i] > 0).map(([label]) => label);
}

export async function isMediaReferenced(key: string) {
	return (await findMediaReferences(key)).length > 0;
}

// A gallery photo can also be an album cover, so only delete media that no record still references.
export async function removeUnreferencedGalleryMedia(key: string | null): Promise<"deleted" | "kept" | "failed" | "skipped"> {
	if (!key) return "skipped";
	if (await isLibraryAsset(key) || await isMediaReferenced(key)) return "kept";
	const storage = getMediaStorage();
	if (!storage) return "skipped";
	try {
		await storage.delete(key);
		return "deleted";
	} catch {
		console.error("Media provider cleanup failed; the object may require manual cleanup.");
		return "failed";
	}
}
