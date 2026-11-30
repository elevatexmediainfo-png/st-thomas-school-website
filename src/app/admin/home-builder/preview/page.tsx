import type { Metadata } from "next";
import { HomePage } from "@/components/home-sections";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "Homepage preview", robots: { index: false, follow: false } };

// Admin-only preview: renders the homepage with unpublished section drafts applied.
export default async function HomePreviewPage() {
  await requireAdmin("content");
  return <HomePage preview />;
}
