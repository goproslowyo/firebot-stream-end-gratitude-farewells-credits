import { SCENE_FONTS, SPECTRUM_WHITE, SPECTRUM_YELLOW, sceneCss, TEXT_GRADIENT, titleCss } from "./spectrum-scene";
import type { ThemeVariant } from "./variant";

/**
 * Spectrum: the neon rainbow scene full screen, as on the reference pack's own screens (wheel
 * frame, corner wedge, four rings pulsing in the corners where the pack puts them, faceted
 * background, floor glow, light shafts, embers). The credits crawl up the middle as a clean list:
 * gradient headings with a glow in their own colours, white names, yellow amounts.
 */
const scene = sceneCss([
  { x: 13.3, y: 31.1, size: 22.5, hue: 115, angle: 210 },
  { x: 82.1, y: 38.5, size: 10, hue: 220, angle: 120 },
  { x: 90.6, y: 63.3, size: 22.5, hue: 330, angle: 300 },
  { x: 16.9, y: 74.8, size: 10, hue: 140, angle: 30 },
]);

export const VARIANT: ThemeVariant = {
  key: "spectrum-stage",
  name: "Spectrum A — Stage (full scene)",
  css: `
${SCENE_FONTS}

:root {
  --credits-bg: transparent;
  --credits-color: ${SPECTRUM_WHITE};
  --credits-accent: #e7006a;
  --credits-font: "Oswald", "Arial Narrow", sans-serif;
  --credits-title-font: "Exo 2", "Arial Black", sans-serif;
  --credits-title-size: clamp(2rem, 4.6vw, 4rem);
  --credits-name-size: clamp(1.1rem, 2.4vw, 2rem);
  --credits-flourish-title-size: clamp(3rem, 10vw, 8rem);
  --credits-shadow: 0 0 0 transparent;
  --credits-glow: 0 0 0 transparent;
  --spectrum-scenery: block;
}
${scene}

/* The scene lives on <html> (not faded); only the crawl keeps the edge fade. */
body { background: transparent; }
.credits-roll, .credits-slideshow { z-index: 2; }

${titleCss([".credits-block__title", ".flourish__title"])}
.credits-block__title::after {
  width: 6rem;
  height: 3px;
  border-radius: 3px;
  background: ${TEXT_GRADIENT};
  opacity: 1;
}

/* Small captions in the pack's wide white style ("STREAM IS"). */
.flourish__badge,
.flourish__tagline,
.flourish__rating {
  font-family: "Michroma", sans-serif;
  font-style: normal;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  font-size: clamp(0.8rem, 1.4vw, 1.2rem);
  color: ${SPECTRUM_WHITE};
  border: none;
  box-shadow: none;
  padding: 0;
  filter: drop-shadow(0 0 6px rgba(247, 248, 252, 0.3));
}
.flourish--intro { gap: 0.6rem; }
.flourish__badge { order: 0; }
.flourish__title { order: 1; }
.flourish__tagline { order: 2; font-size: clamp(0.7rem, 1.1vw, 0.95rem); }
.flourish__rating { display: none; }

.credit { font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; }
.credit__amount { color: ${SPECTRUM_YELLOW}; opacity: 1; }
`,
  transparentOverride: ":root{--spectrum-scenery:none;} html{background:transparent;border:0;}",
};
