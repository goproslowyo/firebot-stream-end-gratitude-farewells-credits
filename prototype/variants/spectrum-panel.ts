import {
  SCENE_FONTS,
  SPECTRUM_WHITE,
  SPECTRUM_YELLOW,
  sceneCss,
  TEXT_GRADIENT,
  titleCss,
  WEDGE,
  WHEEL_CONIC,
} from "./spectrum-scene";
import type { ThemeVariant } from "./variant";

/**
 * Spectrum Panel: the neon rainbow scene with a big fixed "THANKS FOR / WATCHING" on the left
 * (laid out like the reference pack's "STREAM IS / ENDING" title: a small white wide-spaced line
 * over one big gradient word) and the credits scrolling inside a wheel-framed panel on the right,
 * like the pack's framed screens. Works as an end screen on its own.
 */
const scene = sceneCss([
  { x: 9, y: 26, size: 22.5, hue: 115, angle: 210 },
  { x: 42, y: 29, size: 10, hue: 220, angle: 120 },
  { x: 39, y: 75, size: 22.5, hue: 330, angle: 300 },
]);

export const VARIANT: ThemeVariant = {
  key: "spectrum-panel",
  name: "Spectrum B — Panel (split screen)",
  css: `
${SCENE_FONTS}

:root {
  --credits-bg: transparent;
  --credits-color: ${SPECTRUM_WHITE};
  --credits-accent: #e7006a;
  --credits-font: "Oswald", "Arial Narrow", sans-serif;
  --credits-title-font: "Exo 2", "Arial Black", sans-serif;
  --credits-title-size: clamp(1.4rem, 2.6vw, 2.4rem);
  --credits-name-size: clamp(1rem, 1.7vw, 1.5rem);
  --credits-flourish-title-size: clamp(1.8rem, 3.6vw, 3.2rem);
  --credits-block-gap: 3rem;
  --credits-shadow: 0 0 0 transparent;
  --credits-glow: 0 0 0 transparent;
  --spectrum-scenery: block;
  --panel-left: 50vw;
  --panel-right: 4vw;
  --panel-top: 9vh;
  --panel-bottom: 9vh;
}
${scene}

/* The credits only show inside the panel: body is clipped to it and fades at its top and bottom. */
body {
  background: transparent;
  position: fixed;
  z-index: 5;
  top: var(--panel-top);
  bottom: var(--panel-bottom);
  left: var(--panel-left);
  right: var(--panel-right);
  height: auto;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 9%, #000 91%, transparent 100%);
  mask-image: linear-gradient(to bottom, transparent 0%, #000 9%, #000 91%, transparent 100%);
}

/* The panel, as the pack draws its framed screens: a sharp band of the same wheel, the same
   black inside, and the corner wedge. */
head::before {
  content: "";
  display: var(--spectrum-scenery);
  position: fixed;
  top: var(--panel-top);
  bottom: var(--panel-bottom);
  left: var(--panel-left);
  right: var(--panel-right);
  z-index: 2;
  pointer-events: none;
  border: 0.45vh solid transparent;
  border-image: ${WHEEL_CONIC} 1;
  background:
    linear-gradient(135deg, transparent 50%, ${WEDGE} 50%) right bottom / 4.4vh 4.4vh no-repeat,
    rgba(8, 8, 8, 0.92);
}

/* The big word, its glow (a blurred copy in its own colours) and the white line above it. They
   stay still, as the reference's title does. (No fade-in: an animation that stalls, as happens
   when OBS loads a hidden source, would leave the title invisible.) */
html::after,
head > link::after {
  content: "WATCHING";
  display: var(--spectrum-scenery);
  position: fixed;
  left: 25vw;
  top: 52vh;
  translate: -50% -50%;
  pointer-events: none;
  white-space: nowrap;
  font-family: "Exo 2", sans-serif;
  font-style: italic;
  font-weight: 900;
  font-size: 7.2vw;
  line-height: 1;
  letter-spacing: 0.02em;
  background: ${TEXT_GRADIENT};
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
/* The sharp word sits on link::after: Chrome doesn't paint gradient-clipped text on the root's
   own pseudo-element unless it is filtered, which suits the blurred glow copy. */
head > link::after { z-index: 4; }
html::after {
  z-index: 3;
  filter: blur(0.09em);
  opacity: 0.9;
}
head > title::after {
  content: "THANKS FOR";
  display: var(--spectrum-scenery);
  position: fixed;
  left: 25vw;
  top: calc(52vh - 4.6vw);
  translate: -50% -50%;
  z-index: 4;
  pointer-events: none;
  white-space: nowrap;
  font-family: "Michroma", sans-serif;
  font-size: 1.5vw;
  letter-spacing: 0.5em;
  padding-left: 0.5em;
  color: ${SPECTRUM_WHITE};
  filter: drop-shadow(0 0 6px rgba(247, 248, 252, 0.35));
}

.credits-roll, .credits-slideshow { z-index: 1; }
.credits-roll { padding: 2rem 2rem; }

${titleCss([".credits-block__title", ".flourish__title"])}
.credits-block__title::after {
  width: 100%;
  height: 2px;
  background: ${TEXT_GRADIENT};
  opacity: 1;
}
.flourish__badge,
.flourish__tagline,
.flourish__rating {
  font-family: "Michroma", sans-serif;
  font-style: normal;
  letter-spacing: 0.36em;
  text-transform: uppercase;
  font-size: clamp(0.65rem, 1vw, 0.9rem);
  color: ${SPECTRUM_WHITE};
  border: none;
  box-shadow: none;
  padding: 0;
}
.flourish__rating { display: none; }

.credit { font-weight: 500; letter-spacing: 0.05em; text-transform: uppercase; }
.credit__amount { color: ${SPECTRUM_YELLOW}; opacity: 1; }

`,
  transparentOverride: ":root{--spectrum-scenery:none;} html{background:transparent;border:0;}",
};
