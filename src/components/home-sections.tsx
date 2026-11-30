import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getSiteSettings, telHref } from "@/lib/site";
import { getPublishedLeadership } from "@/lib/leadership";
import { LeadershipPreview } from "@/components/leadership-profiles";
import { SiteHeader } from "@/components/site-header";
import { SCHOOL_TIME_ZONE, groupEventsBySchedule, listUpcomingEvents } from "@/lib/event-schedule";
import { liveNoticeWhere } from "@/lib/visibility";
import { formatSchoolDate } from "@/lib/school-time";
import { RichText } from "@/lib/rich-text";
import { cdnImage } from "@/lib/image";

// ---------------------------------------------------------------------------
// Homepage section model (HomeSection rows). Draft edits live in `draft` until published.
// ---------------------------------------------------------------------------

export type SectionItem = { title: string; description?: string; href?: string };
export type SectionContent = { items?: SectionItem[]; secondaryCtaLabel?: string; secondaryCtaHref?: string; note?: string; useSchoolAbout?: boolean; body?: string; limit?: number };

export type HomeSectionView = {
  id: string; type: string; eyebrow: string | null; title: string | null; description: string | null;
  content: SectionContent; imageUrl: string | null; imageAlt: string | null; ctaLabel: string | null; ctaHref: string | null; enabled: boolean;
};

export const homeSectionTypes: Record<string, { label: string; help: string }> = {
  hero: { label: "Hero banner", help: "Large banner at the top of the homepage. Uses the uploaded image, or the Website Content hero image." },
  quick_links: { label: "Quick links", help: "Short link cards below the banner. Add one item per card." },
  about: { label: "About school / welcome", help: "School introduction. Uses the About text from Website Content unless you write custom text." },
  principal: { label: "Principal's message", help: "Shows the published Principal profile and message." },
  leadership: { label: "Leadership & management", help: "Shows up to three published leadership profiles." },
  highlights: { label: "School highlights", help: "Cards with short highlights. Add one item per card." },
  academics: { label: "Academic overview", help: "Cards for the stages of learning. Add one item per card." },
  school_life: { label: "School life", help: "Feature cards about school life. Add one item per card." },
  facilities: { label: "Facilities", help: "Shows published facilities." },
  achievements: { label: "Achievements", help: "Shows the latest published achievements." },
  notices: { label: "Latest news & notices", help: "Shows the latest live notices." },
  events: { label: "Upcoming events", help: "Shows the next upcoming published events." },
  gallery: { label: "Photo gallery", help: "Five photos: Website Content gallery images first, then the newest published album photos." },
  admissions: { label: "Admission call-to-action", help: "Admissions summary and buttons. Uses published Admissions information." },
  contact: { label: "Contact information", help: "Address, phone, email and map from Contact settings." },
  custom: { label: "Custom text section", help: "Your own heading, formatted text, image and button." },
};

function asContent(value: unknown): SectionContent {
  return value && typeof value === "object" && !Array.isArray(value) ? value as SectionContent : {};
}

type HomeSectionRow = Awaited<ReturnType<typeof prisma.homeSection.findMany>>[number];

export function toSectionView(row: HomeSectionRow, useDraft: boolean): HomeSectionView {
  const draft = useDraft && row.draft && typeof row.draft === "object" ? row.draft as Partial<HomeSectionView> : null;
  const pick = <K extends keyof HomeSectionView>(key: K, live: HomeSectionView[K]) => (draft && key in draft ? draft[key] as HomeSectionView[K] : live);
  return {
    id: row.id, type: row.type,
    eyebrow: pick("eyebrow", row.eyebrow), title: pick("title", row.title), description: pick("description", row.description),
    content: asContent(pick("content", asContent(row.content))), imageUrl: pick("imageUrl", row.imageUrl), imageAlt: pick("imageAlt", row.imageAlt),
    ctaLabel: pick("ctaLabel", row.ctaLabel), ctaHref: pick("ctaHref", row.ctaHref), enabled: pick("enabled", row.enabled),
  };
}

// "Text with *emphasis*" -> Text with <em>emphasis</em>, matching the site's heading style.
export function Emphasis({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return <>{parts.map((part, i) => part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : <span key={i}>{part}</span>)}</>;
}

function SectionIntro({ eyebrow, title, description }: { eyebrow?: string | null; title?: string | null; description?: string | null }) {
  if (!eyebrow && !title && !description) return null;
  return <div className="section-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}{title && <h2><Emphasis text={title} /></h2>}</div>{description && <p>{description}</p>}</div>;
}

const bg = (url: string, width = 1200) => ({ backgroundImage: `url("${cdnImage(url, width).replaceAll('"', "%22")}")` });

function Cta({ label, href, className = "button button-dark" }: { label?: string | null; href?: string | null; className?: string }) {
  if (!label || !href) return null;
  return <Link className={className} href={href}>{label} <span aria-hidden="true">↗</span></Link>;
}

// ---------------------------------------------------------------------------
// Section renderers
// ---------------------------------------------------------------------------

type HomeData = Awaited<ReturnType<typeof loadHomeData>>;

async function loadHomeData() {
  const site = await getSiteSettings();
  const now = new Date();
  const [leadership, admissions, albums, notices, events, facilities, achievements] = await Promise.all([
    getPublishedLeadership(),
    prisma.admissionSetting.findUnique({ where: { id: "admissions" } }),
    prisma.galleryAlbum.findMany({ where: { status: "PUBLISHED" }, include: { photos: { where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } }, orderBy: [{ albumDate: "desc" }, { createdAt: "desc" }], take: 10 }),
    prisma.notice.findMany({ where: { OR: [liveNoticeWhere("NOTICE", now), liveNoticeWhere("NEWS", now)] }, orderBy: [{ isPinned: "desc" }, { publishDate: "desc" }, { createdAt: "desc" }], take: 3 }),
    prisma.event.findMany({ where: { publication: "PUBLISHED" }, orderBy: { eventDate: "asc" } }),
    prisma.facility.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], take: 4 }),
    prisma.achievement.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ achievementDate: "desc" }, { createdAt: "desc" }], take: 3 }),
  ]);
  return { site, leadership, admissions, albums, notices, upcoming: listUpcomingEvents(groupEventsBySchedule(events, now)).slice(0, 3), facilities, achievements };
}

function galleryImages(data: HomeData) {
  const s = data.site.settings;
  const slots = [
    ["gallery-image-one", "School Life", s?.galleryImageOneUrl, s?.galleryImageOneAlt],
    ["gallery-image-two", "Learning", s?.galleryImageTwoUrl, s?.galleryImageTwoAlt],
    ["gallery-image-three", "Activities", s?.galleryImageThreeUrl, s?.galleryImageThreeAlt],
    ["gallery-image-four", "Campus", s?.galleryImageFourUrl, s?.galleryImageFourAlt],
    ["gallery-image-five", "Classroom", s?.galleryImageFiveUrl, s?.galleryImageFiveAlt],
  ] as const;
  const used = new Set(slots.map((slot) => slot[2]?.trim()).filter(Boolean));
  const pool: { url: string; alt: string; label: string; href: string }[] = [];
  for (const album of data.albums) {
    const href = `/gallery/${album.slug}`;
    if (album.coverImage && !used.has(album.coverImage)) { pool.push({ url: album.coverImage, alt: album.coverImageAlt || album.title, label: album.title, href }); used.add(album.coverImage); }
    for (const photo of album.photos) if (photo.imageUrl && !used.has(photo.imageUrl)) { pool.push({ url: photo.imageUrl, alt: photo.altText || photo.caption || album.title, label: photo.caption || album.title, href }); used.add(photo.imageUrl); }
  }
  let next = 0;
  return slots.map(([className, label, url, alt]) => {
    if (url?.trim()) return { className, label: alt?.trim() || label, imageUrl: url.trim(), imageAlt: alt?.trim() || label, href: "/gallery" };
    const fallback = pool[next++];
    return fallback ? { className, label: fallback.label, imageUrl: fallback.url, imageAlt: fallback.alt, href: fallback.href } : { className, label, imageUrl: null, imageAlt: null, href: "/gallery" };
  });
}

function renderSection(section: HomeSectionView, data: HomeData, index: number): ReactNode {
  const { site } = data;
  const s = site.settings;
  const items = section.content.items ?? [];
  const number = (i: number) => String(i + 1).padStart(2, "0");
  switch (section.type) {
    case "hero": {
      const image = section.imageUrl || s?.heroImageUrl;
      return <section className="hero-section"><div className="hero-image" aria-hidden="true" style={image ? { backgroundImage: `linear-gradient(90deg, rgba(24,61,54,.82) 0%, rgba(24,61,54,.55) 50%, rgba(24,61,54,.25) 100%), url("${cdnImage(image, 2000).replaceAll('"', "%22")}")` } : undefined} /><div className="container hero-content">{section.eyebrow && <p className="eyebrow light">{section.eyebrow}</p>}<h1>{section.title ? <Emphasis text={section.title} /> : site.schoolName}</h1>{section.description && <p className="hero-intro">{section.description}</p>}<div className="hero-actions"><Cta label={section.ctaLabel} href={section.ctaHref} className="button button-light" /><Cta label={section.content.secondaryCtaLabel} href={section.content.secondaryCtaHref} className="button button-quiet" /></div></div>{section.content.note && <div className="hero-note"><span>{number(0)}</span><span className="hero-note-line" /><span>{section.content.note}</span></div>}</section>;
    }
    case "quick_links":
      return items.length ? <section className="quick-links" aria-label={section.title || "Quick links"}><div className="container quick-links-grid">{items.map((item, i) => <Link className="quick-link" href={item.href || "/"} key={`${item.title}-${i}`}><span className="quick-number">{number(i)}</span><span><strong>{item.title}</strong>{item.description && <small>{item.description}</small>}</span><span className="quick-arrow" aria-hidden="true">↗</span></Link>)}</div></section> : null;
    case "about": {
      const text = section.content.useSchoolAbout !== false ? s?.aboutSchool || section.description : section.description;
      const image = section.imageUrl || s?.introImageUrl;
      const alt = section.imageAlt || s?.introImageAlt || "School introduction image";
      return <section className="intro-section container" id="about"><div className="intro-label">{section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}<span className="vertical-rule" /></div><div className="intro-copy"><h2>{section.title ? <Emphasis text={section.title} /> : site.schoolName}</h2>{(text ?? "").split("\n\n").filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}{section.ctaLabel && section.ctaHref && <Link className="text-link" href={section.ctaHref}>{section.ctaLabel} <span aria-hidden="true">↗</span></Link>}</div><div className={`intro-art${image ? " has-image" : ""}`} role={image ? "img" : undefined} aria-label={image ? alt : undefined} style={image ? bg(image) : undefined}>{!image && <><span>ST</span><small>Learn · Lead · Serve</small></>}</div></section>;
    }
    case "principal": {
      const principal = data.leadership.find((profile) => profile.systemRole === "PRINCIPAL");
      if (!principal) return null;
      const message = principal.summary || principal.message?.split("\n\n").find((p) => p.trim().length > 40) || principal.message || "";
      return <section className="welcome-section"><div className="container welcome-grid"><div className={`welcome-photo${principal.photoUrl ? " has-image" : ""}`} role="img" aria-label={principal.photoUrl ? principal.photoAlt || `${principal.fullName} photo` : `${principal.fullName} photo placeholder`} style={principal.photoUrl ? bg(principal.photoUrl) : undefined}>{!principal.photoUrl && <div className="welcome-photo-fallback"><span className="welcome-photo-mark">ST</span><strong>{principal.fullName}</strong><small>{principal.designation}</small></div>}</div><div className="welcome-copy">{section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}{section.title && <h2><Emphasis text={section.title} /></h2>}<p>{message}</p>{section.ctaLabel && section.ctaHref && <Link className="text-link" href={section.ctaHref}>{section.ctaLabel} <span aria-hidden="true">↗</span></Link>}<div className="signature"><span className="signature-mark">ST</span><span><strong>{principal.fullName}</strong><small>{principal.designation}</small></span></div></div></div></section>;
    }
    case "leadership":
      return <LeadershipPreview profiles={data.leadership} eyebrow={section.eyebrow} title={section.title} />;
    case "academics":
      return items.length ? <section className="academic-section container" id="academics"><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} /><div className="academic-grid">{items.map((item, i) => <article className="academic-card" key={`${item.title}-${i}`}><span className="card-number">{number(i)}</span><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}<Link href={item.href || section.ctaHref || "/academics"} aria-label={`Learn more about ${item.title}`}>{section.ctaLabel || "Explore"} <span aria-hidden="true">↗</span></Link></article>)}</div></section> : null;
    case "school_life":
    case "highlights":
      return items.length ? <section className="school-life-section" id={section.type === "school_life" ? "school-life" : `highlights-${index}`}><div className="container"><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} /><div className="feature-grid">{items.map((item, i) => <article className="feature-card" key={`${item.title}-${i}`}><span className="feature-icon" aria-hidden="true">{number(i)}</span><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}{item.href && <Link href={item.href} aria-label={`Learn more about ${item.title}`}>↗</Link>}</article>)}</div><Cta label={section.ctaLabel} href={section.ctaHref} /></div></section> : null;
    case "facilities":
      return data.facilities.length ? <section className="academic-section container" id="facilities"><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} /><div className="academic-grid">{data.facilities.map((facility, i) => <article className="academic-card" key={facility.id}>{facility.imageUrl ? <div className="home-card-image" role="img" aria-label={facility.imageAlt || facility.name} style={bg(facility.imageUrl)} /> : <span className="card-number">{facility.icon || number(i)}</span>}<h3>{facility.name}</h3>{facility.description && <p>{facility.description}</p>}</article>)}</div><Cta label={section.ctaLabel} href={section.ctaHref} /></section> : null;
    case "achievements":
      return data.achievements.length ? <section className="academic-section container" id="achievements"><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} /><div className="academic-grid">{data.achievements.map((item) => <article className="academic-card" key={item.id}>{item.imageUrl && <div className="home-card-image" role="img" aria-label={item.imageAlt || item.title} style={bg(item.imageUrl)} />}<span className="card-number">{item.year ?? item.category}</span><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}</article>)}</div><Cta label={section.ctaLabel} href={section.ctaHref} /></section> : null;
    case "notices":
      return <section className="notices-section" id="notices"><div className="container notices-grid"><div>{section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}{section.title && <h2><Emphasis text={section.title} /></h2>}<Cta label={section.ctaLabel} href={section.ctaHref} /></div><div className="notices-list" id="notices-list">{data.notices.length ? data.notices.map((notice) => <Link className="notice-row" href={notice.type === "NEWS" ? `/news/${notice.slug}` : `/news/notices/${notice.slug}`} key={notice.id}><span className="notice-date">{formatSchoolDate(notice.publishDate ?? notice.createdAt)}</span><span className="notice-copy"><small>{notice.isPinned ? "Important · " : ""}{notice.category}</small><strong>{notice.title}</strong>{notice.description && <small>{notice.description}</small>}</span><span className="notice-arrow" aria-hidden="true">↗</span></Link>) : <p className="home-content-empty">No notices have been published.</p>}</div></div></section>;
    case "events": {
      const part = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString("en-IN", { ...options, timeZone: SCHOOL_TIME_ZONE });
      return <section className="events-section container" id="events"><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} />{data.upcoming.length ? <div className="event-grid">{data.upcoming.map((event) => <article className="event-card" key={event.id}><div className="event-date"><strong>{part(event.eventDate!, { day: "2-digit" })}</strong><span>{part(event.eventDate!, { month: "short" })}</span></div><div><p className="event-venue">{event.venue ?? ""}</p><h3>{event.title}</h3>{event.description && <p>{event.description}</p>}</div><Link href={`/events/${event.slug}`} aria-label={`View event ${event.title}`}>↗</Link></article>)}</div> : <p className="home-content-empty">No upcoming events have been published.</p>}{section.ctaLabel && section.ctaHref && <Link className="text-link" href={section.ctaHref}>{section.ctaLabel} <span aria-hidden="true">↗</span></Link>}</section>;
    }
    case "gallery":
      return <section className="gallery-section container" id="gallery"><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} /><div className="gallery-grid">{galleryImages(data).map((image) => <Link className={`gallery-tile ${image.className}`} href={image.href} aria-label={image.imageAlt || `View gallery: ${image.label}`} key={image.className} style={image.imageUrl ? bg(image.imageUrl) : undefined}><span>{image.label}</span><i aria-hidden="true">↗</i></Link>)}</div><Cta label={section.ctaLabel} href={section.ctaHref} /></section>;
    case "admissions": {
      const a = data.admissions?.isPublished ? data.admissions : null;
      const classes = Array.isArray(a?.availableClasses) ? a.availableClasses.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
      return <section className="admissions-section" id="admissions"><div className="container admissions-inner">{section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}<h2>{a?.headline ? a.headline : <Emphasis text={section.title || "Admissions"} />}</h2><p>{a?.introduction || section.description}</p>{classes.length > 0 && <div className="admission-details"><span><strong>Available classes</strong>{classes.join(", ")}</span></div>}<div className="admission-actions"><Cta label={section.ctaLabel} href={section.ctaHref} /><Cta label={section.content.secondaryCtaLabel} href={section.content.secondaryCtaHref} className="button button-outline-dark" /></div></div></section>;
    }
    case "contact":
      return <ContactSection eyebrow={section.eyebrow} title={section.title} />;
    case "custom":
      return <section className="custom-home-section container" id={`section-${index}`}><div className={`custom-home-grid${section.imageUrl ? " has-image" : ""}`}><div><SectionIntro eyebrow={section.eyebrow} title={section.title} description={section.description} /><RichText source={section.content.body} /><Cta label={section.ctaLabel} href={section.ctaHref} /></div>{section.imageUrl && <div className="custom-home-image" role="img" aria-label={section.imageAlt || section.title || "Section image"} style={bg(section.imageUrl)} />}</div></section>;
    default:
      return null;
  }
}

export async function HomePage({ preview = false }: { preview?: boolean }) {
  const [rows, data] = await Promise.all([prisma.homeSection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }), loadHomeData()]);
  const sections = rows.map((row) => toSectionView(row, preview)).filter((section) => section.enabled);
  return <div id="top">{preview && <div className="preview-banner" role="status">Preview — showing unpublished homepage changes. <Link href="/admin/home-builder">Back to Homepage Builder</Link></div>}<SiteHeader /><main>{sections.map((section, index) => <div className="home-block" key={section.id}>{renderSection(section, data, index)}</div>)}</main><SiteFooter /></div>;
}

// ---------------------------------------------------------------------------
// Shared site chrome
// ---------------------------------------------------------------------------

export async function ContactSection({ eyebrow, title }: { eyebrow?: string | null; title?: string | null } = {}) {
  const site = await getSiteSettings();
  const embed = site.settings?.mapEmbedUrl?.trim();
  return <section className="contact-section" id="contact"><div className="container contact-grid"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2><Emphasis text={title || "Contact *us.*"} /></h2><div className="contact-details"><div><span>Address</span><p>{site.schoolName}{site.location && <><br />{site.location}</>}</p></div>{site.phone && <div><span>Call</span><p><a href={telHref(site.phone)}>{site.phone}</a></p></div>}{site.email && <div><span>Email</span><p><a href={`mailto:${site.email}`}>{site.email}</a></p></div>}{site.officeTimings && <div><span>Office hours</span><p>{site.officeTimings}</p></div>}</div></div>{embed ? <div className="map-embed"><iframe src={embed} title={`Map showing ${site.schoolName}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />{site.settings?.mapLink && <a className="map-link" href={site.settings.mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>}</div> : <div className="map-placeholder" role="img" aria-label={site.location ? `Map for ${site.location}` : "School map"}><span>{site.location || site.schoolName}<br /><small>Map</small>{site.settings?.mapLink && <a className="map-link" href={site.settings.mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>}</span></div>}</div></section>;
}

function FooterColumn({ label, links }: { label: string; links: { id: string; label: string; href: string; openInNewTab: boolean }[] }) {
  if (!links.length) return null;
  return <div><p className="footer-label">{label}</p>{links.map((link) => <Link key={link.id} href={link.href} {...(link.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{link.label}</Link>)}</div>;
}

export async function SiteFooter() {
  const site = await getSiteSettings();
  const year = new Date().getFullYear();
  return <footer className="footer"><div className="container footer-grid"><div><Link className="brand footer-brand" href="/"><Image className="brand-logo" src={site.logoUrl} alt={`${site.schoolName} logo`} width={58} height={58} unoptimized={site.logoUrl.startsWith("http")} /><span className="brand-copy"><strong>{site.schoolName}</strong>{site.tagline && <span>{site.tagline}</span>}</span></Link>{site.footerText && <p>{site.footerText}</p>}{(site.phone || site.email) && <p className="footer-contact">{site.phone && <a href={telHref(site.phone)}>{site.phone}</a>}{site.phone && site.email && " · "}{site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}</p>}{site.social.length > 0 && <div className="social-links">{site.social.map((item) => <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label}>{item.short}</a>)}</div>}</div><FooterColumn label="Explore" links={site.nav.footerExplore} /><FooterColumn label="Helpful links" links={site.nav.footerHelpful} /><FooterColumn label="Contact" links={site.nav.footerContact} /></div><div className="container footer-bottom"><span>{site.copyrightText || `© ${year} ${site.schoolName}`}</span><span><Link href="/sitemap.xml">Sitemap</Link></span></div></footer>;
}
