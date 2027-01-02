# Development progress

Last updated 2 January 2027.

**Tests on this date:** backend 514 of 514 passed, against PostgreSQL 16. Frontend 555
of 555 passed. The production build and lint finish without errors.

**Also run by hand, in Chrome at phone and desktop size:** every public and admin page
(no console errors, no sideways scrolling, one main heading each), and one complete
journey through the interface, from a parent's request to a tutor's application with an
uploaded document, approval, assignment, completion and a paid withdrawal. The migration
was run on a database with old data, and a backup was made, restored and compared.

**On every pull request, GitHub also** applies the migrations with `prisma migrate deploy`, builds
the Docker image, starts it as `docs/DEPLOYMENT.md` describes, creates an administrator and signs in.

## By phase

| Phase | State | Where |
| --- | --- | --- |
| 1. Audit | Done | `docs/AUDIT.md` |
| 2. Database and backend | Done | Migration `20261231000000_marketplace_platform`, `src/lib` |
| 3. Accounts and permissions | Done | `modules/auth`, `modules/account`, `middleware/adminAuth.js` |
| 4. Tutor applications | Done | `modules/tutorProfile`, `modules/documents`, `modules/uploads` |
| 5. Requests | Done | `modules/requests/workflow.js`, `modules/assignments` |
| 6. International search and profiles | Done | `modules/tutors`, `features/discovery` |
| 7. Administration | Done except the items below | `modules/admin*`, `modules/finance`, `modules/content` |
| 8. Search engines | Done, registration is yours | `modules/seo`, `docs/SEO.md` |
| 9. Payments and notifications | Built, need your accounts | `modules/payments`, `lib/notify.js` |
| 10. Security, speed, accessibility | Done except the items below | `middleware/security.js` |
| 11. Automated tests | Done | `backend/tests`, `*.test.tsx`, `.github/workflows/ci.yml` |
| 12. Deployment | Running on Neon | `backend/hosting/neon`, `Dockerfile`, `docs/DEPLOYMENT.md` |
| 13. Learning centre and exams | Done, see below | `modules/learning`, `features/learning` |

### Learning centre

24 English lessons with 311 exercises, 192 words, a YouTube video each, listening, speaking
(recorded on the device only) and writing with model answers. 23 exam papers. Games, daily
points, streaks and a review queue that brings mistakes back after 1, 3, 7 and 21 days.

Checked in Chrome from sign-up to lesson to five finished exams, at phone size. 400 versions
of every paper are built and marked by the tests. A load test on one machine served 300
learners at once, about 990 requests a second, with no failures. Neon's free plan has its own
limits, and has not been load-tested.

Known limits:

- Writing and speaking are not marked. Learners compare with a model and a checklist.
- Listening uses the device's own voice, so quality varies by phone.
- Most school subjects draw on a bank of 16 to 22 questions, so they repeat after a few tries.
  Have a teacher of each subject review them and add more.
- There are no papers in Amharic or other local languages yet.

### Request wizard, prices per market, About and How it works

- Requests are made in 11 short steps. Countries, school systems, levels, subjects and goals
  come from the database.
- Tutors price in birr and in US dollars, and each visitor sees the price for their market.
- Admin has analytics, a matching page, and the figures shown on the homepage.
- **Testimonials are built but hidden.** Set `TESTIMONIALS_CONFIRMED` to `true` in
  `testimonialData.ts` once every quote is from a real person who agreed to be named.
- **Some About photos and founder details are missing**, so those parts stay hidden. Add the
  files and list them in `frontend/src/content/aboutImages.ts`.
- A homepage figure typed in by an administrator replaces the real count and looks the same
  to visitors, so enter only true ones. Each change is in the audit log.

## Database changes

`20270103000000_request_wizard_and_market_prices` adds the reference tables and tutor prices.
See `docs/DEPLOYMENT.md` for what happens to old rates.

Two earlier migrations. `20270102000000_learning_centre` adds four tables. The first one adds 14 tables, adds columns to three existing ones (accounts, tutor
profiles, requests), and renames two request statuses in place. No data is deleted.

## Not tested

- **Chapa with real money or a test account.** It was tested against a stand-in written from
  Chapa's documentation.
- **Real email, Telegram and Google sign-in.** All need your credentials.

## Still open

Needs a decision or an account from the business:

1. Hosting, domain and an email account. Without email there is no password reset.
2. Chapa account and keys. There is no gateway for cards from other countries yet.
3. Privacy policy and terms. The site stores identity documents and information about
   children, so have these written, including how long documents are kept, **before launch**.
4. Read the nine starter FAQs and the About page and correct anything that is not how you work.
5. The university logos were taken off the homepage. If you can name a tutor for each one,
   add `<UniversityTrustStrip />` back to `HomePage.tsx`.

Not built:

- **Amharic.** Dates, numbers, currencies and country names follow the page language, and
  Amharic text works in names, search and addresses. The interface wording is still written
  directly in English in each page and has to be moved into translation files first.
- Editing school systems and levels in the admin area. They are in `prisma/onboardingConfigData.js`.
- Homepage sections other than its search title and description are edited in code.
- Personal Telegram notifications. Telegram alerts go to one team chat only.
- Chat between families and tutors. After accepting, the tutor gets the phone number.
- Automatic error alerts.
- Backend in TypeScript. It is modern JavaScript with validation at every entry point.
  Converting it would have changed every file without changing what the site does.

Unused since the homepage was reordered, and safe to delete: `LearnerTutorConnection`,
`SubjectGrid` and their data files.
