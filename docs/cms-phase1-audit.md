# CMS Upgrade — Phase 1 Repository Audit

Audit date: 2026-11-30. No source files, schema or data were changed during this phase.

## 1. Actual technology stack

| Area | What the project actually uses |
|---|---|
| Framework | Next.js **16.3.5** (App Router, `src/app`), React 19.2, TypeScript 5 (`tsc --noEmit` passes) |
| Styling | Tailwind CSS 4 + a large hand-written `globals.css` (brand design language lives here) |
| Database | PostgreSQL via **Prisma 7.10** (`prisma-client` generator → `src/generated/prisma`, `@prisma/adapter-pg`) |
| Hosting DB | Neon. **`.env.local` `DATABASE_URL` points at a Neon pooler host** — treat as production |
| Auth | NextAuth v5 beta, Credentials provider, bcrypt hashes in `AdminUser`, JWT sessions; `src/proxy.ts` gates `/admin/*` |
| Roles | `AdminRole`: `SUPER_ADMIN`, `CONTENT_ADMIN` |
| Media | Cloudinary (server-only keys) via `src/lib/media-storage.ts`; `/api/admin/media` validates type + magic bytes, 8 MB, images only |
| Deployment | Vercel (`build` = `prisma generate && next build`) |
| RLS | **None.** Access control is application-level only (Prisma connects as one DB role). No Supabase. |
| Lint | ESLint passes: 0 errors, 7 warnings (all in `src/app/admin/content-actions.ts`) |
| Tests | `tests/` (untracked) covers Leadership + Neon backup tooling only; no tests for other modules |

## 2. Database (15 migrations, 18 models)

Models: `AdminUser`, `Notice` (NEWS/NOTICE via `NoticeType`), `Event`, `Achievement`, `GalleryAlbum`, `GalleryPhoto`, `Enquiry`, `Download`, `SchoolSetting` (singleton, ~70 columns incl. homepage image slots), `SchoolCalendarItem`, `AdmissionSetting` (singleton, JSON lists), `Subject`, `AcademicCalendarEntry`, `CoCurricularActivity`, `Sport`, `FacultyMember`, `Facility`, `LeadershipMember`.

Status enum: `PublicationStatus` = `DRAFT | PUBLISHED | UNPUBLISHED` (no SCHEDULED / ARCHIVED; `Notice.isArchived` exists separately).

Missing for the brief: pages/blocks, homepage sections, navigation menu, media library table, SEO fields, audit log, enquiry notes, event end date/start-end time, notice expiry, facility/sport galleries, admissions FAQs/dates, academic sections, role for admissions staff.

**Production state (resolved 2026-11-30):** a dev branch copied from production already had all 15 migrations applied, so Leadership is live. Original note: commit `e7d7011` added migration `20261112090000_add_leadership_management`, and untracked docs/scripts describe a production backup → leadership migration procedure marked "implemented, not executed". Production may be one migration behind `main`.

## 3. Admin panel — module status

| Module | Route | Status |
|---|---|---|
| Dashboard | `/admin` | Works — counts + recent items. Missing pending-enquiry count, activity log, quick actions |
| Website Content | `/admin/school-information` | Works (about text, homepage images via media field) |
| Settings | `/admin/settings` | Works, SUPER_ADMIN only |
| Principal | `/admin/principal` | Works (stored on `SchoolSetting`) |
| Leadership | `/admin/leadership` | Works, newest module, has tests |
| Faculty & Staff | `/admin/faculty` | Works — full form, search/filter, photo upload |
| Facilities | `/admin/facilities` | Works — single image only (no supporting photos / icon) |
| News / Notices | `/admin/news`, `/admin/notices` | Works — CRUD, pin, archive, cover image. No PDF upload (URL only), no expiry, no scheduling |
| Events | `/admin/events` | Works — single `eventDate`, `eventTime` string; no end date |
| Gallery | `/admin/gallery` | Works — albums, bulk upload, cover, delete photo |
| Achievements | `/admin/achievements` | Works |
| Admissions | `/admin/admissions` | Works (singleton form) |
| Enquiries | `/admin/admissions/enquiries` | Status + delete. No search/filter by class/date, no notes, no CSV, statuses lack CONVERTED |
| Contact | `/admin/contact` | Works |
| Downloads | `/admin/downloads` | **File URL text field only — no PDF upload** |
| Sports, Subjects, Academic Calendar, Co-curricular, School Calendar | generic `AdminContentModule` | **Create + delete only, no edit**; raw text inputs for dates/enums; image as raw URL |
| Academics | `/admin/academics` | **Placeholder — not implemented** |
| Homepage builder, Page CMS, Media Library, SEO, Navigation, Audit log, User/role mgmt | — | **Do not exist** |

## 4. Public website — hardcoded vs database

Database-driven today: school name/address (partly), about text, principal, leadership, faculty, facilities, sports list, news, notices, events, gallery, downloads, admissions, contact, homepage images.

Still hardcoded in `src/content/home-content.ts` (22 KB) and components:
- Homepage hero text, section eyebrows/titles, academic "stages", school-life features, admissions CTA (`homeContent`).
- Site header tagline + affiliation line; footer text and link list; navigation menu (`site-navigation.tsx`, `SiteFooter`).
- All Academics sub-pages (overview, curriculum, classes, subjects, methodology, exams, calendar, co-curricular) render `academicContent` — **not** the Subject/AcademicCalendarEntry/CoCurricularActivity tables admins can edit.
- About quick facts / approach, Administration overview, Chairman page fallback text.
- Root `metadata` (title/description/OG) is static; **no `sitemap.xml`, no `robots.txt`, no structured data**.
- Some hardcoded copy makes unverified claims (e.g. "STEM & Coding… robotics", "Physics, Chemistry and Biology laboratories", "basketball courts", "dance studios", "CCTV security", "recognized educational boards"). Under the content-accuracy rule these must move to the CMS and default to unpublished until the school confirms them.

## 5. Bugs and risks found

1. ~~Archived notices still show publicly~~ — correction after closer review: `/news/notices` intentionally has a public "Archived notices" section. Expired notices, however, never moved there (no expiry existed).
2. **Future-dated news/notices show immediately** — no `publishDate <= now` filter; no expiry.
3. **Events have no end date** — multi-day events can't be "ongoing"; classification is day-based on `eventDate` only (the Asia/Kolkata handling itself is correct).
4. Generic admin modules (Sports, Subjects, Calendars, Co-curricular) **cannot edit** existing records; school-calendar date parsing uses `new Date(string)` (UTC) and falls back to *now* when blank.
5. Academics admin edits never reach the public site (public pages read static content).
6. Server-action guards (`admin()` helpers) only check that a session exists; they don't re-check `isActive`/role in the DB (API routes do). A deactivated admin keeps write access until the JWT expires.
7. No rate limiting on the public enquiry form (honeypot only).
8. `content-actions.ts` revalidates `/campus-facilities`, a route that doesn't exist.
9. Enquiry phone/email normalisation strips `+` (international numbers lose the prefix).
10. Notice dates rendered with `toLocaleDateString()` without timezone → server-locale/UTC dependent.
11. Uncommitted staged work (`client-error-monitor`, `/api/client-errors`) and untracked production-backup scripts/tests sit in the tree, including `scripts/neon-production-leadership.psm1.bak`.

## 6. Proposed implementation plan (Phases 2–6)

Principles: additive migrations only, keep every existing model/route, extend before replacing.

**Phase 2 — schema & core**
- Extend `PublicationStatus` with `SCHEDULED`, `ARCHIVED`; add `publishAt`/`expiresAt` where needed; one shared `isPubliclyVisible()` helper used by every public query.
- New tables: `MediaAsset` (library + reference tracking, images & PDFs), `HomeSection` (type, order, enabled, JSON content), `Page` + `PageBlock`, `NavigationItem`, `SeoSetting` (global + per-entity fields), `AuditLog`, `EnquiryNote`, `AdmissionFaq`, `AcademicSection`.
- Additive columns: `Event.endDate/startTime/endTime/status`, `Notice.expiresAt/attachment`, `Facility.icon` + photo relation, `Sport.images/achievements`, `EnquiryStatus.CONVERTED`, `AdminRole.ADMISSION_MANAGER`.
- Backfill migration: seed `HomeSection` rows from today's `homeContent` so the homepage renders identically after deploy.
- Central `requireRole()` guard (DB re-check) for all server actions; audit-log writes.

**Phase 3 — admin**: Media Library, Homepage Builder (drag-drop order, enable/disable, preview), Page CMS, Navigation, SEO, Academics CMS, edit forms for the generic modules, PDF upload for Downloads/Notices, Enquiry search/filter/notes/CSV, user & role management, dashboard upgrades.

**Phase 4 — public**: replace `home-content.ts` reads with DB reads (with neutral fallbacks, never invented facts), dynamic nav/footer/header, sitemap/robots/JSON-LD, breadcrumbs, event list + calendar views with ongoing state, responsive polish.

**Phase 5–6 — QA & release report**: the 10 end-to-end workflows from the brief on an isolated database, then a release report.

## 7. Blocker that needs a decision before Phase 2

All database work (migrations, seed/backfill, admin CRUD tests, E2E tests) needs a database that is **not production**. The only configured `DATABASE_URL` is the Neon host. Running `next dev` or `prisma migrate dev` against it would write test data to, or migrate, the live school database. A local PostgreSQL 18 install exists at `C:\Program Files\PostgreSQL\18` and Docker is available, so an isolated dev database is feasible once approved.
