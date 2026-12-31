# Development progress

Last updated 31 December 2026.

**Tests on this date:** backend 355 of 355 passed, against PostgreSQL 16. Frontend 262
of 262 passed. The production build and lint finish without errors.

**Also run by hand, in Chrome at phone and desktop size:** every public and admin page
(no console errors, no sideways scrolling, one main heading each), and one complete
journey through the interface, from a parent's request to a tutor's application with an
uploaded document, approval, assignment, completion and a paid withdrawal. The migration
was run on a database with old data, and a backup was made, restored and compared.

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
| 12. Deployment | Prepared, not deployed | `Dockerfile`, `docs/DEPLOYMENT.md` |

## Database changes

One migration. It adds 14 tables, adds columns to three existing ones (accounts, tutor
profiles, requests), and renames two request statuses in place. No data is deleted.

## Not tested

- **`prisma migrate deploy` and the Docker image.** Prisma's migration program could not be
  downloaded where this was built, so the same SQL files were applied with `psql`. The first
  CI run and the first deployment will be the first real use of both.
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
- Editing the list of education levels. They are fixed in the code.
- Homepage sections other than its search title and description are edited in code.
- Personal Telegram notifications. Telegram alerts go to one team chat only.
- Chat between families and tutors. After accepting, the tutor gets the phone number.
- Object storage for files, needed only to run more than one copy of the app.
- Automatic error alerts.
- Backend in TypeScript. It is modern JavaScript with validation at every entry point.
  Converting it would have changed every file without changing what the site does.

Unused since the homepage was reordered, and safe to delete: `LearnerTutorConnection`,
`SubjectGrid` and their data files.
