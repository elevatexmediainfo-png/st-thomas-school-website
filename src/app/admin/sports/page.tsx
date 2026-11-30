import { AdminContentModule } from "@/components/admin-content-module";
import { PhaseTwoFeedback, SportsMessageForm } from "@/components/phase-two-management-forms";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

type Query = { q?: string; edit?: string; new?: string; result?: string; error?: string; status?: string };

export default async function AdminSportsPage({ searchParams }: { searchParams: Promise<Query> }) {
	await requireAdmin("content");
	const [records, settings, query] = await Promise.all([
		prisma.sport.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
		prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { sportsMessageAuthorName: true, sportsMessageAuthorRole: true, sportsMessage: true } }),
		searchParams,
	]);
	// The sports-message form reports through ?status / ?error; publication filtering uses ?status values like PUBLISHED.
	const messageStatus = query.status && !["DRAFT", "PUBLISHED", "UNPUBLISHED", "SCHEDULED", "ARCHIVED"].includes(query.status) ? query.status : undefined;
	return <AdminContentModule model="sports" records={records} query={{ ...query, status: messageStatus ? undefined : query.status }} extraContent={<section className="admin-message-editor"><div className="admin-section-heading"><h2>Sports Message</h2><p>Displayed on the public Sports page.</p></div><PhaseTwoFeedback status={messageStatus} error={query.error} /><SportsMessageForm settings={{ sportsMessageAuthorName: settings?.sportsMessageAuthorName ?? "", sportsMessageAuthorRole: settings?.sportsMessageAuthorRole ?? "", sportsMessage: settings?.sportsMessage ?? "" }} /></section>} />;
}
