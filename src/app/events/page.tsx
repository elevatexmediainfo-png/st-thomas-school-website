import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { EventsPage } from "@/components/news-events-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/events", { title: "Events", description: "Upcoming, ongoing and past events and the school calendar for St. Thomas English School, Ruabandha, Bhilai." });
}

type EventsSearchParams = Promise<{ q?: string | string[]; category?: string | string[]; view?: string | string[]; month?: string | string[] }>;

const firstValue = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function EventsRoute({ searchParams }: { searchParams: EventsSearchParams }) {
  const { q, category, view, month } = await searchParams;
  return <EventsPage query={firstValue(q).slice(0, 100)} category={firstValue(category).slice(0, 60)} view={firstValue(view)} month={firstValue(month).slice(0, 7)} />;
}
