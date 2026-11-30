import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { plainText } from "@/lib/rich-text";
import { notFound } from "next/navigation";
import { EventDetailPage, getPublishedEvent } from "@/components/news-events-pages";

type EventRouteProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: EventRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublishedEvent(slug);
  if (!event) return { title: "Event not found", robots: { index: false } };
  return buildMetadata(`/events/${slug}`, { title: event.title, description: plainText(event.description, 160) || `${event.date} · ${event.venue}`, image: event.imageUrl });
}

export default async function EventDetailRoute({ params }: EventRouteProps) {
  const { slug } = await params;
  const event = await getPublishedEvent(slug);
  if (!event) notFound();
  return <EventDetailPage event={event} />;
}
