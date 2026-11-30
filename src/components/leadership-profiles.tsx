import Link from "next/link";
import type { LeadershipProfile } from "@/lib/leadership-profiles";
import { LeadershipPortrait } from "@/components/leadership-portrait";

export function LeadershipCards({ profiles }: { profiles: LeadershipProfile[] }) {
  return <div className="leadership-grid">{profiles.map(profile => <article className="leadership-card" key={profile.id}><LeadershipPortrait profile={profile} /><div><p className="eyebrow">{profile.designation}</p><h3>{profile.fullName}</h3><p>{profile.summary || profile.message?.slice(0, 180)}{!profile.summary && (profile.message?.length ?? 0) > 180 ? "…" : ""}</p><Link className="text-link" href={`/leadership#profile-${profile.id}`}>Read full message <span aria-hidden="true">↗</span></Link></div></article>)}</div>;
}

export function LeadershipPreview({ profiles, eyebrow, title }: { profiles: LeadershipProfile[]; eyebrow?: string | null; title?: string | null }) {
  if (!profiles.length) return null;
  const heading = title || "Guiding our *school community.*";
  return <section className="leadership-section container" aria-labelledby="leadership-heading"><div className="section-heading"><div><p className="eyebrow">{eyebrow || "Leadership & Management"}</p><h2 id="leadership-heading">{heading.split(/(\*[^*]+\*)/g).filter(Boolean).map((part, i) => part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : <span key={i}>{part}</span>)}</h2></div><Link className="text-link" href="/leadership">Meet our leadership ↗</Link></div><LeadershipCards profiles={profiles.slice(0, 3)} /></section>;
}

export function LeadershipMessage({ profile }: { profile: LeadershipProfile }) {
  return <article id={`profile-${profile.id}`} className="leadership-message"><LeadershipPortrait profile={profile} /><div><p className="eyebrow">{profile.designation}</p><h2>{profile.fullName}</h2>{profile.message?.split(/\r?\n\s*\r?\n/).map((paragraph, index) => <p className="leadership-paragraph" key={index}>{paragraph}</p>)}</div></article>;
}
