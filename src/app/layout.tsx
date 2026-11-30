import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ClientErrorMonitor from "@/components/client-error-monitor";
import { buildMetadata, schoolJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Site-wide defaults come from Admin -> Settings / SEO; each page can override them.
export async function generateMetadata(): Promise<Metadata> {
  const [metadata, site] = await Promise.all([buildMetadata("/"), getSiteSettings()]);
  const favicon = site.settings?.faviconUrl?.trim();
  return { ...metadata, alternates: undefined, ...(favicon ? { icons: { icon: favicon, apple: favicon } } : {}) };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = await schoolJsonLd();
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /><ClientErrorMonitor />{children}</body>
    </html>
  );
}
