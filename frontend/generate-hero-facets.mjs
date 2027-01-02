/**
 * Generates `public/brand/hero-facets.svg` — the faceted field behind the navy
 * surfaces. Run once; the output is committed, not built.
 *
 * A low-poly mesh: a jittered triangular grid whose facets get lighter toward a
 * focus point off the top-right corner, so the pattern reads as light falling
 * across the surface rather than as wallpaper. Deterministic (fixed seed), because
 * a background that changes when someone regenerates it is not reviewable.
 */
import { writeFileSync } from 'node:fs'

const W = 1600
const H = 900
const COLS = 7
const ROWS = 4

/** Focus the pattern falls away from: off the top-right corner. */
const FOCUS = { x: W * 1.02, y: -H * 0.06 }

/** Facet tints, lightest first. All are brand-ramp blues over the navy. */
const TINTS = ['#8acdf7', '#52b0f0', '#1e96e8', '#0f78c4', '#104269']

/** Mulberry32: tiny deterministic PRNG so the mesh is stable across runs. */
function rng(seed) {
  return function next() {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = rng(20241004)

/** Jittered grid vertices. The border ones are pinned to the canvas edge. */
const vertices = []
for (let row = 0; row <= ROWS; row += 1) {
  const line = []
  for (let col = 0; col <= COLS; col += 1) {
    const edgeX = col === 0 || col === COLS
    const edgeY = row === 0 || row === ROWS
    const baseX = (col / COLS) * W
    const baseY = (row / ROWS) * H
    // Interior vertices wander; edges only wander along their own axis, so the
    // mesh still meets the canvas cleanly and never shows a seam.
    line.push([
      edgeX ? baseX : baseX + (random() - 0.5) * (W / COLS) * 0.85,
      edgeY ? baseY : baseY + (random() - 0.5) * (H / ROWS) * 0.85,
    ])
  }
  vertices.push(line)
}

const poly = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

/**
 * Distance from the focus, normalised across the canvas so the falloff actually
 * spans its full range: 1 at the lit corner, 0 at the far one. Without the
 * normalisation every facet lands in the same narrow band of tints and the mesh
 * reads as flat wallpaper.
 */
const FOCUS_NEAREST = 0.063 // focus to the top-right corner
const FOCUS_FARTHEST = 1.472 // focus to the bottom-left corner

function falloff([x, y]) {
  const dx = (x - FOCUS.x) / W
  const dy = (y - FOCUS.y) / H
  const distance = Math.sqrt(dx * dx + dy * dy)
  const t = (distance - FOCUS_NEAREST) / (FOCUS_FARTHEST - FOCUS_NEAREST)
  return Math.min(1, Math.max(0, 1 - t))
}

const facets = []
for (let row = 0; row < ROWS; row += 1) {
  for (let col = 0; col < COLS; col += 1) {
    const a = vertices[row][col]
    const b = vertices[row][col + 1]
    const c = vertices[row + 1][col]
    const d = vertices[row + 1][col + 1]
    // The diagonal alternates per cell so the mesh does not read as a herringbone.
    const pair = (row + col) % 2 === 0 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]]
    for (const triangle of pair) {
      const centre = triangle.reduce((acc, p) => [acc[0] + p[0] / 3, acc[1] + p[1] / 3], [0, 0])
      const light = falloff(centre)
      // Quantised so neighbouring facets land on the same tint and the pattern
      // reads as flat planes rather than as a smooth gradient.
      const step = Math.min(TINTS.length - 1, Math.floor(light * TINTS.length * 1.15))
      facets.push({ points: poly(triangle), tint: TINTS[step], opacity: (0.035 + light * 0.115).toFixed(3) })
    }
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
  <!--
Tedor's faceted field. Generated once and committed; see the note on the
    .tt-facets class in components/brand/surfaces.css for why the navy surfaces
    carry this instead of a grid.

    Every fill is a brand-ramp blue at low alpha, over the ink-950 surface. The
    facets are lightest toward the top-right corner and gone by the lower left, so
    the pattern has a direction and a focal point instead of tiling evenly.
  -->
  <g>
${facets.map((f) => `    <polygon points="${f.points}" fill="${f.tint}" fill-opacity="${f.opacity}" />`).join('\n')}
  </g>
  <!-- Two arcs: the surface's one large curve, kept fainter than the facets. -->
  <g fill="none" stroke="#8acdf7">
    <circle cx="1290" cy="150" r="470" stroke-opacity="0.10" stroke-width="1.5" />
    <circle cx="1290" cy="150" r="700" stroke-opacity="0.06" stroke-width="1.5" />
  </g>
</svg>
`

writeFileSync('public/brand/hero-facets.svg', svg)
console.log(`wrote public/brand/hero-facets.svg — ${facets.length} facets`)