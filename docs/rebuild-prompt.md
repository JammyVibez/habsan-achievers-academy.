# Rebuild Prompt — School Management App + Website

Copy everything inside the block below into a new chat with an AI coding agent.
Replace the values in **brackets** with your new school's details.

---

## THE PROMPT

You are a senior full-stack engineer. Build a complete school website and school management system for **[NEW SCHOOL NAME]**, inspired by a working product called Habsan Achievers Academy. Reuse the same features, rules and design described below, but use the new school's name, logo, colours and content. Build it step by step and check that `tsc --noEmit` and `npm run build` pass at the end.

### 1. Tech stack (keep the same)

- Next.js 14 (App Router) + React 18 + TypeScript.
- Tailwind CSS v4 with `@theme inline` tokens in `app/globals.css`, plus shadcn-style UI parts built on Radix primitives (button, card, tabs, dialog, select, table, toast via `sonner`, etc.). Icons: `lucide-react`.
- Prisma 6 + PostgreSQL (Supabase Postgres works). Use `DATABASE_URL` and `DIRECT_URL`.
- Auth: custom session. No auth library. Passwords hashed with `bcryptjs`. Session token = base64 JSON `{userId, role, mustChangePassword, exp}` signed with HMAC-SHA256 (`AUTH_SESSION_SECRET` or `NEXTAUTH_SECRET`), stored in an httpOnly, sameSite=lax, secure-in-production cookie named `haa_session` (rename for the new school if you like), 7-day expiry. Verify with timing-safe compare.
- Fonts: self-hosted `.woff2` files in `app/fonts/` loaded with `next/font/local`. Do NOT use `next/font/google` (it crashes Vercel builds). Fonts: Inter (body), Poppins (labels/UI), Playfair Display (headings).
- File uploads: Supabase Storage (`@supabase/supabase-js`, service role key on the server only, bucket from env).
- Excel: `exceljs` (student import / result export).
- PDF/print: `html2canvas` + `jspdf`, both loaded with dynamic `import()` only when needed.
- Validation: `zod` + `react-hook-form`. Charts: `recharts`. Dates: `date-fns`.
- Deploy target: Vercel. Keep secrets in env vars only; never hard-code credentials.

### 2. Brand and design system

Create a calm, premium, institutional look: warm ivory paper background, deep forest green, soft gold accents, serif display headings.

- Colour tokens (CSS variables in oklch): background warm ivory `oklch(0.986 0.008 95)`, foreground dark green `oklch(0.24 0.03 155)`, primary deep forest `oklch(0.34 0.062 157)`, secondary sage tint, gold accents. Named brand colours: `forest #0b3d2c`, `forest-deep #072a1e`, `forest-soft #14523c`, `cream #fbf6ea`, `cream-deep #f4ecda`, `gold #c9a24a`, `gold-soft #e3c98c`, `gold-deep #a5812f`.
- Report card palette: `--forest #0b3d24`, `--forest-deep #082a19`, `--forest-soft #16573a`, `--gold #b98a2e`, `--gold-soft #e7c87f`, `--ink #14231b`, `--muted #5b6b60`, `--line #d6ddd4`, `--paper #fffdf8`.
- Reusable CSS classes: `.eyebrow` (tiny uppercase gold label with letter spacing), `.btn-gold`, `.btn-forest`, `.btn-outline-light`, `.surface-cream`, `.hairline-gold`, `.hero-wedge` (curved cream wedge at the bottom of hero).
- Layout style: public site has a dark green header/hero with gold calls to action and cream sections; dashboards have a dark forest sidebar with white text, gold active item marker, grouped nav labels, and a bottom tab bar on mobile (Dashboard, Students, Staff, Results, Settings for admin). Cards are white with thin borders and soft shadows.
- Change the school name, short name, address, phones, motto and logo in ONE place: a `lib/school-brand.ts` file exporting `SCHOOL_BRAND` (name, shortName, address, phones[], motto, logoPath, logoPrintPath, reportTitle, brandGreen). Every page, sidebar, report card and PDF reads from it. Put the school logo in `public/` and use it in the header, login, sidebar, watermark and report card crest.

### 3. Roles and authentication

Roles: `admin`, `teacher`, `student` (enum also has `guest`).

- Login page accepts email OR admission number for students. Show/hide password. On success set the session cookie and send each role to its dashboard: `/admin`, `/teacher`, `/student`.
- Force a password change when `passwordMustChange` is true (first login, admin-created accounts, reset passwords).
- Routes `/admin/*`, `/teacher/*`, `/student/*` must be protected on the server (layout or middleware): no session → redirect to `/login`; wrong role → `/unauthorized`.
- API routes must check the session themselves: admin-only APIs use a `requireAdminFromRequest(request)` helper (401/403 JSON); teacher/student APIs check role and ownership. Never trust a role sent from the client.
- Admin can create users, reset passwords, deactivate accounts. Logout clears the cookie and returns to `/` or `/login`.
- Write an audit log entry for important admin actions (create/update/delete of students, teachers, results, admissions decisions, promotions, PIN changes) with actor, action, entity, old/new values.

### 4. Data model (Prisma + PostgreSQL)

Use cuid ids and snake_case table/column mapping. Models and key fields:

- **User**: email unique, passwordHash, role enum, firstName, lastName, phone, avatarUrl, isActive, passwordMustChange, timestamps. Relations to Student/Teacher.
- **Student**: userId unique (cascade), admissionNumber unique, classLevel, section?, dateOfBirth, gender (Male/Female), address?, parentGuardianName, parentGuardianPhone, parentGuardianEmail?, emergencyContact?, bloodGroup?, medicalConditions?, admissionDate, status enum (active/suspended/graduated/withdrawn), timestamps.
- **Teacher**: userId unique, staffId unique, qualification?, specialization?, homeroomClass?, dateOfJoining, employmentType enum (full_time/part_time/contract), salary? Decimal(10,2), address?, emergencyContact?, status enum (active/on_leave/terminated), timestamps.
- **Subject**: name unique, code unique, description?, isActive.
- **TeacherSubject**: teacherId, subjectId, classLevel; unique (teacherId, subjectId, classLevel). Defines which teacher teaches which subject in which class.
- **AcademicSession**: sessionName (e.g. "2025/2026"), startDate, endDate, isCurrent.
- **Term**: sessionId, termName ("First Term" / "Second Term" / "Third Term"), startDate, endDate, isCurrent; unique (sessionId, termName).
- **Result**: studentId, subjectId, sessionId, termId, ca1 Decimal(5,2) default 0, ca2 default 0, exam, total, grade?, remark?, teacherId?, timestamps; unique (studentId, subjectId, sessionId, termId).
- **Attendance**: studentId, date, status enum (present/absent/late/excused), remarks?, markedById?, createdAt; unique (studentId, date).
- **StudentClassHistory**: studentId, previousClass?, newClass, action, sessionId?, note?, changedById, createdAt (promotions, class changes).
- **AuditLog**: userId?, action, entityType, entityId?, oldValues Json?, newValues Json?, ipAddress?, userAgent?, createdAt.
- **PinOrder**: studentEmail, pinType enum (admission/result), amount, paymentMethod, paymentStatus enum (pending/paid/failed), paymentReference?, timestamps.
- **IssuedPin**: pinCode unique, pinType, status enum (active/used/expired), expiresAt, studentEmail?, pinOrderId?, usedAt?, createdAt.
- **AdmissionApplication**: applicationRef unique, firstName, lastName, dateOfBirth, gender?, classLevel, previousSchool?, address?, parentName?, parentPhone?, parentEmail, parentAddress?, emergencyContact?, relationship?, bloodGroup?, medicalConditions?, allergies?, admissionPin?, status ("pending"/"approved"/"rejected"), documentMeta Json?, timestamps.
- **SiteContentBlock**: key unique, payload Json (CMS blocks: hero_carousel, principal_message, about_us, contact_info, core_values, admissions_info, id_card_design, system_settings, class_catalog).
- **GalleryItem**: type "image"|"video", mediaUrl, thumbnailUrl?, title, caption?, category, sortOrder, isActive.
- **Message**: senderId, recipientId, subject?, body text, readAt?, createdAt (in-app messaging between users).
- **Product**, **Order**, **OrderItem**: school marketplace (name, description, category, price, stock, imageUrl, isActive; order with reference, status, total, note; items with quantity and unitPrice).
- **LearningResource**: title, description?, type, url, subjectId?, classLevel?, createdAt.
- **Assignment**: title, instructions, subjectId?, classLevel?, dueDate, createdById, createdAt.
- **Notice**: title, content, targetAudience enum (all/students/teachers/parents), targetClass?, priority enum (low/medium/high/urgent), isPublished, publishedAt?, expiresAt?, createdById.

Class list: Nigeria-style catalogue stored in the `class_catalog` CMS block and editable by admin; default: Pre-Nursery, Nursery 1-2, Primary 1-6, JSS 1A-C, JSS 2A-C, JSS 3A-C, SS 1A-C, SS 2A-C, SS 3A-C. Never let a database failure leave the class picker empty — fall back to the default list.

Seed script must create: admin user, one academic session + current term, the subject list, one demo teacher with subject/class assignments, one demo student, sample CMS content. Use env vars for the initial admin email/password or document the seed credentials clearly.

### 5. Public website features

All public pages read CMS content from `SiteContentBlock` and public APIs, and must still render if the database is down (use defaults).

- **Home**: hero carousel (slides managed in CMS), school introduction, core values, principal's message, quick links to admissions, results checker, gallery, noticeboard, e-learning, news/notices strip, contact section, footer with contact info and motto.
- **About / Our Story**: about text, mission, vision, core values, principal's message, stats.
- **Admissions**: information page (requirements, process, fees text from CMS) and an **Apply** form. The form needs an admission PIN (issued by admin/from pin shop), collects student + parent/guardian details, date of birth, class applied for, previous school, medical info, and optional document metadata. Save as pending application and show a success page with the application reference. Validate with zod on client and server.
- **Gallery**: filterable image/video gallery from GalleryItem (categories, active only, sorted).
- **Noticeboard**: published, non-expired notices for the public (all audience), priority badges.
- **E-learning**: public/student view of learning resources and assignments.
- **Marketplace**: public product list with images, price and stock; signed-in students can place orders; admin manages products and orders.
- **Pin shop**: buy an admission or result PIN (order created, payment flow can be a simple dev-complete flag or manual confirmation; never fake real payment).
- **Results checker**: a student/parent enters a result PIN and student details (e.g. admission number and session/term or name) to view the result. Validate that the PIN is active, not expired, matches its type, and mark it used when it is consumed. Show the report card view. Also keep a simple result checker by admission number where the school wants it.
- **Contact**: contact info, phones, address, map-free simple layout.
- **Login** page and **Offline** page. PWA manifest + basic service worker/manifest so the app installs and shows the offline page.
- Metadata, favicons, PWA icons and theme colour (`#0B4D2C`) in `app/layout.tsx`.

### 6. Admin console features

Sidebar groups: Overview (Dashboard) · People (Students, Teachers, Users) · Academics (Classes, Subjects, Results, E-learning) · Admissions (Applications, PIN codes) · School (Noticeboard, CMS content, Marketplace, Messages, ID card) · System (Settings).

- **Dashboard**: counts of students, teachers, classes, pending applications, results uploaded, recent notices/messages, quick actions. Charts with recharts.
- **Students**: searchable/filterable list by class and status; add student (creates User + Student in one transaction, admission number auto-generated like `HAA/2026/001` using a sequence helper); edit; view profile; import from Excel/CSV with validation and a row-by-row error report; promote students to the next class for a session with history records; change class; suspend/withdraw/graduate; bulk operations page.
- **Teachers**: list, add teacher (creates User + Teacher with staff ID), edit, assign subjects and classes (TeacherSubject), status changes.
- **Users**: list all accounts, filter by role, add user, reset password (sets mustChangePassword), activate/deactivate.
- **Classes**: manage the class catalogue list (add, rename, remove, reorder) saved in CMS.
- **Subjects**: list, add, edit, activate/deactivate.
- **Admissions**: list applications with status filter; approve creates the Student + User account (with generated password or email placeholder and mustChangePassword) and marks application approved; reject with reason. Sending email is optional — if no email service, show the credentials once to the admin.
- **PIN codes**: generate batches of admission/result PIN codes (unique, readable format, expiry), view stats (total/active/used/expired), view list and filter, view generation history, revoke/expire pins.
- **Noticeboard**: create/edit/publish/unpublish/delete notices with audience, target class, priority, publish date and expiry.
- **CMS content**: editors for hero carousel slides (image upload, heading, subtext, order), principal's message (text + photo), about us, core values, contact info, admissions info, ID card design (colours, fields, message), gallery images/videos (add by upload or URL, category, order, active). Media upload field uses the Supabase upload API.
- **Marketplace admin**: add/edit products (name, price, stock, category, image, active), view orders and update order status.
- **Messages**: inbox/sent/thread view to message users, unread counts.
- **ID card**: preview and print student/teacher ID cards using the CMS design (school logo, name, photo placeholder, admission/staff number, class/role, blood group/emergency contact for students).
- **Settings**: academic sessions and terms (create session with start/end dates, create terms inside it, set current session and current term — only one current at a time), general school settings, system settings (e.g. pin purchase dev-complete flag, result checker options), change password.
- **Results** page with tabs:
  1. **Overview**: summary of total students, uploaded results, pending results, average score, breakdown by class and by subject (count, average, highest, lowest).
  2. **Upload results**: same result upload component that teachers use (admin can pick any class/subject/teacher).
  3. **Manage results**: filter by session, term, teacher, class; table of rows; edit score; delete; export (Excel); view details.
  4. **Report cards**: select class, session and term to generate all report cards and open a print window ("Print / Save all as PDF").
  5. **Bulk Print**: the full Bulk Result Printing feature described in section 9. Admin only.

### 7. Teacher and student areas

Teacher pages: Dashboard (classes, subjects, counts, recent activity), Results upload (choose assigned subject/class/session/term, search a student, enter CA1, CA2 and Exam, auto total/grade, save one student or save the whole class, update existing results), Manage results (edit only results they uploaded or results for their assigned subject+class), Students (list students in their classes with search), Attendance (pick class and date, mark present/absent/late/excused, save), Subjects (their subject/class assignments), Chat (message admin/colleagues), ID card, Profile, Settings (change password).

Student pages: Dashboard, Results (report card view per session/term with print/download), Subjects (learning resources and assignments for their class), Attendance (their own attendance summary and history), Marketplace, Chat, ID card, Profile, Settings. Onboarding page after first login if profile is incomplete.

### 8. Results, grading and report card rules

**Score entry**: each subject result has CA1 out of 20, CA2 out of 20, Exam out of 60. Total = CA1 + CA2 + Exam (out of 100), rounded to 2 decimals. Grade is computed from the total; a subject remark defaults from the grade.

**Grading scale (Nigerian)**:
| Score | Grade | Remark | Grade point |
|---|---|---|---|
| 80–100 | A | Excellent | 5 |
| 70–79 | B | Very Good | 4 |
| 60–69 | C | Good | 3 |
| 50–59 | D | Pass | 2 |
| 40–49 | E | Fair | 1 |
| 0–39 | F | Fail | 0 |

**Calculations (put them in ONE shared server module used by single card, bulk cards and PDFs)**:
- Per subject row: total, grade, remark, subject minimum, maximum and class average across all active classmates who took that subject in the same session+term, and subject position (competition ranking: sorted descending, index of first equal score + 1, shown as `3rd / 24`, use `—` when unknown).
- Total Final Score = sum of subject totals. Average Score = total / number of subjects, rounded to 2 decimals.
- GPA = average of grade points, rounded to 1 decimal. Overall Grade from GPA: ≥4.5 A, ≥3.5 B, ≥2.5 C, ≥1.5 D, else F.
- Class position = competition rank of the student's Total Final Score among active classmates' final totals, shown as `3rd / 24`. Also compute class lowest and class highest final score.
- Overall Remark = PASS when average ≥ 50, else FAIL.
- Principal's comment by average: ≥70 "A Very Good Result, keep it up."; ≥50 "A Good Result. Work harder for higher scores."; if overall grade F or average < 40 "Poor Result. Extra effort is required next term."; else "Fair Result. Improve in weaker subjects."
- Default class teacher comment: "Satisfactory progress this term." (allow override if you add fields).
- Attendance counts come from Attendance rows inside the term's start–end dates: days present, absent, late (excused goes to absent or ignore). Conduct defaults to "Good". School closed / next term begins default to "—" unless you add settings for them.

**Performance rule**: build report cards for many students with a fixed number of database queries. For a batch of students, load the term once, the students with their results once, classmates once, all class results once, attendance once (5 queries total), then compute every card in memory. A class of 40 students must cost the same 5 queries as one student.

**Report card page design** (A4, exactly one printed page per student):
- Screen: centred white paper sheet on a light grey background with a soft shadow; the print stylesheet below makes each sheet one A4 page.
- Layers inside `.sheet`: two thin decorative border frames inset 5 mm (gold, 55% opacity) and 6.6 mm (green, 28% opacity); a large centred school-logo watermark (width 132 mm, max 90%, opacity 0.2, multiply blend, contrast 1.05) behind the content; content layer on top.
- Masthead (3 columns): school crest in a white rounded box with a subtle gold inset ring (left, 24×27 mm, logo 21 mm wide); centre: school name in uppercase serif 21px, deep forest, a 46 mm gold rule with a small rotated gold diamond in its middle, address (bold green 10.5px), `TEL: ...` (9.5px grey), motto in uppercase gold 9px with wide letter spacing; right: a term card with a 3px green top border showing "Session" label + session name, "Term" label + term name.
- Banner title: a centred pill with a green gradient background, white bold uppercase text with wide letter spacing, flanked by fading gold horizontal lines. Text comes from the term: First Term → **NEW TERM RESULT**, Second Term → **MID TERM RESULT**, Third Term → **END OF TERM RESULT** (fallback "END OF TERM RESULT"). Put this mapping in one helper `reportTitleForTerm(term)`.
- Identity section: 3×2 grid of facts (Student's Name, Admission No, Class, Class Position, School Closed, Next Term Begins) with tiny uppercase grey labels and bold values; on the right a dashed student photo placeholder box.
- Four metric cards in a row: Total Final Score, Average Score, GPA · Grade, and a featured dark-green card with a gold corner wedge showing Overall Remark. Values in serif 16px.
- Remark strip between two thin lines: Class Lowest, Class Highest, Attendance (present · absent · late), Conduct, and a PASS/FAIL pill (green/red).
- Results table (full width, 11 columns): Subjects (23%), CA1/20 (7%), CA2/20 (7%), Exam/60 (8%), Total/100 (9%), Min (7%), Max (7%), Class Avg (8%), PosT (8%), Remark (11%), Grade (5%). Green gradient header with white 7.5px uppercase text and a 2px gold bottom border; zebra rows; subject name bold deep green; total cell has a light gold background and bold text; grade is a coloured badge (A green, B blue, C amber, D orange, E grey, F red). Empty state row: "No subject results recorded for this term".
- Key to Ratings box: gold left border, lists `A 80–100`, `B 70–79`, ..., `F 0–39`.
- Two comment boxes side by side with gold uppercase labels: "Class Teacher's Comment" and "Principal's Comment", italic serif text, min height 26 mm. They flex to fill leftover space.
- Signatures row: Class Teacher signature line, a round rotated official school stamp (school short name, "Official", date) in the centre, Principal signature line labelled "Principal — Signed" when signed. Footer line: "This result is issued by [SCHOOL NAME] and is valid without alteration · Printed [date]".
- Print CSS (critical):
  - `@page { size: A4 portrait; margin: 0; }`
  - In `@media print`: reset html/body margin and padding to 0, white background, hide action buttons; `.sheet { width: 209.5mm; height: 296.5mm; min-height: 0; margin: 0 auto !important; padding: 9mm 10mm 9mm; box-shadow: none !important; overflow: hidden; break-inside: avoid; page-break-inside: avoid; break-after: page; page-break-after: always; }`; last sheet gets `break-after: auto; page-break-after: auto;`; `.content` gets `min-height: 0; height: 100%`. This guarantees one card = one A4 page and never two. Turn on `-webkit-print-color-adjust: exact; print-color-adjust: exact;`.
- Screen action buttons above the sheet: "Print / Save as PDF" (`window.print()`) and "Close". Support an `autoPrint` option that calls `window.print()` shortly after load.
- On-screen report card React component can mirror the same look with Tailwind, but the print/PDF output must come from the HTML generator above so screen, print and PDF match.

### 9. Result entry draft saving (teacher and admin upload form)

- Save typed scores to `localStorage` under one key (e.g. `haa-result-draft-v1`), keyed by session + term + class + subject, with a context key and timestamp. Debounce saves (~500 ms) on every keystroke.
- On page open, restore the latest matching draft into the form and show a clear notice ("Draft restored" with a Dismiss button). Skip restoring when the page was opened for a specific student prefill, or when the form was opened from a specific subject/class link if that would be confusing.
- Clear the saved rows for a student when that student's result is saved to the server, and clear the whole draft when the full upload succeeds or the user clicks "Clear scores". Never bring back rows that were already saved in this session.
- Never block typing when storage is unavailable or full; the form must still work.

### 10. Bulk Result Printing (admin only, fast)

A 3-step tool inside Admin → Results → Bulk Print:

1. **Choose students**: filters for session, term, class, and a search box; class chips to switch class quickly; load the student list for the chosen class(es) or across classes. Group students by class with checkboxes. Students with no results for the chosen session/term are shown but disabled ("No results"). Buttons: Select all shown, Select class, Clear. Show count selected.
2. **Generate**: buttons **Bulk Print** (opened print-ready view), **Download combined PDF** (one file, one page per student), **Download individual PDFs** (one file per student, neatly named), and a **Stop** button while running. Show a progress bar with current student and percentage.
3. **Report**: list each student with status: `ready`, `skipped` (no results), or `failed` (with reason). Never print or include the same student twice and never miss a selected student. Per-row "Download PDF"; after completion also offer "Download combined PDF again", "Download all files", and "Open the print view again".

Server API (`/api/admin/results/bulk-print`, admin only):
- `GET`: returns sessions, terms, classes, and students (filters: classLevels, search, sessionId, termId), each with `hasResults` and `resultCount`.
- `POST`: takes `{ studentIds, sessionId, termId }`, max 50 students per request (reject more), builds cards with the shared 5-query report card builder, returns `{ logoSrc, logoPath, termName, results: [{ studentId, studentName, className, html, status, reason }] }`. Resolve the asset origin from `x-forwarded-host`/`x-forwarded-proto` but also return `logoPath` so the client can rebuild the logo URL from `window.location.origin`.
- Client requests in batches of 25 students so large classes stay fast and the UI stays responsive.

Client PDF pipeline (fast and exact):
- Load `html2canvas` and `jspdf` with dynamic `import()`.
- Use ONE hidden iframe for all cards. For each card, set `iframe.srcdoc` (or write the HTML), wait for `load` and fonts/images, then read `iframe.contentDocument`. Do NOT cache the document object across loads — a `srcdoc` write replaces it. Fetch the school logo once as a data URL and swap every `<img src>` to that data URL (or let it load from the already-warm cache) so the canvas is never blocked by missing images.
- Capture the `.sheet` element with `html2canvas` at scale `1.75`, `useCORS: true`, `backgroundColor: '#ffffff'`, then add it to jsPDF as JPEG quality 0.9 on an A4 portrait page (210 × 297 mm). Fit the image inside the page without stretching or cropping; if the ratio is narrower than A4, centre it. One card = one PDF page. Reuse one jsPDF instance for the combined file and separate instances for individual files.
- Yield to the browser between cards (`await new Promise(r => setTimeout(r, 0))`) so the progress bar updates and Stop works.
- Generate object URLs for downloads and revoke them after download. Sanitise file names (e.g. `Class_StudentName_Result.pdf`).
- Print view is a self-contained HTML document: all card sheets plus a floating top bar with "Print / Save all as PDF" and "Close". Rewrite the logo to an absolute client-origin URL because the popup starts as `about:blank`. Use the same one-page-per-sheet print CSS as the report card, with `.sheet { break-after: page; page-break-after: always; margin: 14px auto; }` on screen and `break-after: auto` on the last sheet.

### 11. PINs, admissions, marketplace, messages, e-learning

- **PIN codes**: generate random readable codes (e.g. groups of uppercase letters/digits), unique, with type (admission/result), expiry date, optional student email. Admins generate them in batches and see stats/history. A PIN changes to `used` when it is consumed (admission approved or result viewed); expired pins fail validation. Buy flow: create a PinOrder (pending), and only mark it paid on a real or manually confirmed payment; a dev-complete flag env var may auto-complete orders in development only.
- **Admissions**: public apply form requires a valid, unused admission PIN. On submit store a pending AdmissionApplication with a human-readable reference (e.g. `HAA-ADM-2026-0001`). Admin approve creates the student account in a transaction and marks the PIN used; reject stores the decision. Show the application reference on success.
- **E-learning**: admins/teachers add resources (title, type, URL, subject, class) and assignments (title, instructions, subject, class, due date). Students see the resources and assignments for their class.
- **Messages**: any signed-in user can message another user; list inbox/sent, unread badge, mark as read when opened.
- **ID cards**: design settings in CMS; print view for one card or a class, A4 layout with several cards per page.
- **Offline support**: a network status provider shows an offline banner; a small IndexedDB queue stores failed form submissions (with retries, max 5) and retries them when the browser is back online, with a visible "pending" indicator. Provide an `/offline` fallback page and a PWA manifest.

### 12. Environment variables

Document these in `.env.example` (no real values): `DATABASE_URL`, `DIRECT_URL`, `AUTH_SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, and any optional flags like `PIN_PURCHASE_DEV_COMPLETE`. Never commit `.env` or secrets. The service role key stays server-side only.

### 13. Quality bar and acceptance checks

- `npx tsc --noEmit`, `npx next lint`, and `npm run build` must pass with no errors.
- Seed data works and login works for admin, teacher and student.
- A teacher can upload results for a class, see auto totals/grades, refresh mid-entry and get the draft back, then save and lose the draft.
- An admin can view result summaries, manage results, generate a class report card print view, and use Bulk Print to produce a single PDF (1 page), a combined PDF (1 page per student, no duplicates or missing students), and individual PDFs, with progress and a status report.
- A printed report card is exactly one A4 page, with the correct banner title for the term, visible watermark, all sections in place, and nothing clipped (test with 12 subjects).
- Student and parent flows: apply with an admission PIN, check a result with a result PIN, see notices, gallery, e-learning and marketplace.
- Every admin/teacher/student page checks the session on the server; direct URL access by the wrong role is blocked.
- Mobile layouts work: sidebars collapse, admin bottom tab bar shows, tables scroll horizontally.

**For the new school**: set `SCHOOL_BRAND` to the new school's name, short name, address, phones, motto and logo; change the colour tokens if the school wants a different palette; change the seed admin/teacher/student demo accounts; update metadata, PWA icons, seeded classes, subjects and CMS defaults. Keep the report card layout, grading rules and pipeline unless the school asks for different ones.

---

## NOTES FOR YOU (not part of the prompt)

- Save your school logo as `public/<logo-file>` and put its path in `SCHOOL_BRAND.logoPath` and `logoPrintPath`.
- Change the cookie name and `localStorage`/IndexedDB names if you like; they do not affect behaviour.
- The prompt is written in simple English so another AI can follow it step by step.
