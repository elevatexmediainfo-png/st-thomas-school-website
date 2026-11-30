"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Area = "content" | "admissions" | "enquiries" | "settings" | "users" | "media";
type NavLink = [label: string, href: string, area: Area | null];

const groups: { label: string; links: NavLink[] }[] = [
	{ label: "Overview", links: [["Dashboard", "/admin", null]] },
	{ label: "Website", links: [["Homepage Builder", "/admin/home-builder", "content"], ["Pages", "/admin/pages", "content"], ["Navigation Menu", "/admin/navigation", "content"], ["Website Content", "/admin/school-information", "content"], ["Media Library", "/admin/media", "media"], ["SEO", "/admin/seo", "content"]] },
	{ label: "School", links: [["Principal", "/admin/principal", "content"], ["Leadership & Management", "/admin/leadership", "content"], ["Faculty & Staff", "/admin/faculty", "content"], ["Academics", "/admin/academics", "content"], ["Subjects", "/admin/subjects", "content"], ["Academic Calendar", "/admin/academic-calendar", "content"], ["Facilities", "/admin/facilities", "content"], ["Sports", "/admin/sports", "content"], ["Co-curricular Activities", "/admin/co-curricular", "content"]] },
	{ label: "Updates", links: [["News", "/admin/news", "content"], ["Notices", "/admin/notices", "content"], ["Events", "/admin/events", "content"], ["School Calendar", "/admin/calendar", "content"], ["Gallery", "/admin/gallery", "content"], ["Achievements", "/admin/achievements", "content"], ["Downloads", "/admin/downloads", "content"]] },
	{ label: "Admissions", links: [["Admissions Page", "/admin/admissions", "admissions"], ["Admission Enquiries", "/admin/admissions/enquiries", "enquiries"]] },
	{ label: "Settings", links: [["Contact Details", "/admin/contact", "content"], ["Site Settings", "/admin/settings", "settings"], ["Users & Roles", "/admin/users", "users"], ["Activity Log", "/admin/activity", "users"], ["My Account", "/admin/account", null]] },
];

export function AdminNavigation({ areas }: { areas: Area[] }) {
	const pathname = usePathname();
	const [isOpen, setIsOpen] = useState(false);
	const allowed = (area: Area | null) => area === null || areas.includes(area);
	const isCurrent = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`) && !(href === "/admin/admissions" && pathname.startsWith("/admin/admissions/enquiries")));

	return <>
		<button className="admin-mobile-toggle" type="button" aria-expanded={isOpen} aria-controls="admin-navigation" onClick={() => setIsOpen((open) => !open)}>
			{isOpen ? "Close menu" : "Menu"}
		</button>
		<nav id="admin-navigation" className={isOpen ? "is-open" : ""} aria-label="Admin navigation">
			{groups.map((group) => {
				const links = group.links.filter(([, , area]) => allowed(area));
				if (!links.length) return null;
				return <div className="admin-nav-group" key={group.label}>
					<p className="admin-navigation-label">{group.label}</p>
					{links.map(([label, href]) => <Link aria-current={isCurrent(href) ? "page" : undefined} href={href} key={href} onClick={() => setIsOpen(false)}>{label}</Link>)}
				</div>;
			})}
		</nav>
	</>;
}
