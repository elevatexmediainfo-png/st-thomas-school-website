import { AdminContentModule } from "@/components/admin-content-module";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

type Query = { q?: string; edit?: string; new?: string; result?: string; error?: string; status?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin("content");
  const [records, query] = await Promise.all([prisma.coCurricularActivity.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }), searchParams]);
  return <AdminContentModule model="co-curricular" records={records} query={query} />;
}
