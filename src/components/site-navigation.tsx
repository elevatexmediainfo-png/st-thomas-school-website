"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { NavLink } from "@/lib/site";

export function SiteNavigation({ items }: { items: NavLink[] }) {
	const [menuOpen, setMenuOpen] = useState(false);
	const pathname = usePathname();

	useEffect(() => {
		if (!menuOpen) return;
		const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [menuOpen]);

	const isCurrent = (href: string) => href !== "/" && (pathname === href || pathname.startsWith(`${href}/`));

	return <>
		<button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen((open) => !open)}>
			<span className="menu-icon" aria-hidden="true"><i /><i /><i /></span>
			<span className="sr-only">{menuOpen ? "Close navigation" : "Open navigation"}</span>
		</button>
		<nav id="primary-navigation" aria-label="Main" className={`primary-nav ${menuOpen ? "is-open" : ""}`}>
			{items.map((item) => <Link key={item.id} className={item.isHighlighted ? "nav-cta" : undefined} aria-current={isCurrent(item.href) ? "page" : undefined} href={item.href} onClick={() => setMenuOpen(false)} {...(item.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{item.label}{item.isHighlighted && <span aria-hidden="true"> ↗</span>}</Link>)}
		</nav>
	</>;
}
