# Tedor Tutors

A tutoring marketplace for Ethiopia and beyond. Students and parents find tutors
or send a request, tutors apply and take on assignments, and administrators
review, match and keep the books.

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4, React Router
- **Backend**: Node.js, Express 5, Zod
- **Database**: PostgreSQL 16 with Prisma 7

| Read this | For |
| --- | --- |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Putting it online, HTTPS, updates, backups |
| [docs/SEO.md](docs/SEO.md) | Search Console, Bing, sitemap, monitoring |
| [docs/AUDIT.md](docs/AUDIT.md) | What was found in the original code and what was done |
| [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) | What is built, tested and still open |

## Run it on your computer

You need Node.js 20.19 or newer (22 recommended) and PostgreSQL 16.

**1. Create the database**

```bash
sudo -u postgres psql -c "CREATE ROLE tedorpath LOGIN PASSWORD 'choose-a-password';"
sudo -u postgres psql -c "CREATE DATABASE tedorpath OWNER tedorpath;"
```

**2. Start the backend**

```bash
cd backend
cp .env.example .env        # then put your password in DATABASE_URL
npm install
npm run setup               # applies the database migrations
npm run db:seed:base        # subjects and starter FAQs
npm run db:seed             # optional: demo tutors, refuses to run in production
npm run admin:create -- --email you@example.com --name "Your Name"
npm run dev                 # http://localhost:4000
```

**3. Start the frontend** in a second terminal

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Sign in at `/login` with the administrator you created. You land on `/admin`.

To see the site as search engines do, build the frontend and let the backend
serve it: `npm run build` in `frontend`, then in `backend` run
`FRONTEND_DIST=../frontend/dist npm start` and open http://localhost:4000.

## Who can do what

Permissions are enforced by the API. The frontend only hides what would fail.

| | Can |
| --- | --- |
| Visitor | Search tutors, read public pages, send a request or a message |
| Student, parent | Follow their own requests, manage their children, pay when online payment is on |
| Tutor | Edit their profile, keep private documents, answer assignments offered to them, ask for withdrawals |
| Administrator | Review tutors, match requests, manage accounts, money and content, read the audit log |

`accountType` (student, parent, tutor) is what people say about themselves and
grants nothing. `role` (`CLIENT`, `TUTOR`, `ADMIN`) is what the API checks. It is
only ever changed by approving a tutor, by another administrator, or by
`npm run admin:create`.

## How a request moves

```
PENDING > REVIEWING > MATCHING > TUTOR_ASSIGNED > ACCEPTED > IN_PROGRESS > COMPLETED
                         ^______________|  tutor declines          CANCELLED from any live state
```

`TUTOR_ASSIGNED` and `ACCEPTED` cannot be set by hand: they follow from offering
the request to a tutor and from that tutor accepting. A tutor sees the family's
phone number and address only after accepting. The rules are in
`backend/src/modules/requests/workflow.js`.

## Prices per market

A tutor sets a price for Ethiopia in birr and a price for everywhere else in US dollars.
Each visitor sees one of them. The server chooses it from the country on their
account, then the country they gave in an earlier request, then where they are browsing
from, and birr if none is known. Nothing is ever converted. An older
profile with no price in that market shows none. The rules are in `backend/src/modules/onboarding` and
`modules/tutors/service.js`.

## Money

The ledger only grows. The database refuses to change or delete an entry, and a
mistake is corrected with a reversal. Amounts are exact decimals, kept in the
currency they happened in, and different currencies are never added together.

Online payment uses Chapa and stays off until `CHAPA_SECRET_KEY` is set. A
payment is recorded only after the server has asked Chapa and the amount and
currency match. Withdrawals are recorded, not sent: staff transfer the money
themselves and then mark it as paid.

## Google sign-in

The authorization-code flow with PKCE, driven entirely by the API. The button
on `/login` and `/register` is a plain link to `/api/auth/google`; the browser
holds no client id, no secret and no OAuth state.

- **CSRF + replay protection.** A random `state` and a PKCE `code_verifier` are
  generated per attempt and stored server-side in the `login_flows` table
  (hashed), so neither can be forged by the client. The flow row is deleted the
  moment it is used, which is what makes a callback URL single-use, and it
  expires after five minutes.
- **One person, one account.** A Google identity is keyed on Google's `sub`, so
  an account can only ever belong to one Tedor user. If somebody who already has
  a password account signs in with Google at the same address, the provider is
  **linked** to that account rather than creating a rival one. Linking only ever
  happens on a **verified** email: an unverified address is refused rather than
  used to claim somebody's email.
- **Failures are the API's to explain.** The callback redirects back to the
  website with a short code (`?authError=…`), and the login page turns that into
  a sentence. Google's own error text and the client secret never reach the
  browser.

Configuring it, all backend-side:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | to enable | OAuth client id |
| `GOOGLE_AUTH_ENABLED` | no (on) | `false` hides Google from the sign-in pages |
| `GOOGLE_CLIENT_SECRET` | no | Only for a confidential "Web application" client |
| `GOOGLE_REDIRECT_URI` | no | Overrides the callback URL (see below) |
| `FRONTEND_URL` | no | Where the browser is sent after sign-in |

**Google is currently switched off** (`GOOGLE_AUTH_ENABLED=false` in
`backend/.env`) because its redirect URI is not registered in the Google Cloud
console yet. The sign-in pages read `/api/auth/providers` and show a provider
button only when the server says it is usable, so nothing half-configured is
offered to a visitor. Flip the flag to `true` — no code change, no rebuild — once
`npm run auth:check` says Google accepts the redirect URI.

**The callback must be answered on the origin the app is served from.** The
session cookie is set by whoever answers the callback, and a browser only sends
cookies back to the origin that stored them — so a callback answered on the API's
own host leaves the visitor apparently signed in but not actually holding a
session. The dev server and nginx both proxy `/api` and forward the original
host, so the app derives that origin from `x-forwarded-host` and the whole
conversation happens on the app's own origin. When the API has its own host in
production there is no proxy, the API answers the callback, and the app sends
the cookie back with `credentials: 'include'`.

**Check it at any time:**

```bash
cd backend && npm run auth:check
```

That asks the app which redirect URI it will use and asks Google whether it is
registered, so a failure reads as "add this one line" rather than a guess:

```
  redirect URI  http://localhost:5173/api/auth/google/callback
  ✗ Google does not recognise this redirect URI.
```

Register it in the Google Cloud console (APIs & Services → Credentials → your
client → *Authorized redirect URIs*), matching character for character, then run
the command again. If Google accepts it but refuses a particular account, the
app is still in the **Testing** publishing status and that account has to be
listed under *OAuth consent screen → Test users*.

## Learning centre

`/learn` is a 24-lesson English course (A1 to B2) with games and a review queue. `/exams`
has 23 timed papers: a level test, Ethiopian Grade 6, 8 and 12 subjects, and SAT, IELTS,
TOEFL and Duolingo style practice. Both work without an account; an account saves progress.

The content is plain text in `backend/src/modules/learning/content`. To add a question,
add a line: `question | right answer | wrong | wrong | wrong | explanation`. Maths and
physics questions come from `generators.js` with new numbers each time. Exam answers stay
on the server until a paper is handed in. `npm test` checks every lesson and paper.

All questions are original. Do not paste in real past papers without permission.

## Project layout

```
backend/
  prisma/            schema, migrations and seeds
  scripts/           admin:create, auth:check
  src/lib/           shared helpers: storage, mail, notifications, audit
  src/middleware/    administrator check, rate limits, origin check
  src/modules/       one folder per area; seo/ renders pages for search engines
  tests/             run against a real PostgreSQL database
frontend/src/
  app/               routes and page metadata
  components/        shared building blocks and homepage sections
  features/          one folder per area, matching the backend
docs/  scripts/      guides, backup and restore
```

A new public page needs two things: a route in `frontend/src/app/router.tsx` and
a description in `backend/src/modules/seo/pages.js`.

## Tests

```bash
cd backend && npm test      # uses DATABASE_URL: point it at a database you can fill with test data
cd frontend && npm test
```

**Never run the backend tests against real data.** They create accounts, ledger
and audit rows, and the last two cannot be deleted.

## Troubleshooting

**`SyntaxError: Named export 'PrismaClient' not found`**
The Prisma client has not been generated. Run `npm run db:generate` in
`backend/`. (`npm install` does this automatically going forward.)

**`P3014: could not create the shadow database`**
Only affects `npm run db:migrate:dev`. It needs a role with `CREATEDB`. Use
`npm run db:migrate` (`migrate deploy`) instead, which does not need it.

**`permission denied for schema public`**
The database is not owned by the app role. Re-run:
`sudo -u postgres psql -c "ALTER DATABASE tedorpath OWNER TO tedorpath;"`

**`ECONNREFUSED` / `Unable to connect` from the frontend**
The backend is not running on port 4000, or `VITE_DEV_API_TARGET` points
somewhere else. Check `curl http://localhost:4000/api/health`.

**`ENOSPC: System limit for number of file watchers reached`**
The OS `inotify` watch limit for your user is full. This project already avoids
it by polling, so if you still see this from another tool, raise the limit:

```bash
echo 'fs.inotify.max_user_watches=524288' | sudo tee /etc/sysctl.d/99-inotify.conf
sudo sysctl --system
```

**`/admin` says the area is for administrators**
You are signed in, but that account is not an administrator. Run
`npm run admin:create -- --email YOUR-EMAIL` in `backend/`. An existing account is
promoted and keeps its password.
