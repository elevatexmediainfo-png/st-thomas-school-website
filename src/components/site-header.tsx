import Link from "next/link";
import Image from "next/image";
import { getSiteSettings } from "@/lib/site";
import { SiteNavigation } from "@/components/site-navigation";

export async function SiteHeader() {
  const site = await getSiteSettings();
  const topline = [site.location, site.affiliationText].filter(Boolean).join(" | ");
  return (
    <header className="site-header">
      {site.announcement && <div className="announcement-bar" role="region" aria-label="Announcement"><div className="container">{site.announcement.link ? <a href={site.announcement.link}>{site.announcement.text} <span aria-hidden="true">↗</span></a> : <p>{site.announcement.text}</p>}</div></div>}
      <div className="topline">
        <div className="container top-line-inner">
          <p>{topline || site.schoolName}</p>
          <div className="topline-links">
            {site.phone && <a href={`tel:${site.phone.replace(/[^0-9+]/g, "")}`}>{site.phone}</a>}
            {site.nav.topbar.map((item) => <Link key={item.id} href={item.href} {...(item.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{item.label}</Link>)}
          </div>
        </div>
      </div>
      <div className="container header-inner">
        <Link className="brand" href="/" aria-label={`${site.schoolName} home`}>
          <Image className="brand-logo" src={site.logoUrl} alt={`${site.schoolName} logo`} width={52} height={52} priority unoptimized={site.logoUrl.startsWith("http")} />
          <span className="brand-copy">
            <strong>{site.schoolName}</strong>
            {site.tagline && <span>{site.tagline}</span>}
          </span>
        </Link>
        <SiteNavigation items={site.nav.header} />
      </div>
    </header>
  );
}
