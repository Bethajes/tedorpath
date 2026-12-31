# Audit of the original code

Baseline before any change, on commit `0506501`:

- The backend **did not start**, and 10 of its 11 test files failed.
- The frontend built. 258 of its 260 tests passed.

The base was good: careful password and session handling, sensible module boundaries,
thorough validation and real tests. It was kept and extended, not replaced.

## P0: security, data integrity, broken core

| Found | Done |
| --- | --- |
| `modules/uploads` was missing. The `.gitignore` line `uploads/` also matched the source folder, so it never reached GitHub and the server crashed on start | Module written, ignore rule anchored |
| The admin area used one shared token, kept in browser storage, and was **open to everyone** if the token was unset and `NODE_ENV` was not `production` | Real administrator accounts, checked on every request, with an audit log |
| Someone could register another person's email with a password, wait for them to sign in with Google, and keep access to the account | An unproven password and its sessions are removed when the owner arrives |
| No limit on password attempts, no security headers | Rate limits, content security policy, HSTS, origin check |
| All packages were pinned to a third-party mirror, `registry.npmmirror.com` | Repointed to the official registry, same checksums |
| Known vulnerabilities in dependencies | Patched. What is left is in the Prisma command-line tool, not in the running server |
| Saving subjects deleted the old ones first, so an error left a tutor with none | One atomic change |
| Two tutors submitting together could get the same reference and an error | Submissions take turns |
| Deleting a request destroyed it | Hidden instead, history kept |

## P1: missing marketplace features

Requests could not be assigned to a tutor. Students, parents and tutors had no
dashboard. There were no document uploads, password reset, notifications, finance,
account management or content management. All were added.

Broken or misleading details, now fixed:

- The About page said tutor registration "is not open yet" while the site invited
  applications.
- Rates were labelled in British pounds for tutors and in no currency for visitors.
- The homepage showed invented testimonials, and words such as "Several" and "Multiple"
  when the true count was zero.
- University logos claimed tutor backgrounds that nothing in the data supported. One was
  labelled as an unidentified campus.
- Approved tutors could not edit their profile.
- The application form moved on when a step failed to save.
- Links from dashboard counts to filtered lists were ignored.
- A tutor who teaches both online and in person was missing from a search for either.
- White text on orange buttons was too faint to read comfortably, and menus had no arrow.
- "Countries" counted distinct free-text locations.

## P2: search engines and international use

Every page sent search engines the same title and an empty body. There was no sitemap,
robots.txt, canonical link or structured data. Country, city and currency did not exist
as data. All were added.

## P3: later

See "Still open" in [DEVELOPMENT_PROGRESS.md](../DEVELOPMENT_PROGRESS.md).
