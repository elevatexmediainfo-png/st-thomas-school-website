// Single source of truth for "may the public see this record right now?".
// Draft, unpublished, archived and not-yet-due scheduled content never reaches public pages.
import type { Prisma } from "@/generated/prisma/client";

export function liveNoticeWhere(type: "NEWS" | "NOTICE", now: Date = new Date()): Prisma.NoticeWhereInput {
  return {
    type,
    isArchived: false,
    AND: [
      { OR: [{ status: "PUBLISHED", publishDate: null }, { status: { in: ["PUBLISHED", "SCHEDULED"] }, publishDate: { lte: now } }] },
      { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    ],
  };
}

export function livePageWhere(now: Date = new Date()): Prisma.PageWhereInput {
  return { OR: [{ status: "PUBLISHED", OR: [{ publishAt: null }, { publishAt: { lte: now } }] }, { status: "SCHEDULED", publishAt: { lte: now } }] };
}

export function liveDownloadWhere(now: Date = new Date()): Prisma.DownloadWhereInput {
  return { OR: [{ status: "PUBLISHED", OR: [{ publishDate: null }, { publishDate: { lte: now } }] }, { status: "SCHEDULED", publishDate: { lte: now } }] };
}

export const publicationLabels: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  UNPUBLISHED: "Unpublished",
  SCHEDULED: "Scheduled",
  ARCHIVED: "Archived",
};

export const publicationOptions = ["DRAFT", "PUBLISHED", "SCHEDULED", "UNPUBLISHED", "ARCHIVED"] as const;
export type PublicationValue = (typeof publicationOptions)[number];

export function readPublication(value: FormDataEntryValue | null, fallback: PublicationValue = "DRAFT"): PublicationValue {
  return typeof value === "string" && (publicationOptions as readonly string[]).includes(value) ? value as PublicationValue : fallback;
}
