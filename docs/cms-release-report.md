# CMS Upgrade — Release Report

Date: 2026-11-30 · Branch: `cms-upgrade` (PR #1) · Production database: **migrated 2026-11-30** (backup taken first) · Code: **not yet merged/deployed**.

All development and testing ran against an isolated Neon **dev branch** (`ep-mute-mode-…`, copied from the live branch).

**Which database is live:** the website uses the Neon branch **production** (`ep-twilight-salad-…`). The database in `.env.local` (`ep-autumn-glitter-…`) is a different, older database (14 migrations, no Leadership table) and is *not* used by the live site.

## 1. What the school can now manage from the admin panel

| Area | Admin page | What staff can do |
|---|---|---|
| Homepage | Homepage Builder | Add, edit, hide, show, delete and drag-to-reorder 16 section types (hero banner, welcome, principal, leadership, highlights, academics, school life, facilities, achievements, news/notices, events, gallery, admissions CTA, contact, custom). Save draft, then preview, then publish. |
| Extra pages | Pages | Create pages at `/pages/<address>` with formatted text, images and YouTube video. Draft, publish, schedule, unpublish, archive. Preview, plus per-page SEO. |
| Menus | Navigation Menu | Main menu, top bar and the 3 footer columns. Add, edit, hide, highlight and reorder links. |
| Site identity | Site Settings (super admin) | Name, tagline, affiliation line, logo, favicon, footer text, copyright, announcement bar. |
| Contact | Contact Details | Address, phone, email, WhatsApp, office timings, map link and embed, coordinates, social links. These feed the header, footer, contact page and homepage from one place. |
| About school | Website Content | Introduction, history, vision, mission, motto, establishment year, core values, infrastructure, homepage images. |
| Academics | Academics + Subjects + Academic Calendar + Co-curricular | Editable, orderable sections (overview, programmes, classes, curriculum, subjects, teaching methods, examinations, timings and custom sections). Full CRUD on the lists. |
| Facilities / Sports | Facilities, Sports | Main photo, extra photos, icon, display order, status. Sports also get verified achievements. |
| Faculty & Leadership | (existing, preserved) | Faculty gained experience and display order. Principal and Leadership are unchanged. |
| News & Notices | News, Notices | Draft, published, scheduled, unpublished and archived. Publish date (IST), expiry date, pinning, PDF attachment, formatted content. |
| Events | Events, School Calendar | Start/end date and time. Upcoming, ongoing and past are worked out automatically in IST. Public list and calendar views. |
| Gallery / Achievements | (existing, preserved) | Unchanged features. Public images now load resized and compressed. |
| Downloads | Downloads | PDF upload, category, scheduling, file replacement, search. Admission-category files also appear on the Admissions page. |
| Admissions | Admissions Page | Every admission field, including age criteria, important dates, guidelines, application instructions, fees (optional) and form PDF. FAQs with ordering. A class-range consistency warning. |
| Enquiries | Admission Enquiries | Search, filter by status, class and date, 5 statuses (incl. Converted), internal notes with automatic status history, CSV export. |
| Media | Media Library | Multi-file image and PDF upload, search, details and alt text, "used by" tracking, delete only when unused. "Choose from library" in every image field. |
| SEO | SEO | Global defaults and per-page title, description, sharing image, canonical and noindex. Dynamic `sitemap.xml`, `robots.txt` and School JSON-LD. |
| People | Users & Roles, My Account, Activity Log | Super admin / Content editor / Admission manager. Add, deactivate and reset users. Change your own password. Full change history. |
| Dashboard | Dashboard | Live totals, pending enquiries, recent activity, role-aware quick actions. |

The editors also have autosave: unsaved text is kept in the browser and offered back after an accidental close.

## 2. Database migrations (all additive — no drops, renames or data rewrites)

1. `20261130041604_cms_foundation`: new enum values (`SCHEDULED`, `ARCHIVED`, `ADMISSION_MANAGER`, `CONVERTED`), new nullable columns, and 9 new tables (`MediaAsset`, `HomeSection`, `Page`, `NavigationItem`, `SeoEntry`, `AuditLog`, `EnquiryNote`, `AcademicSection`, `AdmissionFaq`).
2. `20261130060000_cms_seed_content`: copies the text that used to be hardcoded (homepage, menus, academics, tagline, footer) into the new tables. It is idempotent and only fills empty values. Unverified sections (examination system, school timings, facilities and achievements homepage blocks, the "Careers" link) are seeded **hidden or draft**.
3. `20261130090000_preserve_published_phone`: keeps the phone number that the old About page displayed (`0788 227 4226`). It only applies if the database phone field is empty.

`prisma/schema.prisma` also shows whitespace changes from `prisma format`.

Verified on the dev branch: every existing row count is unchanged after migration and after QA cleanup (Events 44, Faculty 26, Gallery albums 6 / photos 79, Facilities 4, Leadership 2, Enquiries 1, Admin users 1 real).

## 3. Bugs fixed

1. Public **Downloads never worked**. The card always showed a disabled "Download unavailable" button, and the filter ignored its inputs.
2. **Dates were off by 5½ hours.** Admin `datetime-local` and `date` values were parsed in the server's time zone (UTC on Vercel), and some dates were displayed in server locale. Everything now parses and displays in Asia/Kolkata.
3. Future-dated news and notices appeared immediately, and notices had no expiry. Both are now handled by one shared visibility rule.
4. Event status relied on a manual Upcoming/Past flag on the detail page, and multi-day events weren't supported. Status is now date-based, including an "ongoing" state.
5. Sports, Subjects, Calendars and Co-curricular could not edit existing records, and used raw text inputs for dates and enums.
6. The Academics admin page was a placeholder, and the public academics pages ignored database content.
7. Saving the old Settings page wiped the academic-programme descriptions. Three pages edited the same fields and could overwrite each other.
8. The footer showed Instagram, Facebook and YouTube icons that all linked to `/contact`. The faculty page showed fake "Name placeholder" profiles.
9. A deactivated or downgraded admin kept write access until their session expired. Server actions now re-check the account on every call.
10. Admission managers could open content admin pages. All admin pages now check the role server-side.
11. Download URLs were not validated (a `javascript:` link could be published). Only https links and library files are now accepted.
12. Enquiry form: no rate limit; phone numbers lost their `+`; it could fall back to a GET submit, putting personal data in the URL. It now posts through a server action, with rate limiting, a timing check, duplicate detection and a class list from the admissions settings.
13. The PDF upload path did not exist. The Cloudinary account blocks public raw delivery, so PDFs are now served through `/files/<id>/<name>` using signed server-side fetches.
14. Replacing an image could delete a file that was still used elsewhere. The "in use" check now covers every new location, and library files are never auto-deleted.

## 4. QA results (dev branch, `next dev`, browser-driven)

| # | End-to-end workflow | Result |
|---|---|---|
| 1 | Change homepage heading (draft → preview only → publish → live) | Pass |
| 2 | Set a new homepage banner, served as an optimised Cloudinary image | Pass |
| 3 | Add faculty member, which appears on the public page with experience | Pass |
| 4 | Publish notice, which appears with formatted content | Pass |
| 5 | Create a 2-day event, which shows on both days of the calendar | Pass |
| 6 | Edit the event dates: upcoming → happening now → past/archive, and the homepage updates | Pass |
| 7 | Add a PDF document, which a visitor can download; search works | Pass (see note A) |
| 8 | Submit enquiry → appears in admin → note + status → CSV | Pass |
| 9 | Unpublish → public page returns "not found"; Scheduled hidden until due; expired → archive | Pass |
| 10 | Change contact details → top bar, footer and contact page agree | Pass |

Also checked:
- Unauthenticated requests: every `/admin/*` page redirects to login, the APIs return 401, and the CSV export requires login.
- The Admission manager sees only Admissions, Enquiries and My Account. Blocked pages redirect and leak no content. The upload API returns 403.
- Upload validation rejects spoofed PDFs. Media in use cannot be deleted (409 "still used by").
- At 360 px no public page has horizontal overflow. The mobile menu works.
- `next build` passes, `tsc` is clean and ESLint shows no errors. Unit tests pass: 7 new (`npm test`) and 10 existing leadership tests.
- All QA records and QA Cloudinary files were removed afterwards.

**Note A:** the automated browser couldn't drive the operating-system file picker, so the "Upload PDF" button was exercised through the same upload API rather than a real click. Please do one manual upload on the dev server.

## 5. Things the school must confirm (content accuracy)

- The stored **address** says "St. Thomas **Senior Secondary** School" while the name is "St. Thomas **English** School".
- The **admissions headline** says "Playgroup to Class IX", but available classes run to Class 12. The admin panel now shows a warning about this.
- The **Academic programmes** text, entered earlier in Settings, claims smart classrooms, Physics/Chemistry/Biology labs and robotics/STEM. It is still published. Please verify it or set it to Draft.
- The four **facilities** are published without photos or confirmation.
- These are empty or draft until supplied: examination system, school timings, affiliation line, social links, office timings and map embed.

## 6. Security notes

- **RLS:** not applicable. The project uses Prisma on Neon Postgres with one application role; there's no Supabase or client-side database access, and authorisation is enforced server-side in every page, action and API route. Recommendation: make sure the production Neon role cannot create or drop databases.
- Secrets stay server-only (Cloudinary, `AUTH_SECRET`, `DATABASE_URL`). Rich text is rendered from a safe Markdown subset with no raw HTML. Map embeds are limited to Google's embed URL, and links are restricted to https, site paths, `mailto:` and `tel:`.
- The enquiry rate limit uses a salted hash of `x-forwarded-for` (Vercel sets this). Raw IP addresses are never stored.
- Partial: these legacy actions don't write audit-log entries yet: gallery upload/order, achievements, principal, leadership.

## 7. Known limitations / pending

- The editor uses simple formatting (toolbar + preview), not a full WYSIWYG editor.
- Draft preview exists for Homepage and Pages. Other modules use Draft status, which stays private, but have no separate preview.
- There are no email notifications for new enquiries (no mail provider is configured).
- PDFs are streamed through the website. If download traffic grows, enable "Allow delivery of PDF and ZIP files" in Cloudinary and serve them directly.
- Three QA admin accounts (`qa-*@stthomas.test`) exist **only on the dev branch**.

## 8. Deployment steps

1. ✅ Done 2026-11-30: live database backed up (`backups/LIVE-prod-before-cms-20261130-1120.dump`, row counts verified against the live database).
2. ✅ Done: the 3 migrations applied with `npx prisma migrate deploy --config prisma.live.config.ts`. Afterwards all data was unchanged (Events 44, Faculty 26, Albums 6 / Photos 79, Leadership 2, Enquiries 1), 0 failed migrations, and the live site still answered 200 on every page checked.
3. Remaining: merge PR #1 so Vercel deploys the new code. No new environment variables are needed (`SITE_URL` is optional).
4. After deploying, sign in and set SEO → Website address. Review the Homepage Builder, Site Settings and Contact Details, then work through section 5.

Local development against the dev branch: `npm run dev:branch`. It refuses the production endpoint.
