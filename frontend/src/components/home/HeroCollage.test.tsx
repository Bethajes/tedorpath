/// <reference types="node" />
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

import { Hero } from './Hero'
import { HeroCollage } from './HeroCollage'
import { HERO_COLLAGE_PHOTOS, HERO_COLLAGE_TILES } from './heroCollage'

/**
 * The stylesheet's source, read off disk.
 *
 * Vitest neither applies imported CSS in this project nor honours a `?raw`
 * import of one, so `getComputedStyle` would only ever return initial values and
 * any assertion made through it would pass whatever the file actually said.
 * Reading the source is both honest and stronger: it is the only way to assert
 * the property the whole composition rests on, that the counter-transform is
 * *derived* from the same variables as the frame it inverts.
 *
 * Resolved from the project root rather than from `import.meta.url`, which is an
 * http URL under Vitest rather than a file one. The `node` types are pulled in
 * for this file alone, so nothing in the application code can reach for `fs`.
 */
const FRAMES_CSS = readFileSync(
  resolve(process.cwd(), 'src/components/home/HeroCollageFrames.css'),
  'utf8',
)

/**
 * The hero's right-hand collage: three photographs and the marks drawn around
 * them.
 *
 * These are the guarantees it must not be able to break by accident. The
 * photographs are still the visual; every frame is a real, same-origin image with
 * real alt text; only the frame the eye lands on first loads eagerly; the tiles
 * are inert text rather than controls; the decoration is hidden from assistive
 * technology; and nothing in the composition states a fact that cannot be
 * checked.
 */

function stubMatchMedia() {
  vi.stubGlobal(
    'matchMedia',
    (media: string) =>
      ({
        media,
        matches: false,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  )
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  stubMatchMedia()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const SLOTS = ['main', 'top', 'bot'] as const

/** One declaration block out of the stylesheet, from its selector to its `}`. */
function ruleFor(css: string, selector: string): string {
  const start = css.indexOf(selector)
  if (start === -1) throw new Error(`no rule for ${selector} in the stylesheet`)
  const end = css.indexOf('}', start)
  return css.slice(start, end)
}

function renderCollage() {
  return render(<HeroCollage />)
}

describe('HeroCollage — the composition', () => {
  it('is three frames and three images, and nothing that pretends to be a picture', () => {
    const { container } = renderCollage()

    expect(container.querySelectorAll('figure')).toHaveLength(HERO_COLLAGE_PHOTOS.length)

    // One <img> per frame. A diagram, an illustration or a decorative mark that
    // announced itself as an image would break this, which is the point.
    const images = screen.getAllByRole('img')
    expect(images).toHaveLength(HERO_COLLAGE_PHOTOS.length)
    for (const image of images) expect(image.tagName).toBe('IMG')
  })

  it('gives every frame its own slot in the layered arrangement', () => {
    const { container } = renderCollage()

    // Placement is keyed off the slot classes rather than inline styles, so the
    // stylesheet decides where each frame sits and the composition cannot drift
    // back into three pictures in a row. The geometry itself is asserted against
    // the stylesheet below; this checks that each photograph is actually mounted
    // in its slot.
    for (const slot of SLOTS) {
      const frame = container.querySelector(`.hx-frame--${slot}`)
      expect(frame, slot).not.toBeNull()
      expect(frame?.tagName).toBe('FIGURE')
      expect(frame?.querySelector('img'), slot).not.toBeNull()
    }

    expect(HERO_COLLAGE_PHOTOS).toHaveLength(SLOTS.length)
  })

  it('renders every photograph with alt text and intrinsic dimensions', () => {
    renderCollage()

    for (const photo of HERO_COLLAGE_PHOTOS) {
      const image = screen.getByAltText(photo.alt)
      // Width and height are what let the frame reserve its space before the file
      // arrives, so a slow or absent photograph cannot reflow the hero.
      expect(image).toHaveAttribute('width')
      expect(image).toHaveAttribute('height')
    }
  })

  it('only loads the frame the eye lands on first, and lazy-loads the rest', () => {
    renderCollage()

    const eager = screen
      .getAllByRole('img')
      .filter((image) => image.getAttribute('loading') === 'eager')
    expect(eager).toHaveLength(1)
    expect(eager[0]).toHaveAttribute('fetchpriority', 'high')
  })

  it('labels the subject tiles as inert text rather than controls', () => {
    renderCollage()

    for (const tile of HERO_COLLAGE_TILES) {
      expect(screen.getByText(tile.label)).toBeInTheDocument()
    }

    // A tile that looked like a control but did nothing would be a broken
    // promise; these must stay inert.
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('sets π as a character rather than approximating it with a drawing', () => {
    const { container } = renderCollage()

    // A stroked approximation of π in a 24×24 grid comes out looking like a T, so
    // the character itself is set as text. Worth a test: it is the one mark in
    // the composition that is not a path.
    const pi = container.querySelector('.hx-tile--mathematics .hx-tile-pi')
    expect(pi?.textContent).toBe('π')
  })

  it('adds no heading and no list, which belong to the hero beside it', () => {
    const { container } = renderCollage()

    // The hero owns the page's only h1, the search card's h2, and the trust-point
    // list, which the homepage tests resolve by role. A heading or a list in here
    // would break both.
    expect(container.querySelectorAll('h1, h2, h3, ul, ol')).toHaveLength(0)
  })

  it('hides the decorative geometry from assistive technology', () => {
    const { container } = renderCollage()

    // The blob, the arcs and the plane carry no text of their own, so a screen
    // reader reads nothing where they sit.
    for (const selector of ['.hx-blob', '.hx-arcs', '.hx-plane']) {
      const element = container.querySelector(selector)
      expect(element, selector).not.toBeNull()
      expect(element, selector).toHaveAttribute('aria-hidden', 'true')
      expect(element?.textContent, selector).toBe('')
    }
  })

  it('carries no container of its own around the photographs', () => {
    // Asserted against the stylesheet rather than `getComputedStyle`: jsdom does
    // not evaluate the imported CSS, so a computed-style check here would only be
    // reading the initial values and would pass whatever the file said.
    const wrapper = ruleFor(FRAMES_CSS, '.hx {')

    expect(wrapper).not.toMatch(/(^|[\s;])background(-image|-color)?\s*:/)
    expect(wrapper).not.toMatch(/(^|[\s;])border(-top)?\s*:/)
    expect(wrapper).not.toMatch(/border-radius\s*:/)
    // `visible`, so the frames' own overhang is not clipped at the edges.
    expect(wrapper).toMatch(/overflow\s*:\s*visible/)
  })
})

/**
 * The stylesheet's own contract.
 *
 * These are the properties that make the composition what it is, and none of them
 * is observable from the DOM in jsdom — the skew pair, the frame/photo
 * relationship and the slot geometry all live in the CSS. Reading the file is
 * also the only way to assert the thing the design actually depends on: that the
 * counter-transform is *derived* from the same two variables as the frame, so the
 * two halves cannot drift apart when either is retuned.
 */
describe('HeroCollage — the stylesheet contract', () => {
  it('declares the slant once and reads it in both directions', () => {
    const root = ruleFor(FRAMES_CSS, '.hx {')
    expect(root).toMatch(/--rot\s*:\s*-8deg\s*;/)
    expect(root).toMatch(/--skew\s*:\s*-14deg\s*;/)
    expect(root).toMatch(/--radius\s*:\s*36px\s*;/)

    const frame = ruleFor(FRAMES_CSS, '.hx-frame {')
    expect(frame).toMatch(/transform:\s*rotate\(var\(--rot\)\)\s*skewX\(var\(--skew\)\)/)

    const image = ruleFor(FRAMES_CSS, '.hx-frame > img {')
    // The exact matrix inverse: reversed order, opposite signs, both from the
    // same variables rather than from numbers typed a second time.
    expect(image).toMatch(
      /skewX\(calc\(-1 \* var\(--skew\)\)\)\s*\n?\s*rotate\(calc\(-1 \* var\(--rot\)\)\)/,
    )
    // Over-cover, because the inverse drags the picture's corners out of the
    // frame's parallelogram.
    expect(image).toMatch(/width:\s*140%/)
    expect(image).toMatch(/height:\s*140%/)
    // Biased upward, which is where all three faces are.
    expect(image).toMatch(/object-position:\s*center 30%/)
  })

  it('fakes the gap between overlapping frames in the hero ground colour', () => {
    const frame = ruleFor(FRAMES_CSS, '.hx-frame {')
    // The frames overlap on purpose, so the separation is a border in the page's
    // own navy rather than spacing that would move the boxes apart.
    expect(frame).toMatch(/border:\s*6px solid var\(--hx-ground\)/)
    expect(ruleFor(FRAMES_CSS, '.hx {')).toMatch(/--hx-ground:\s*#041a3d/)
  })

  it('places the three frames where the design puts them', () => {
    const main = ruleFor(FRAMES_CSS, '.hx-frame--main {')
    expect(main).toMatch(/left:\s*0;/)
    expect(main).toMatch(/top:\s*2%;/)
    expect(main).toMatch(/width:\s*72%;/)
    expect(main).toMatch(/height:\s*82%;/)
    expect(main).toMatch(/z-index:\s*2;/)

    const top = ruleFor(FRAMES_CSS, '.hx-frame--top {')
    expect(top).toMatch(/left:\s*63%;/)
    expect(top).toMatch(/top:\s*13%;/)
    expect(top).toMatch(/width:\s*29%;/)
    expect(top).toMatch(/height:\s*31%;/)

    const bot = ruleFor(FRAMES_CSS, '.hx-frame--bot {')
    expect(bot).toMatch(/left:\s*55%;/)
    expect(bot).toMatch(/top:\s*48%;/)
    expect(bot).toMatch(/width:\s*33%;/)
    expect(bot).toMatch(/height:\s*34%;/)
  })

  it('gives the composition the proportions the layout depends on', () => {
    const root = ruleFor(FRAMES_CSS, '.hx {')
    // Uncapped and un-centred: the collage fills the column it is given.
    expect(root).not.toMatch(/max-width/)
    expect(root).not.toMatch(/margin-inline:\s*auto/)
    expect(root).toMatch(/aspect-ratio:\s*1\.2\s*\/\s*1;/)
    expect(root).toMatch(/min-height:\s*560px;/)
  })
})

describe('HeroCollage — no fabricated claims', () => {
  it('uses no numbers, names, ratings or credentials in its own copy', () => {
    const { container } = renderCollage()

    // Every word this composition adds: the four subject names and the sign-off.
    const own = Array.from(container.querySelectorAll('.hx-tile-label, .hx-signoff')).map(
      (node) => node.textContent ?? '',
    )

    expect(own.length).toBeGreaterThanOrEqual(5)
    for (const text of own) {
      expect(text).not.toMatch(/\d/)
      for (const forbidden of [/tutor of/i, /rated/i, /\bstars?\b/i, /university of/i, /graduated/i]) {
        expect(text, `hero collage is claiming ${forbidden}`).not.toMatch(forbidden)
      }
    }
  })

  it('adds no digit anywhere the hero can be scanned', () => {
    const { container } = renderCollage()
    // Requirement 14.1: nothing on this page may imply scale, and a decorative
    // layer is the easiest place for such a thing to be added by accident.
    expect(container.textContent ?? '').not.toMatch(/\d/)
  })
})

describe('hero collage photographs', () => {
  it('points every slot at a photograph served from this origin', () => {
    for (const photo of HERO_COLLAGE_PHOTOS) {
      expect(photo.src, `${photo.id} has no photograph`).toBeTruthy()
      // A local file under public/. Nothing in the hero may reach another host,
      // and a remote URL here would also be a picture nobody controls.
      expect(photo.src?.startsWith('/')).toBe(true)
    }
  })

  it('describes each photograph instead of calling it a placeholder', () => {
    for (const photo of HERO_COLLAGE_PHOTOS) {
      expect(photo.alt).not.toMatch(/placeholder/i)
      expect(photo.alt.length).toBeGreaterThan(20)
    }
  })

  it('covers all three slots exactly once', () => {
    // A photograph added with a duplicate slot would silently stack on top of
    // another and leave a hole in the composition.
    expect(HERO_COLLAGE_PHOTOS.map((photo) => photo.slot).sort()).toEqual([...SLOTS].sort())
  })
})

describe('Hero — the right-hand column', () => {
  it('still renders the search card and the photographs side by side', () => {
    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /what do you want to learn/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /find a tutor/i })).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(HERO_COLLAGE_PHOTOS.length)
  })
})