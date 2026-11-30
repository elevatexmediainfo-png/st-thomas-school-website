import type { ReactNode } from "react";
import Link from "next/link";
import type { AdmissionFaq, AdmissionSetting, Download } from "@/generated/prisma/client";
import { AdmissionEnquiryForm } from "@/components/admission-enquiry-form";
import { RichText } from "@/lib/rich-text";
import { formatSchoolDate } from "@/lib/school-time";

function PageLayout({ children, title, description, current, eyebrow }: { children: ReactNode; title: string; description: string; current: string; eyebrow: string }) {
	return <main>
		<section className="page-hero resource-page-hero"><div className="container">
			<nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><strong>{current}</strong></nav>
			<p className="eyebrow light">{eyebrow}</p><h1>{title}</h1><p className="page-hero-description">{description}</p>
		</div></section>
		<div className="resource-nav"><div className="container"><p>Explore resources</p><nav aria-label="Resource pages"><Link className={current === "Admissions" ? "is-current" : ""} aria-current={current === "Admissions" ? "page" : undefined} href="/admissions">Admissions</Link><Link href="/downloads">Downloads</Link></nav></div></div>
		{children}
	</main>;
}

const stringList = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0) : [];
const dateList = (value: unknown) => Array.isArray(value) ? value.filter((d): d is { date: string; label: string } => Boolean(d) && typeof (d as { date?: unknown }).date === "string") : [];

function Section({ eyebrow, title, children, intro }: { eyebrow: string; title: ReactNode; children: ReactNode; intro?: string }) {
	return <section className="resource-section container"><div className="resource-intro"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{intro && <p>{intro}</p>}</div>{children}</section>;
}

export function AdmissionsPage({ settings, faqs, forms }: { settings: AdmissionSetting | null; faqs: AdmissionFaq[]; forms: Download[] }) {
	const isPublished = settings?.isPublished ?? false;
	const process = stringList(settings?.admissionProcess);
	const documents = stringList(settings?.requiredDocuments);
	const classes = stringList(settings?.availableClasses);
	const instructions = stringList(settings?.importantInstructions);
	const dates = dateList(settings?.importantDates);
	const window = settings?.startDate ? `${formatSchoolDate(settings.startDate)}${settings.endDate ? ` – ${formatSchoolDate(settings.endDate)}` : ""}` : "";
	const title = isPublished && settings?.headline ? settings.headline : "Admissions";
	const description = isPublished && settings?.introduction ? settings.introduction : "Admission information will be published here by the school.";
	let step = 0;
	const n = () => String(++step).padStart(2, "0");
	const details = [
		classes.length ? { label: "Available classes", body: <p>{classes.join(", ")}</p> } : null,
		settings?.eligibility ? { label: "Eligibility", body: <p>{settings.eligibility}</p> } : null,
		settings?.ageCriteria ? { label: "Age criteria", body: <RichText source={settings.ageCriteria} className="rich-text rich-text-compact" /> } : null,
		window ? { label: "Admission period", body: <p>{window}</p> } : null,
		documents.length ? { label: "Required documents", body: <ul>{documents.map((d) => <li key={d}>{d}</li>)}</ul> } : null,
	].filter(Boolean) as { label: string; body: ReactNode }[];
	const downloadable = [...(settings?.formUrl ? [{ id: "form", title: settings.formTitle || "Admission form", description: settings.formDescription, url: settings.formUrl }] : []), ...forms.map((f) => ({ id: f.id, title: f.title, description: f.description, url: f.fileUrl }))];

	return <PageLayout eyebrow="Admissions" title={title} description={description} current="Admissions">
		{isPublished ? <>
			{process.length > 0 && <Section eyebrow={`${n()} / Admission process`} title={<>Information<br /><em>for Parents.</em></>} intro="Follow these steps to apply. Please confirm any details with the school office."><ol className="admission-steps">{process.map((item, index) => <li key={`${index}-${item}`}><span className="admission-step-number" aria-hidden="true">{index + 1}</span><p>{item.replace(/^\s*\d+\s*[.):-]\s*/, "")}</p></li>)}</ol></Section>}
			{details.length > 0 && <section className="admission-details-section"><div className="container"><div className="resource-intro"><div><p className="eyebrow">{n()} / Admission information</p><h2>Details.</h2></div></div><div className="admission-detail-grid">{details.map((d) => <article key={d.label}><span>{d.label}</span>{d.body}</article>)}</div></div></section>}
			{dates.length > 0 && <Section eyebrow={`${n()} / Important dates`} title={<>Key <em>dates.</em></>}><div className="calendar-list">{dates.map((d, i) => <article key={i}><span className="calendar-number">{String(i + 1).padStart(2, "0")}</span><div><h3>{d.label || d.date}</h3></div><span className="calendar-date">{d.date}</span></article>)}</div></Section>}
			{(settings?.applicationInstructions || instructions.length > 0) && <Section eyebrow={`${n()} / How to apply`} title={<>Application <em>instructions.</em></>}>{settings?.applicationInstructions && <RichText source={settings.applicationInstructions} />}{instructions.length > 0 && <ul className="editable-list">{instructions.map((item) => <li key={item}>{item}</li>)}</ul>}</Section>}
			{settings?.guidelines && <Section eyebrow={`${n()} / Guidelines`} title={<>Admission <em>guidelines.</em></>}><RichText source={settings.guidelines} /></Section>}
			{settings?.feeInformation && <Section eyebrow={`${n()} / Fees`} title={<>Fee <em>information.</em></>}><RichText source={settings.feeInformation} /></Section>}
			{downloadable.length > 0 && <Section eyebrow={`${n()} / Forms`} title={<>Download <em>forms.</em></>}><div className="download-grid">{downloadable.map((d) => <article className="download-card" key={d.id}><div><h3>{d.title}</h3>{d.description && <p>{d.description}</p>}</div><a className="button button-dark" href={d.url} target="_blank" rel="noopener noreferrer">Download <span aria-hidden="true">↓</span></a></article>)}</div></Section>}
			{faqs.length > 0 && <Section eyebrow={`${n()} / Questions`} title={<>Frequently asked <em>questions.</em></>}><div className="faq-list">{faqs.map((faq) => <details key={faq.id}><summary>{faq.question}</summary><RichText source={faq.answer} className="rich-text rich-text-compact" /></details>)}</div></Section>}
			{settings?.contactInformation && <Section eyebrow={`${n()} / Contact`} title={<>Admissions <em>office.</em></>}><RichText source={settings.contactInformation} /></Section>}
		</> : <section className="resource-section container"><div className="admin-empty"><strong>Admission details are not published yet.</strong><p>You can still send an enquiry below and the school office will contact you.</p></div></section>}
		<section className="enquiry-section" id="enquiry"><div className="container enquiry-grid"><div><p className="eyebrow light">Admission enquiry</p><h2>Ask the<br /><em>school.</em></h2><p>Submit an enquiry and the school office will contact you.</p></div><AdmissionEnquiryForm classes={isPublished ? classes : []} /></div></section>
	</PageLayout>;
}
