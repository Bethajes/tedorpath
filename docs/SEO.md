# Search engines

The code makes pages *ready* to be found. Whether and when Google or Bing includes
them is their decision, usually after days or weeks. Nothing here means a page is
already indexed.

## What the site does

- Every public address has its own title, description, canonical link, sharing image
  and structured data, delivered as HTML from the server.
- `/sitemap.xml` is built from the database and lists only pages worth indexing.
- Private screens, filtered searches, unfinished tutor profiles, and places or
  subjects without tutors are marked `noindex`.
- Tutor addresses never change after they are given. Old links redirect to them.

| Page | Indexed when |
| --- | --- |
| `/tutors/<name>` | Approved, and the introduction has at least 150 characters |
| `/tutors/<country>`, `/tutors/<country>/<city>` | At least one public tutor is there |
| `/subjects/<subject>` | At least one public tutor teaches it |
| `/articles/<title>` | Published |

A country or subject without tutors can still be indexed if you write at least 120
characters of real text for it in Admin > Content > Page text.

These rules only run when the backend serves the website (`FRONTEND_DIST`, which the
Docker image sets). If the frontend is hosted separately as static files, every page
looks the same to a crawler that does not run JavaScript.

## Google Search Console

1. Open [search.google.com/search-console](https://search.google.com/search-console) and
   add your domain as a **Domain** property.
2. Add the TXT record it shows at your domain provider, then verify. If you cannot
   change DNS, add a **URL prefix** property, choose the HTML tag, and put its `content`
   value in `GOOGLE_SITE_VERIFICATION`.
3. Under **Sitemaps**, submit `https://your-domain.com/sitemap.xml`.
4. Use **URL inspection** on the homepage, one tutor and one country page, and choose
   **Request indexing**.

## Bing Webmaster Tools

At [bing.com/webmasters](https://www.bing.com/webmasters), import the site from Search
Console, or verify with the `msvalidate.01` value in `BING_SITE_VERIFICATION`. Submit the
same sitemap.

## Once a month

- **Pages**: look at why pages are not indexed. "Excluded by noindex" is correct for
  private screens. "Crawled, currently not indexed" usually means the page says too
  little.
- **Performance**: which searches show the site, from which countries. A subject or
  city that people search for and you barely cover is a good next article.
- **Core Web Vitals**: check the mobile report.
- Test one page of each kind at
  [search.google.com/test/rich-results](https://search.google.com/test/rich-results).

What helps most is outside the code: tutors with full introductions, articles that
answer real questions, and other Ethiopian education sites linking to you.
