# Putting Tedor Tutors online

The simplest setup is one server running one container that serves both the
website and the API on one address. Sign-in cookies then always belong to your own
domain, and nothing needs cross-site configuration.

## Before you start

- A server with Docker, and a domain pointing at it.
- An SMTP account, if people should be able to reset a forgotten password.

## First deployment

1. **Copy the project** to the server and create `.env` in its main folder, using
   `backend/.env.example` as the list of settings. At least:

   ```dotenv
   POSTGRES_PASSWORD=<long random letters and digits>
   NODE_ENV=production
   FRONTEND_URL=https://your-domain.com
   CORS_ORIGINS=https://your-domain.com
   TRUST_PROXY=1
   ```

   Create the password with `openssl rand -hex 24`. Restrict the file with
   `chmod 600 .env`. Leave out `DATABASE_URL`, `PORT`, `FRONTEND_DIST` and the upload
   folders: the container sets them.

2. **Start it**: `docker compose up -d --build`. The `migrate` step brings the
   database up to date first, and the app starts only if that worked.

3. **Add subjects and starter FAQs**:
   `docker compose run --rm app npm run db:seed:base`

4. **Create your administrator**. You are asked for a password:
   `docker compose run --rm app npm run admin:create -- --email you@your-domain.com --name "Your Name"`

5. **Add HTTPS**. The app listens only on the server itself, so put a proxy in
   front. With [Caddy](https://caddyserver.com), which gets certificates by itself:

   ```
   your-domain.com {
       reverse_proxy 127.0.0.1:4000
   }
   www.your-domain.com {
       redir https://your-domain.com{uri} permanent
   }
   ```

6. **Check it**: `https://your-domain.com/api/health/ready` answers `ready`, and
   `/sitemap.xml` shows your domain. Then sign in at `/login`.

`TRUST_PROXY` is the number of proxies in front of the app: 1 for Caddy alone, 2 if
Cloudflare is in front of Caddy. If it is wrong, rate limits count the wrong
people.

The public contact details (Telegram, WhatsApp, email, social links) are built into
the page. Pass them when building, for example
`docker compose build --build-arg VITE_CONTACT_TELEGRAM=@YourHandle`.

## On a hosting platform instead

Any host that runs a Dockerfile works (Render, Railway, Fly.io). It needs:

- PostgreSQL 16, with its address in `DATABASE_URL`. The database user must be
  allowed to create the `pg_trgm` extension. Neon, Supabase and RDS allow this.
- A **persistent disk mounted at `/data`**, or a bucket (`S3_BUCKET`). Without one, every photo and tutor
  document is lost at the next deployment.
- `npx prisma migrate deploy` as the release command.
- `/api/health/ready` as the health check.

To run several copies, set `S3_BUCKET` and the `AWS_*` settings so uploads go to an
S3-compatible bucket. Rate limits are counted separately by each copy.

## On Neon

The whole site can run in one [Neon](https://neon.com) project: PostgreSQL, a private
bucket for uploads, and one function that serves the website and the API.

1. Build: `npm run build` in `frontend`, then `npm run build:neon` in `backend`. It prints
   `RELEASE_SHA256`.
2. Put `backend/hosting/neon/out/release.gz` at a public address. The `neon-release` branch
   of this repository is used for that. It holds only built code, never settings.
3. Deploy `backend/hosting/neon/out/index.mjs` as the function (Node.js 24), with
   `NODE_ENV=production`, `FRONTEND_URL`, `CORS_ORIGINS`, `TRUST_PROXY=1`, `S3_BUCKET`,
   `RELEASE_URL` and `RELEASE_SHA256`. Neon supplies the database and bucket settings.

For later updates, only `RELEASE_URL` and `RELEASE_SHA256` change. The function checks the
release, applies new migrations, adds the subjects and starter FAQs on the first run, and
keeps its own copy of the release in the bucket.

To make someone an administrator, let them register, then run `admin:create` with
`DATABASE_URL` set to the Neon connection string.

A request can be at most 10 MB, so documents must be slightly smaller than that.

## Updating

```bash
scripts/backup.sh            # see below for the settings it needs
git pull
docker compose up -d --build
```

Migrations only add to the database, or rename in place. Never use
`prisma migrate dev`, `migrate reset` or `db push` on the live database. To undo a
release, deploy the previous version. If its code cannot work with the newer
database, restore the backup you just made.

### The first update from the version before this one

- Request statuses `NEW` and `CONTACTED` become `PENDING` and `REVIEWING`. No request
  loses its place.
- `ADMIN_API_TOKEN` no longer does anything. Create an administrator (step 4), then
  delete the setting.
- Existing tutors have no country yet, so they appear in search but not on country pages.

### The update that adds the request wizard and prices per market

- A tutor now sets one price in birr and one in US dollars instead of a rate with a
  currency. Rates already in birr or dollars are moved. Any other rate is written into
  that tutor's admin notes, because it cannot be converted, and the tutor sets a new one.
- Countries, currencies, school systems, subjects and learning goals are filled in by
  `npm run db:seed:base`, which only adds what is missing.

## Backups

Make one every day and keep copies away from the server. A backup holds identity
documents and phone numbers, so store it encrypted.

```bash
# In a cron job on the server. Needs the PostgreSQL 16 client tools.
export DATABASE_URL=postgresql://tedorpath:PASSWORD@HOST:5432/tedorpath
export UPLOAD_DIR=/path/to/uploads PRIVATE_UPLOAD_DIR=/path/to/private-uploads
scripts/backup.sh /var/backups/tedor
```

With `docker-compose.yml`, the database is not reachable from outside the containers.
Either publish it to `127.0.0.1` or run `pg_dump` inside:
`docker compose exec -T db pg_dump -U tedorpath -Fc tedorpath > database.dump`.
Files are in the `files` volume.

**To restore**, create a new empty database and empty folders, point the same three
settings at them, and run `scripts/restore.sh /var/backups/tedor/<date>`. It checks the
backup first and refuses to write over existing data. Then point the app at the new
database. Practise this once before you need it.

## Watching it

- **Is it up?** Point a free monitor such as UptimeRobot at `/api/health/ready`.
- **Logs**: `docker compose logs -f app`. Each request is one line of JSON without
  personal data. Lines starting with `[api] unhandled error` need attention.
- **Error alerts** are not connected. The place to add a service such as Sentry is the
  last handler in `backend/src/app.js`.

## If something goes wrong

- **Someone who should not have access**: Admin > Accounts > Suspend. They are signed
  out at once.
- **A leaked password or key**: change it in `.env`, then `docker compose up -d`. To
  sign everybody out, run `UPDATE sessions SET "revokedAt" = now();`.
- **What did an administrator do?** Admin > Audit log.
