/**
 * The animated Spectrum scene shared by the two Spectrum themes (spectrum-stage, spectrum-panel),
 * built from frame-by-frame pixel measurements of the neon rainbow stream pack a viewer asked us
 * to match (1920×1080 showcase videos, read through a canvas). Every colour below was sampled,
 * not picked by eye:
 *
 * - Background: neutral #080808.
 * - Screen frame: 8px, the colour wheel run round the screen (cyan at top centre, violet on the
 *   right, pink at the bottom, amber on the left, lime top-left). Panels use the same wheel.
 * - Corner wedge: solid #ab0485, ~104px on a side.
 * - Title text: one horizontal gradient across the word, 17 stops from #0b459e to #bfe518, with a
 *   glow in each letter's own colour.
 * - Rings: thin even arcs (~70% of a circle) whose colour runs ~170° round the wheel, ends fading
 *   out. All pulse together on a 5.1s clock: grow 1.0s (×2.3, +360°, hard ease-in-out), hold big
 *   1.8s, shrink 1.0s (−360°), hold small 1.3s.
 * - Shards: a low-poly faceted surface a few levels above black; facets re-shade during each
 *   grow and shrink and hold still otherwise (two meshes cross-fading on the ring clock).
 * - Floor glow: hot pink (255,0,120) ellipse, ~3.2× wider than tall; adds 32 red at rest and 64
 *   at the big phase.
 * - Light shaft: a soft band ~12% wide sweeping left→right in ~0.45s every 2.8s, cycling magenta
 *   (+7,0,+4) / cyan (0,+4,+6) / yellow (+5,+6,+1); the right edge flashes as it arrives.
 * - Embers: dim magenta-purple dots drifting up and right (~200, −130 px/s).
 *
 * Every moving layer is a static image moved by transform or opacity (GPU-composited), except the
 * shaft, which slides its own gradient.
 *
 * Hosts: the credits page has no spare elements, so the scene borrows head/meta/title/link and
 * their ::before/::after (all position:fixed). The scene uses html::before, head::after,
 * both meta's pseudos, title::before and link::before, plus title::after when there are four
 * rings. Left free for the theme: html::after, head::before, link::after (and title::after with
 * three rings).
 */

/** Screen-frame wheel, measured: [degrees clockwise from top centre, colour]. */
export const WHEEL: Array<[number, string]> = [
  [0, "#009dd9"], [16, "#0370bf"], [30, "#0658ad"], [45, "#0b48a2"], [60, "#133394"],
  [75, "#2a1e87"], [90, "#4c1281"], [105, "#7a0984"], [114, "#9e0587"], [125, "#c4038a"],
  [150, "#ec0088"], [165, "#ec007a"], [180, "#ed0061"], [196, "#ec0648"], [211, "#eb1532"],
  [222, "#ed2a21"], [236, "#f6550f"], [246, "#ff7a09"], [259, "#ffa801"], [266, "#ffc100"],
  [274, "#ffd600"], [287, "#feef00"], [299, "#e3fc19"], [310, "#bee60e"], [318, "#99d918"],
  [329, "#69c52a"], [344, "#21a746"], [360, "#009dd9"],
];

export const WHEEL_CONIC = `conic-gradient(from 0deg at 50% 50%, ${WHEEL.map(([d, c]) => `${c} ${d}deg`).join(", ")})`;

/** Title fill, measured column by column across the reference's big title word. */
export const TEXT_GRADIENT =
  "linear-gradient(90deg, #0b459e 0%, #172c8e 5.7%, #351983 12.1%, #660e82 18.5%, #9e0586 24.9%, #cc0184 31.3%, #e3007f 35.6%, #e7006a 43.1%, #e60050 49.5%, #e6073a 55.9%, #e51726 61.2%, #e92f19 66.5%, #f4590d 71.9%, #ff8c06 77.2%, #ffbc01 82.6%, #ffe601 89%, #eced05 94.3%, #bfe518 100%)";

/** Small white captions ("STREAM IS"-style) and names. */
export const SPECTRUM_WHITE = "#f7f8fc";
/** Amounts: the yellow from the title gradient. */
export const SPECTRUM_YELLOW = "#ffe601";
export const WEDGE = "#ab0485";

export const SCENE_FONTS =
  "@import url('https://fonts.googleapis.com/css2?family=Exo+2:ital,wght@1,800;1,900&family=Michroma&family=Oswald:wght@400;500;600&display=swap');";

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function wheelAt(deg: number): string {
  const d = ((deg % 360) + 360) % 360;
  for (let i = 0; i < WHEEL.length - 1; i++) {
    const [d0, c0] = WHEEL[i];
    const [d1, c1] = WHEEL[i + 1];
    if (d >= d0 && d <= d1) {
      const t = (d - d0) / (d1 - d0 || 1);
      const a = hexToRgb(c0);
      const b = hexToRgb(c1);
      return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(",")})`;
    }
  }
  return WHEEL[0][1];
}

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/**
 * One ring, drawn at its BIG size (the pulse scales it down to 1/2.3 and back, so the raster is
 * never blown up): an even-width arc of short segments, each its own wheel colour, the colour
 * running 170° round the wheel from `hueStart`, both ends fading out, with a soft glow.
 */
export function ringUrl(hueStart: number): string {
  const size = 200;
  const c = size / 2;
  const r = 70;
  const segments = 90;
  const sweep = 0.72 * 360;
  let paths = "";
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = Math.min((i + 1.2) / segments, 1);
    const a0 = ((-90 + t0 * sweep) * Math.PI) / 180;
    const a1 = ((-90 + t1 * sweep) * Math.PI) / 180;
    const mid = (t0 + t1) / 2;
    const fade = Math.min(1, mid / 0.2, (1 - mid) / 0.2);
    const x0 = (c + r * Math.cos(a0)).toFixed(2);
    const y0 = (c + r * Math.sin(a0)).toFixed(2);
    const x1 = (c + r * Math.cos(a1)).toFixed(2);
    const y1 = (c + r * Math.sin(a1)).toFixed(2);
    paths += `<path d='M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}' stroke='${wheelAt(hueStart + mid * 170)}' stroke-opacity='${(fade * fade * (3 - 2 * fade)).toFixed(3)}'/>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${size} ${size}'><defs><filter id='g' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='4.5' result='b'/><feMerge><feMergeNode in='b'/><feMergeNode in='SourceGraphic'/></feMerge></filter></defs><g fill='none' stroke-width='8' filter='url(#g)'>${paths}</g></svg>`;
  return svgUrl(svg);
}

/** Small deterministic PRNG so the meshes are the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Low-poly faceted surface covering the whole screen: a jittered grid split into triangles,
 * each a slightly different grey (1–5 levels above #080808, as measured). `variant` nudges the
 * points and reshuffles the shades, so cross-fading two variants looks like the facets tilting.
 */
export function meshUrl(variant: number): string {
  const cols = 9;
  const rows = 6;
  const W = 1920;
  const H = 1080;
  const base = rng(7);
  const nudge = rng(100 + variant);
  const pts: Array<[number, number]> = [];
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      const edgeX = x === 0 || x === cols;
      const edgeY = y === 0 || y === rows;
      const jx = edgeX ? 0 : (base() - 0.5) * 170 + (nudge() - 0.5) * 60;
      const jy = edgeY ? 0 : (base() - 0.5) * 150 + (nudge() - 0.5) * 50;
      pts.push([(x * W) / cols + jx, (y * H) / rows + jy]);
    }
  }
  const shade = rng(500 + variant * 31);
  const diag = rng(3);
  let polys = "";
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const p = (i: number, j: number) => pts[j * (cols + 1) + i];
      const a = p(x, y);
      const b = p(x + 1, y);
      const c = p(x + 1, y + 1);
      const d = p(x, y + 1);
      const tris = diag() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      for (const tri of tris) {
        const o = (0.004 + shade() * 0.016).toFixed(3);
        polys += `<path d='M${tri.map(([px, py]) => `${px.toFixed(0)} ${py.toFixed(0)}`).join("L")}Z' fill-opacity='${o}'/>`;
      }
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'><g fill='#fff' stroke='#fff' stroke-opacity='.01' stroke-width='1.5'>${polys}</g></svg>`;
  return svgUrl(svg);
}

/** Ember tile: a few dim magenta-purple dots. Tile aspect matches the drift (200 : −130). */
export function embersUrl(): string {
  const W = 960;
  const H = 624;
  const r = rng(42);
  const colours = ["#d41cbc", "#c0189e", "#e0208c"];
  let dots = "";
  for (let i = 0; i < 9; i++) {
    dots += `<circle cx='${(r() * W).toFixed(0)}' cy='${(r() * H).toFixed(0)}' r='${(1.4 + r() * 1.2).toFixed(1)}' fill='${colours[i % colours.length]}' opacity='${(0.45 + r() * 0.3).toFixed(2)}'/>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}'><defs><filter id='g' x='-200%' y='-200%' width='500%' height='500%'><feGaussianBlur stdDeviation='1.5' result='b'/><feMerge><feMergeNode in='b'/><feMergeNode in='SourceGraphic'/></feMerge></filter></defs><g filter='url(#g)'>${dots}</g></svg>`;
  return svgUrl(svg);
}

/** The floor glow's shape (measured falloff), at peak strength `alpha`. */
function floorGlow(alpha: number): string {
  const steps: Array<[number, number]> = [
    [0, 1], [18, 0.67], [29, 0.48], [39, 0.31], [50, 0.19], [62, 0.12], [74, 0.07], [86, 0.03], [100, 0],
  ];
  return `radial-gradient(46.9vw 25.9vh at 50% 100%, ${steps
    .map(([at, k]) => `rgba(255, 0, 120, ${(alpha * k).toFixed(4)}) ${at}%`)
    .join(", ")})`;
}

const shaft = (rgb: string, alpha: number) =>
  `linear-gradient(90deg, transparent, rgba(${rgb}, ${alpha}) 50%, transparent)`;
const FLASH = "linear-gradient(to left, rgba(200, 160, 255, 0.6), rgba(150, 60, 255, 0.15) 35%, transparent)";

export interface RingSpot {
  /** Centre, in vw / vh. */
  x: number;
  y: number;
  /** Box size at the BIG phase, in vh (the arc itself is 70% of it across). */
  size: number;
  /** Where on the wheel the arc's colour starts (degrees). */
  hue: number;
  /** Where the arc starts, clockwise from the top (degrees). */
  angle: number;
}

/** Hosts for the rings (each ring needs its own element to scale about its own centre). */
const RING_HOSTS = [
  "head > meta:first-of-type::before",
  "head > meta:first-of-type::after",
  "head > title::before",
  "head > title::after",
];

/**
 * Gradient title text with a glow in each letter's own colour. The glow is a blurred copy of the
 * title (from its data-text attribute) underneath it; the title itself must not become a stacking
 * context (no filter / opacity / z-index), or the copy would paint over it.
 */
export function titleCss(selectors: string[]): string {
  const list = selectors.join(",\n");
  const before = selectors.map((s) => `${s}::before`).join(",\n");
  return `
${list} {
  position: relative;
  width: fit-content;
  margin-left: auto;
  margin-right: auto;
  font-style: italic;
  font-weight: 900;
  letter-spacing: 0.04em;
  background: ${TEXT_GRADIENT};
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  text-shadow: none;
  filter: none;
}
${before} {
  content: attr(data-text);
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  z-index: -1;
  pointer-events: none;
  background: ${TEXT_GRADIENT};
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: blur(0.09em);
  opacity: 0.9;
}`;
}

/**
 * The full animated scene as CSS: background, frame, wedge, shards, floor glow, embers, shaft +
 * edge flash, and three or four pulsing rings.
 */
export function sceneCss(rings: RingSpot[]): string {
  const PULSE = "5.1s";
  const ease = "cubic-bezier(.7,0,.3,1)";
  const ringRules = rings
    .slice(0, RING_HOSTS.length)
    .map(
      (ring, i) => `${RING_HOSTS[i]} {
  content: "";
  display: var(--spectrum-scenery);
  position: fixed;
  left: calc(${ring.x}vw - ${ring.size / 2}vh);
  top: calc(${ring.y}vh - ${ring.size / 2}vh);
  width: ${ring.size}vh;
  height: ${ring.size}vh;
  z-index: 3;
  pointer-events: none;
  background: ${ringUrl(ring.hue)} center / contain no-repeat;
  --ring-angle: ${ring.angle}deg;
  transform: rotate(var(--ring-angle)) scale(0.435);
  will-change: transform;
  animation: spectrum-ring ${PULSE} infinite;
}`,
    )
    .join("\n");

  return `
/* ── Base: neutral black, the resting floor glow, the corner wedge, the wheel frame ── */
html {
  -webkit-mask-image: none;
  mask-image: none;
  background:
    linear-gradient(135deg, transparent 50%, ${WEDGE} 50%) right bottom / 9.6vh 9.6vh no-repeat,
    ${floorGlow(0.125)},
    #080808;
  border: 0.75vh solid transparent;
  border-image: ${WHEEL_CONIC} 1;
  box-sizing: border-box;
}
head, head > meta, head > title, head > link { display: block; }
head > title { font-size: 0; color: transparent; }

/* ── Shards: two meshes cross-fading on the ring clock ── */
html::before,
head::after {
  content: "";
  display: var(--spectrum-scenery);
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  will-change: opacity, transform;
}
html::before {
  background: ${meshUrl(0)} center / 100% 100% no-repeat;
  animation: spectrum-mesh-a ${PULSE} infinite;
}
head::after {
  background: ${meshUrl(1)} center / 100% 100% no-repeat;
  animation: spectrum-mesh-b ${PULSE} infinite;
}

/* ── Floor glow: doubles in the big phase, just behind the rings ── */
head > meta:last-of-type::before {
  content: "";
  display: var(--spectrum-scenery);
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: ${floorGlow(0.125)};
  opacity: 0;
  will-change: opacity;
  animation: spectrum-floor ${PULSE} infinite;
  animation-delay: 0.15s;
}

/* ── Embers: drifting up and right, faded out above the middle of the screen ── */
head > meta:last-of-type::after {
  content: "";
  display: var(--spectrum-scenery);
  position: fixed;
  left: 0;
  right: 0;
  top: 35vh;
  bottom: 0;
  z-index: 1;
  pointer-events: none;
  background: ${embersUrl()} 0 0 / 50vw 57.8vh repeat;
  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 40%);
  mask-image: linear-gradient(to bottom, transparent, #000 40%);
  animation: spectrum-embers 4.8s linear infinite;
}

/* ── Light shaft (second layer) sweeping every 2.8s, and the frame's right edge flashing as it
      arrives (first layer). Colours step magenta → cyan → yellow while the band is off screen. ── */
head > link::before {
  content: "";
  display: var(--spectrum-scenery);
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background-repeat: no-repeat;
  background-image: ${FLASH}, ${shaft("255, 0, 145", 0.03)};
  background-size: 0 100%, 24vw 100%;
  background-position: 100% 0, -24vw 0;
  animation:
    spectrum-shaft 2.8s infinite,
    spectrum-shaft-colour 8.4s step-end infinite;
}

/* ── Rings ── */
${ringRules}

@keyframes spectrum-ring {
  0%     { transform: rotate(var(--ring-angle)) scale(0.435); animation-timing-function: ${ease}; }
  19.6%  { transform: rotate(calc(var(--ring-angle) + 360deg)) scale(1); }
  54.9%  { transform: rotate(calc(var(--ring-angle) + 360deg)) scale(1); animation-timing-function: ${ease}; }
  74.5%  { transform: rotate(var(--ring-angle)) scale(0.435); }
  100%   { transform: rotate(var(--ring-angle)) scale(0.435); }
}
@keyframes spectrum-mesh-a {
  0%     { opacity: 1; transform: scale(1); animation-timing-function: ${ease}; }
  19.6%  { opacity: 0.25; transform: scale(1.03); }
  54.9%  { opacity: 0.25; transform: scale(1.03); animation-timing-function: ${ease}; }
  74.5%  { opacity: 1; transform: scale(1); }
  100%   { opacity: 1; transform: scale(1); }
}
@keyframes spectrum-mesh-b {
  0%     { opacity: 0; transform: scale(1.03); animation-timing-function: ${ease}; }
  19.6%  { opacity: 1; transform: scale(1); }
  54.9%  { opacity: 1; transform: scale(1); animation-timing-function: ${ease}; }
  74.5%  { opacity: 0; transform: scale(1.03); }
  100%   { opacity: 0; transform: scale(1.03); }
}
@keyframes spectrum-floor {
  0%     { opacity: 0; animation-timing-function: ease-in-out; }
  22%    { opacity: 1; }
  54.9%  { opacity: 0.9; animation-timing-function: ease-in-out; }
  78%    { opacity: 0; }
  100%   { opacity: 0; }
}
@keyframes spectrum-embers {
  from { background-position: 0 0; }
  to   { background-position: 50vw -57.8vh; }
}
@keyframes spectrum-shaft {
  0%     { background-position: 100% 0, -24vw 0; background-size: 0 100%, 24vw 100%; animation-timing-function: cubic-bezier(.45,0,.55,1); }
  16%    { background-position: 100% 0, 100vw 0; background-size: 0 100%, 24vw 100%; }
  16.5%  { background-position: 100% 0, 100vw 0; background-size: 2.4vw 100%, 24vw 100%; animation-timing-function: ease-out; }
  27%    { background-position: 100% 0, 100vw 0; background-size: 0 100%, 24vw 100%; }
  100%   { background-position: 100% 0, 100vw 0; background-size: 0 100%, 24vw 100%; }
}
@keyframes spectrum-shaft-colour {
  0%      { background-image: ${FLASH}, ${shaft("255, 0, 145", 0.03)}; }
  33.333% { background-image: ${FLASH}, ${shaft("0, 170, 255", 0.025)}; }
  66.667% { background-image: ${FLASH}, ${shaft("235, 255, 48", 0.024)}; }
}

@media (prefers-reduced-motion: reduce) {
  html::before, head::after, head > meta::before, head > meta::after,
  head > title::before, head > title::after, head > link::before {
    animation: none !important;
  }
  head > link::before { display: none; }
}
`;
}
