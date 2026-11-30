import Link from "next/link";
import { AdmissionEnquiryForm } from "@/components/admission-enquiry-form";
import { getSiteSettings, telHref } from "@/lib/site";

export async function ContactPage({ classes = [] }: { classes?: string[] }) {
  const site = await getSiteSettings();
  const s = site.settings;
  const embed = s?.mapEmbedUrl?.trim();
  const links = [{ label: "Website", url: s?.websiteUrl }, ...site.social.map((item) => ({ label: item.label, url: item.href }))].filter((item): item is { label: string; url: string } => Boolean(item.url));
  return <main>
    <section className="page-hero contact-page-hero"><div className="container"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><strong>Contact</strong></nav><p className="eyebrow light">Contact</p><h1>Contact the<br /><em>school.</em></h1><p className="page-hero-description">{s?.contactDescription || `Contact information for ${site.schoolName}.`}</p></div></section>
    <section className="contact-main-section container">
      <div className="contact-info-panel">
        <p className="eyebrow">Contact details</p>
        <h2>We&apos;re here<br /><em>to help.</em></h2>
        <div className="contact-page-details">
          <div><span>School</span><strong>{site.schoolName}</strong></div>
          {site.location && <div><span>Address</span><strong>{site.location}</strong></div>}
          {site.phone && <div><span>Phone</span><strong><a href={telHref(site.phone)}>{site.phone}</a></strong></div>}
          {site.email && <div><span>Email</span><strong><a href={`mailto:${site.email}`}>{site.email}</a></strong></div>}
          {site.officeTimings && <div><span>Office hours</span><strong style={{ whiteSpace: "pre-line" }}>{site.officeTimings}</strong></div>}
        </div>
        {links.length > 0 && <div className="social-placeholder"><p className="eyebrow">Online</p>{links.map((item) => <div key={item.label}><span>{item.label}</span><a href={item.url} target="_blank" rel="noopener noreferrer">Open link ↗</a></div>)}</div>}
      </div>
      <div className="contact-map-panel">
        {embed ? <div className="map-embed"><iframe src={embed} title={`Map showing ${site.schoolName}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div> : <div className="contact-map-placeholder" role="img" aria-label={site.location ? `Map for ${site.location}` : "School map"}><span>{site.location || site.schoolName}</span></div>}
        {s?.mapLink && <a className="button button-dark" href={s.mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>}
      </div>
    </section>
    <section className="enquiry-section" id="enquiry"><div className="container enquiry-grid"><div><p className="eyebrow light">Send a message</p><h2>Ask the<br /><em>school.</em></h2><p>Admission and general enquiries reach the school office.</p></div><AdmissionEnquiryForm classes={classes} /></div></section>
  </main>;
}
