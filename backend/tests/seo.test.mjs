/** Public pages as a search engine receives them. */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const dist = mkdtempSync(path.join(tmpdir(), 'tedor-dist-'))
mkdirSync(path.join(dist, 'assets'))
writeFileSync(
  path.join(dist, 'index.html'),
  '<!doctype html><html lang="en"><head><meta name="description" content="old" /><title>Old</title></head><body><div id="root"></div></body></html>',
)
process.env.FRONTEND_DIST = dist
process.env.FRONTEND_URL = 'https://tedor.example'

const { createApp } = await import('../src/app.js')
const { closePrisma, prisma } = await import('../src/lib/prisma.js')
const { signedInUser } = await import('./helpers/session.mjs')

let server
let base
let good
let thin
const id = crypto.randomUUID().slice(0, 8)

before(async () => {
  server = createApp().listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}`
  const subject = await prisma.subject.create({ data: { name: `Astronomy ${id}`, slug: `astronomy-${id}`, category: 'Test' } })
  const create = async (slug, bio, extra = {}) =>
    prisma.tutorProfile.create({
      data: {
        userId: (await signedInUser()).user.id,
        displayName: `Tutor </script><b>${slug}`,
        slug,
        headline: 'Stars & planets $& "quoted"',
        bio,
        teachingMode: 'ONLINE',
        studentLevels: ['University'],
        languages: ['English', 'Faroese'],
        countryCode: 'IS',
        city: 'Reykjavík',
        citySlug: 'reykjavik',
        profileStatus: 'APPROVED',
        subjects: { create: { subjectId: subject.id } },
        ...extra,
      },
    })
  good = await create(`good-${id}`, 'A careful introduction to the night sky for beginners. '.repeat(5))
  thin = await create(`thin-${id}`, 'Hello.')
  await create(`draft-${id}`, 'A careful introduction. '.repeat(10), { profileStatus: 'PENDING_REVIEW' })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await closePrisma()
  rmSync(dist, { recursive: true, force: true })
})

async function page(url) {
  const response = await fetch(base + url, { redirect: 'manual' })
  const html = await response.text()
  return {
    status: response.status,
    html,
    location: response.headers.get('location'),
    noindex: /name="robots" content="noindex/.test(html),
    canonical: /rel="canonical" href="([^"]+)"/.exec(html)?.[1],
    title: /<title>(.*?)<\/title>/.exec(html)?.[1],
    data: JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(html)?.[1] ?? 'null'),
  }
}

describe('public pages', () => {
  it('each has its own title, description, canonical and single h1', async () => {
    const titles = new Set()
    for (const url of ['/', '/tutors', '/subjects', '/online-tutoring', '/services', '/about', '/how-it-works', '/faq', '/contact', '/become-a-tutor', `/subjects/astronomy-${id}`, '/tutors/iceland', '/tutors/iceland/reykjavik']) {
      const result = await page(url)
      assert.equal(result.status, 200, url)
      assert.equal(result.noindex, false, url)
      assert.equal(result.canonical, `https://tedor.example${url}`)
      assert.equal(result.html.match(/<h1>/g).length, 1, url)
      assert.equal(result.html.match(/<title>/g).length, 1, url)
      assert.equal(result.html.match(/name="description"/g).length, 1, url)
      titles.add(result.title)
    }
    assert.equal(titles.size, 13)
  })

  it('describes a place using its real tutors', async () => {
    const { html } = await page('/tutors/iceland')
    assert.match(html, /Faroese/)
    assert.match(html, /href="\/tutors\/iceland\/reykjavik"/)
  })

  it('indexes complete profiles, not thin ones', async () => {
    const result = await page(`/tutors/${good.slug}`)
    assert.equal(result.noindex, false)
    const person = result.data['@graph'].find((node) => node['@type'] === 'Person')
    assert.equal(person.address.addressLocality, 'Reykjavík')
    assert.ok(result.data['@graph'].some((node) => node['@type'] === 'BreadcrumbList'))
    assert.ok(!JSON.stringify(result.data).match(/aggregateRating|review/i))
    assert.equal((await page(`/tutors/${thin.slug}`)).noindex, true)
  })

  it('cannot be broken out of by what a tutor writes', async () => {
    const { html } = await page(`/tutors/${good.slug}`)
    assert.ok(!html.includes('</script><b>'))
    assert.ok(html.includes('$&amp;'))
  })

  it('sends old id links to the permanent address', async () => {
    const result = await page(`/tutors/${good.id}`)
    assert.equal(result.status, 301)
    assert.equal(result.location, `/tutors/${good.slug}`)
    assert.equal((await page('/about/')).location, '/about')
    assert.ok(!(await page('//evil.example/')).location?.startsWith('//'))
  })

  it('answers 404 for things that do not exist or are not public', async () => {
    for (const url of ['/nope', `/tutors/draft-${id}`, '/tutors/iceland/atlantis', '/subjects/nothing', '/articles/nothing', '/tutors/a/b/c']) {
      const result = await page(url)
      assert.equal(result.status, 404, url)
      assert.equal(result.noindex, true, url)
    }
  })

  it('keeps private screens and filtered searches out of the index', async () => {
    for (const url of ['/admin', '/admin/finance', '/dashboard', '/login', '/tutor/earnings', '/reset-password', '/tutors?subject=physics']) {
      assert.equal((await page(url)).noindex, true, url)
    }
    assert.equal((await page('/tutors?subject=physics')).canonical, 'https://tedor.example/tutors')
    assert.equal((await page('/tutors?utm_source=x')).noindex, false)
  })
})

describe('crawler files', () => {
  it('lists only indexable pages in the sitemap', async () => {
    const xml = await (await fetch(`${base}/sitemap.xml`)).text()
    assert.ok(xml.includes(`https://tedor.example/tutors/${good.slug}<`))
    assert.ok(xml.includes('https://tedor.example/tutors/iceland/reykjavik<'))
    for (const hidden of [thin.slug, `draft-${id}`, '/admin', '/login', '/dashboard']) assert.ok(!xml.includes(hidden), hidden)

    const urls = [...xml.matchAll(/<loc>https:\/\/tedor\.example([^<]*)<\/loc>/g)].map((match) => match[1])
    for (const url of urls.slice(0, 60)) {
      const result = await page(url)
      assert.equal(result.status, 200, url)
      assert.equal(result.noindex, false, url)
    }
  })

  it('does not block the site in robots.txt', async () => {
    const text = await (await fetch(`${base}/robots.txt`)).text()
    assert.ok(!/^Disallow: \/\s*$/m.test(text))
    assert.match(text, /Sitemap: https:\/\/tedor\.example\/sitemap\.xml/)
  })

  it('sends security headers', async () => {
    const response = await fetch(`${base}/`)
    assert.match(response.headers.get('content-security-policy'), /script-src 'self'/)
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('x-powered-by'), null)
  })
})
