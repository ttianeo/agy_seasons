/**
 * Summer animated SVG wallpaper generator (`home`, `composer`, `chat`).
 *
 * Distinct dual-mode visual design:
 * - Dark mode: Nocturnal lakeside sanctuary with luminescent warm-gold & emerald
 *   fireflies rising from behind the composer and subtle expanding water ripples.
 * - Light mode: Sunlit summer glow with airy feathered golden-jade sunbeams,
 *   translucent sunlit bokeh discs, and shimmering golden-jade air motes
 *   (high contrast against #f4fbf9).
 */

import {
  PRIME_DURATIONS_FAST,
  PRIME_DURATIONS_MID,
  PRIME_DURATIONS_SLOW,
  animTiming,
  createPrng,
  fmt,
  linearGrad,
  normalizeMode,
  placedAnim,
  radialGrad,
  wrapChatSvg,
  wrapComposerSvg,
  wrapHomeSvg,
} from './svg-utils.mjs';

const SUMMER_MOTION_CSS = `
  .su-ff-rise-a{animation:suFfRiseA 11.3s ease-in-out infinite;}
  .su-ff-rise-b{animation:suFfRiseB 14.9s ease-in-out infinite;}
  .su-ff-hover{animation:suFfHover 8.9s ease-in-out infinite;}
  .su-ripple{animation:suRipple 9.7s ease-out infinite;}
  .su-beam{animation:suBeam 15.7s ease-in-out infinite;}
  .su-bokeh{animation:suBokeh 13.1s ease-in-out infinite;}
  .su-mote{animation:suMote 8.9s ease-in-out infinite;}
  .su-gutter{animation:suGutter 17.9s ease-in-out infinite;}
  .su-breathe{animation:suBreathe 14.9s ease-in-out infinite;}
  @keyframes suFfRiseA{
    0%{transform:translate3d(-16px,56px,0) scale(0.76);opacity:0;}
    18%{opacity:0.96;}
    44%{transform:translate3d(18px,4px,0) scale(1.12);opacity:0.46;}
    68%{transform:translate3d(-12px,-34px,0) scale(1.18);opacity:1;}
    88%{opacity:0.65;}
    100%{transform:translate3d(14px,-74px,0) scale(0.72);opacity:0;}
  }
  @keyframes suFfRiseB{
    0%{transform:translate3d(18px,52px,0) scale(0.8);opacity:0;}
    22%{opacity:0.86;}
    52%{transform:translate3d(-16px,-6px,0) scale(1.16);opacity:1;}
    76%{transform:translate3d(12px,-42px,0) scale(0.9);opacity:0.42;}
    100%{transform:translate3d(-14px,-76px,0) scale(0.7);opacity:0;}
  }
  @keyframes suFfHover{
    0%,100%{transform:translate3d(-8px,6px,0) scale(0.88);opacity:0.44;}
    36%{transform:translate3d(9px,-7px,0) scale(1.15);opacity:1;}
    68%{transform:translate3d(3px,4px,0) scale(0.95);opacity:0.58;}
  }
  @keyframes suRipple{
    0%{transform:scale(0.55);opacity:0;}
    24%{opacity:0.68;}
    72%{opacity:0.3;}
    100%{transform:scale(1.42);opacity:0;}
  }
  @keyframes suBeam{
    0%,100%{transform:translate3d(-16px,0,0);opacity:0.68;}
    50%{transform:translate3d(16px,4px,0);opacity:1;}
  }
  @keyframes suBokeh{
    0%,100%{transform:translate3d(-12px,14px,0) scale(0.9);opacity:0.42;}
    50%{transform:translate3d(14px,-16px,0) scale(1.12);opacity:0.9;}
  }
  @keyframes suMote{
    0%,100%{transform:translate3d(-8px,10px,0) scale(0.65) rotate(0deg);opacity:0.3;}
    50%{transform:translate3d(10px,-12px,0) scale(1.18) rotate(45deg);opacity:0.96;}
  }
  @keyframes suGutter{
    0%{transform:translate3d(-6px,56px,0) scale(0.8);opacity:0;}
    22%{opacity:0.78;}
    55%{transform:translate3d(8px,0,0) scale(1.08);opacity:0.45;}
    80%{opacity:0.82;}
    100%{transform:translate3d(-5px,-62px,0) scale(0.75);opacity:0;}
  }
  @keyframes suBreathe{
    0%,100%{transform:scale(0.96);opacity:0.78;}
    50%{transform:scale(1.05);opacity:1;}
  }
`;

function buildDarkSummerDefs() {
  return (
    radialGrad('su-ff-gold-g', [
      [0, '#fffce0', 1],
      [18, '#fae26e', 0.92],
      [48, '#7af0a6', 0.36],
      [100, '#46c9b0', 0],
    ]) +
    radialGrad('su-ff-jade-g', [
      [0, '#f2fffb', 1],
      [20, '#72f5d8', 0.88],
      [52, '#34bd9f', 0.32],
      [100, '#125c54', 0],
    ]) +
    `<g id="su-ff-gold">` +
    `<circle r="20" fill="url(#su-ff-gold-g)"/>` +
    `<circle r="3.1" fill="#fffbe6"/>` +
    `<circle r="1.5" fill="#ffffff"/>` +
    `</g>` +
    `<g id="su-ff-jade">` +
    `<circle r="17" fill="url(#su-ff-jade-g)"/>` +
    `<circle r="2.6" fill="#e6fff8"/>` +
    `<circle r="1.2" fill="#ffffff"/>` +
    `</g>` +
    `<g id="su-ripple-el">` +
    `<ellipse rx="56" ry="13" fill="none" stroke="#68e6ca" stroke-width="1.35" stroke-opacity="0.58"/>` +
    `<ellipse rx="34" ry="7.8" fill="none" stroke="#f5e078" stroke-width="0.95" stroke-opacity="0.46"/>` +
    `</g>`
  );
}

function buildLightSummerDefs() {
  return (
    radialGrad('su-bokeh-jade-g', [
      [0, '#ffffff', 0.55],
      [48, '#47c9ac', 0.34],
      [85, '#17947e', 0.24],
      [100, '#0e7866', 0],
    ]) +
    radialGrad('su-bokeh-gold-g', [
      [0, '#fff9d6', 0.65],
      [52, '#f0c44d', 0.34],
      [86, '#d99e26', 0.2],
      [100, '#c78a1a', 0],
    ]) +
    radialGrad('su-ray-gold', [
      [0, '#f7ce5e', 0.36],
      [38, '#f5d473', 0.2],
      [70, '#72dec4', 0.08],
      [92, '#38bfa6', 0],
      [100, '#38bfa6', 0],
    ]) +
    radialGrad('su-ray-jade', [
      [0, '#4ed4b7', 0.32],
      [42, '#7ce3cb', 0.17],
      [72, '#f2c85b', 0.07],
      [92, '#38bfa6', 0],
      [100, '#38bfa6', 0],
    ]) +
    `<g id="su-bokeh-jade">` +
    `<circle r="24" fill="url(#su-bokeh-jade-g)"/>` +
    `<circle r="21" fill="none" stroke="#1b9c85" stroke-opacity="0.26" stroke-width="1"/>` +
    `</g>` +
    `<g id="su-bokeh-gold">` +
    `<circle r="20" fill="url(#su-bokeh-gold-g)"/>` +
    `<circle r="17.5" fill="none" stroke="#d99f26" stroke-opacity="0.28" stroke-width="1"/>` +
    `</g>` +
    `<g id="su-mote-gold">` +
    `<path d="M0,-6.5 L1.4,-1.4 L6.5,0 L1.4,1.4 L0,6.5 L-1.4,1.4 L-6.5,0 L-1.4,-1.4 Z" fill="#d99a1e"/>` +
    `<circle r="1.7" fill="#fff4bd"/>` +
    `</g>` +
    `<g id="su-mote-jade">` +
    `<path d="M0,-5.5 L1.2,-1.2 L5.5,0 L1.2,1.2 L0,5.5 L-1.2,1.2 L-5.5,0 L-1.2,-1.2 Z" fill="#138c77"/>` +
    `<circle r="1.4" fill="#c8fff0"/>` +
    `</g>`
  );
}

/**
 * Generate Summer Home wallpaper (`1600x1000`, `xMidYMid slice`).
 * @param {'dark' | 'light'} mode
 */
export function generateSummerHomeSvg(mode) {
  const m = normalizeMode(mode);
  const rng = createPrng(`summer-home-${m}`);

  if (m === 'dark') {
    const defs =
      buildDarkSummerDefs() +
      linearGrad('su-h-sky', '0%', '0%', '0%', '100%', [
        [0, '#0f363c', 0.62],
        [44, '#0f272c', 0.28],
        [86, '#0d171a', 0],
      ]) +
      radialGrad('su-h-cradle', [
        [0, '#46c9b0', 0.44],
        [36, '#39b89e', 0.26],
        [68, '#d9c55b', 0.12],
        [100, '#0d171a', 0],
      ]) +
      radialGrad('su-h-moon', [
        [0, '#8ef5dc', 0.26],
        [55, '#2b8a7d', 0.1],
        [100, '#0d171a', 0],
      ]);

    const ripples = [
      { x: 460, y: 575, s: 1.4, p: 0.12 },
      { x: 810, y: 615, s: 1.75, p: 0.48 },
      { x: 1140, y: 565, s: 1.35, p: 0.78 },
    ]
      .map((r) =>
        placedAnim({
          x: r.x,
          y: r.y,
          cls: 'su-ripple',
          dur: 9.7,
          phase: r.p,
          opacity: 0.65,
          scale: r.s,
          inner: '<use href="#su-ripple-el"/>',
        })
      )
      .join('');

    const fireflies = [];
    // 34 vibrant luminescent fireflies drifting across Composer Cradle Zone (y: 230..655) & upper flanks (zero stems/reeds)
    for (let i = 0; i < 34; i += 1) {
      const inCradle = i < 20;
      const x = inCradle
        ? rng.range(180, 1420)
        : i % 2 === 0
          ? rng.range(80, 500)
          : rng.range(1100, 1520);
      const y = inCradle ? rng.range(245, 645) : rng.range(65, 250);
      const id = rng.chance(0.58) ? 'su-ff-gold' : 'su-ff-jade';
      const cls = rng.pick(['su-ff-rise-a', 'su-ff-rise-b', 'su-ff-hover']);
      fireflies.push(
        placedAnim({
          x,
          y,
          cls,
          dur: rng.pick(cls === 'su-ff-hover' ? PRIME_DURATIONS_FAST : PRIME_DURATIONS_MID),
          phase: rng.next(),
          opacity: rng.range(0.72, 1),
          scale: rng.range(0.75, 1.45),
          inner: `<use href="#${id}"/>`,
        })
      );
    }

    const content =
      `<rect width="1600" height="1000" fill="url(#su-h-sky)"/>` +
      `<ellipse cx="220" cy="150" rx="340" ry="230" fill="url(#su-h-moon)"/>` +
      `<ellipse cx="1380" cy="150" rx="340" ry="230" fill="url(#su-h-moon)"/>` +
      `<g transform="translate(800,468)"><g class="su-breathe" style="${animTiming(14.9, 0.25)}">` +
      `<ellipse cx="0" cy="0" rx="640" ry="255" fill="url(#su-h-cradle)"/>` +
      `</g></g>` +
      ripples +
      `<g>${fireflies.join('')}</g>`;

    return wrapHomeSvg({ style: SUMMER_MOTION_CSS, defs, content });
  }

  // Light Mode: Soft Feathered Golden-Jade Sunbeams, Sunlit Bokeh & Air Motes (zero stems/branches)
  const defs =
    buildLightSummerDefs() +
    linearGrad('su-hl-sky', '0%', '0%', '0%', '100%', [
      [0, '#a6ebd8', 0.44],
      [42, '#d8f7ee', 0.24],
      [84, '#f4fbf9', 0],
    ]) +
    radialGrad('su-hl-cradle', [
      [0, '#38bfa6', 0.34],
      [45, '#f2ca5c', 0.2],
      [80, '#8fe6d2', 0.08],
      [100, '#f4fbf9', 0],
    ]);

  // Elongated rotated radial ellipses create organic, feathered diagonal sunbeams with zero hard edges
  const beams =
    `<g class="su-beam" style="${animTiming(15.7, 0.2)}">` +
    `<g transform="translate(240,210) rotate(-30)"><ellipse cx="0" cy="0" rx="158" ry="520" fill="url(#su-ray-gold)"/></g>` +
    `<g transform="translate(420,235) rotate(-34)"><ellipse cx="0" cy="0" rx="102" ry="480" fill="url(#su-ray-jade)"/></g>` +
    `<g transform="translate(110,245) rotate(-24)"><ellipse cx="0" cy="0" rx="110" ry="440" fill="url(#su-ray-jade)" opacity="0.82"/></g>` +
    `<g transform="translate(1360,210) rotate(30)"><ellipse cx="0" cy="0" rx="158" ry="520" fill="url(#su-ray-gold)"/></g>` +
    `<g transform="translate(1180,235) rotate(34)"><ellipse cx="0" cy="0" rx="102" ry="480" fill="url(#su-ray-jade)"/></g>` +
    `<g transform="translate(1490,245) rotate(24)"><ellipse cx="0" cy="0" rx="110" ry="440" fill="url(#su-ray-jade)" opacity="0.82"/></g>` +
    `</g>`;

  const particles = [];
  // 22 luminous sunlit bokeh discs across upper flanks & Composer Cradle Zone (avoiding greeting pill)
  for (let i = 0; i < 22; i += 1) {
    const inCradle = i < 16;
    const x = inCradle
      ? rng.range(180, 1420)
      : i % 2 === 0
        ? rng.range(90, 480)
        : rng.range(1120, 1510);
    const y = inCradle ? rng.range(245, 645) : rng.range(68, 240);
    particles.push(
      placedAnim({
        x,
        y,
        cls: 'su-bokeh',
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.58, 0.9),
        scale: rng.range(0.72, 1.55),
        inner: `<use href="#${i % 2 === 0 ? 'su-bokeh-jade' : 'su-bokeh-gold'}"/>`,
      })
    );
  }
  // 20 twinkling golden-jade air motes across upper flanks & Composer Cradle Zone
  for (let i = 0; i < 20; i += 1) {
    const inCradle = i < 14;
    const x = inCradle
      ? rng.range(220, 1380)
      : i % 2 === 0
        ? rng.range(110, 470)
        : rng.range(1130, 1490);
    const y = inCradle ? rng.range(235, 635) : rng.range(72, 235);
    particles.push(
      placedAnim({
        x,
        y,
        cls: 'su-mote',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.65, 0.96),
        scale: rng.range(0.75, 1.35),
        inner: `<use href="#${i % 3 === 0 ? 'su-mote-jade' : 'su-mote-gold'}"/>`,
      })
    );
  }

  const content =
    `<rect width="1600" height="1000" fill="url(#su-hl-sky)"/>` +
    beams +
    `<g transform="translate(800,462)"><g class="su-breathe" style="${animTiming(14.9, 0.35)}">` +
    `<ellipse cx="0" cy="0" rx="640" ry="250" fill="url(#su-hl-cradle)"/>` +
    `</g></g>` +
    `<g>${particles.join('')}</g>`;

  return wrapHomeSvg({ style: SUMMER_MOTION_CSS, defs, content });
}

/**
 * Generate Summer Chat-Column Composer wallpaper (`width="100%" height="100%"`, 5 responsive layers).
 * @param {'dark' | 'light'} mode
 */
export function generateSummerComposerSvg(mode) {
  const m = normalizeMode(mode);
  const rng = createPrng(`summer-composer-${m}`);

  if (m === 'dark') {
    const defs =
      buildDarkSummerDefs() +
      radialGrad('su-aura-wide', [
        [0, '#2ea895', 0.44],
        [38, '#1d6e68', 0.25],
        [72, '#103438', 0.08],
        [94, '#0d171a', 0],
        [100, '#0d171a', 0],
      ]) +
      radialGrad('su-aura-ell', [
        [0, '#46c9b0', 0.4],
        [50, '#a6db72', 0.14],
        [92, '#0d171a', 0],
        [100, '#0d171a', 0],
      ]) +
      linearGrad('su-water-fill', '0', '0', '1000', '0', [
        [0, '#184d52', 0],
        [6, '#184d52', 0],
        [24, '#184d52', 0.3],
        [50, '#1f6368', 0.36],
        [76, '#184d52', 0.3],
        [94, '#184d52', 0],
        [100, '#184d52', 0],
      ], 'userSpaceOnUse') +
      linearGrad('su-water-rim', '0', '0', '1000', '0', [
        [0, '#46c9b0', 0],
        [6, '#46c9b0', 0],
        [25, '#5ce0c4', 0.56],
        [50, '#f2df79', 0.68],
        [75, '#5ce0c4', 0.56],
        [94, '#46c9b0', 0],
        [100, '#46c9b0', 0],
      ], 'userSpaceOnUse') +
      radialGrad('su-send-glow', [
        [0, '#f7e16e', 0.44],
        [48, '#46c9b0', 0.2],
        [92, '#0d171a', 0],
        [100, '#0d171a', 0],
      ]);

    const auraLayer =
      `<ellipse cx="50%" cy="100%" rx="49%" ry="30%" fill="url(#su-aura-wide)"/>` +
      `<ellipse cx="50%" cy="98%" rx="44%" ry="18%" fill="url(#su-aura-ell)"/>`;

    // Stretch-safe nocturnal water shimmer & ripple horizon (1000x240, zero left/right seam)
    const horizonLayer =
      `<path d="M-80,188 C230,152 470,206 720,168 C860,148 945,162 1080,182 L1080,264 L-80,264 Z" fill="url(#su-water-fill)"/>` +
      `<path d="M-80,196 C260,166 520,214 780,176 C900,158 965,170 1080,186" fill="none" stroke="url(#su-water-rim)" stroke-width="2.2"/>` +
      `<path d="M40,222 C310,208 560,232 820,212 C910,205 945,210 960,218" fill="none" stroke="url(#su-water-rim)" stroke-width="1.3" stroke-opacity="0.65"/>` +
      placedAnim({
        x: 340,
        y: 196,
        cls: 'su-ripple',
        dur: 9.7,
        phase: 0.18,
        opacity: 0.58,
        scale: 1.5,
        inner: '<use href="#su-ripple-el"/>',
      }) +
      placedAnim({
        x: 680,
        y: 204,
        cls: 'su-ripple',
        dur: 11.3,
        phase: 0.64,
        opacity: 0.54,
        scale: 1.35,
        inner: '<use href="#su-ripple-el"/>',
      });

    // Bottom-left nocturnal fireflies & subtle lakeside water ripple (x: 42..164, y: 196..334, zero reeds/stems)
    const leftCornerLayer =
      placedAnim({
        x: 96,
        y: 318,
        cls: 'su-ripple',
        dur: 10.7,
        phase: 0.24,
        opacity: 0.52,
        scale: 0.78,
        inner: '<use href="#su-ripple-el"/>',
      }) +
      placedAnim({
        x: 68,
        y: 286,
        cls: 'su-ff-hover',
        dur: 9.7,
        phase: 0.14,
        opacity: 0.94,
        scale: 1.02,
        inner: '<use href="#su-ff-gold"/>',
      }) +
      placedAnim({
        x: 108,
        y: 232,
        cls: 'su-ff-hover',
        dur: 8.9,
        phase: 0.46,
        opacity: 0.92,
        scale: 0.92,
        inner: '<use href="#su-ff-jade"/>',
      }) +
      placedAnim({
        x: 136,
        y: 274,
        cls: 'su-ff-rise-a',
        dur: 11.3,
        phase: 0.72,
        opacity: 0.88,
        scale: 0.82,
        inner: '<use href="#su-ff-jade"/>',
      }) +
      placedAnim({
        x: 78,
        y: 212,
        cls: 'su-ff-rise-b',
        dur: 13.1,
        phase: 0.38,
        opacity: 0.86,
        scale: 0.78,
        inner: '<use href="#su-ff-gold"/>',
      });

    // Bottom-right golden fireflies & water ripple hugging Send-button glow (x: 196..328, y: 196..334, zero reeds/stems)
    const rightCornerLayer =
      `<ellipse cx="290" cy="286" rx="62" ry="56" fill="url(#su-send-glow)"/>` +
      placedAnim({
        x: 264,
        y: 320,
        cls: 'su-ripple',
        dur: 11.3,
        phase: 0.62,
        opacity: 0.5,
        scale: 0.74,
        inner: '<use href="#su-ripple-el"/>',
      }) +
      placedAnim({
        x: 290,
        y: 266,
        cls: 'su-ff-hover',
        dur: 7.3,
        phase: 0.14,
        opacity: 0.98,
        scale: 1.08,
        inner: '<use href="#su-ff-gold"/>',
      }) +
      placedAnim({
        x: 244,
        y: 222,
        cls: 'su-ff-rise-b',
        dur: 13.1,
        phase: 0.5,
        opacity: 0.88,
        scale: 0.86,
        inner: '<use href="#su-ff-jade"/>',
      }) +
      placedAnim({
        x: 228,
        y: 286,
        cls: 'su-ff-hover',
        dur: 9.7,
        phase: 0.78,
        opacity: 0.9,
        scale: 0.88,
        inner: '<use href="#su-ff-gold"/>',
      }) +
      placedAnim({
        x: 286,
        y: 214,
        cls: 'su-ff-rise-a',
        dur: 14.9,
        phase: 0.32,
        opacity: 0.86,
        scale: 0.78,
        inner: '<use href="#su-ff-jade"/>',
      });

    // Bottom-center rising fireflies drifting past composer top edge (640x280)
    const centerItems = [];
    for (let i = 0; i < 16; i += 1) {
      const id = rng.chance(0.58) ? 'su-ff-gold' : 'su-ff-jade';
      const cls = rng.pick(['su-ff-rise-a', 'su-ff-rise-b', 'su-ff-hover']);
      centerItems.push(
        placedAnim({
          x: rng.range(78, 562),
          y: rng.range(64, 226),
          cls,
          dur: rng.pick(cls === 'su-ff-hover' ? PRIME_DURATIONS_FAST : PRIME_DURATIONS_MID),
          phase: rng.next(),
          opacity: rng.range(0.68, 0.98),
          scale: rng.range(0.66, 1.18),
          inner: `<use href="#${id}"/>`,
        })
      );
    }

    // Ultra-sparse gutter fireflies
    const leftGutterItems = [];
    const rightGutterItems = [];
    for (let i = 0; i < 4; i += 1) {
      leftGutterItems.push(
        placedAnim({
          x: rng.range(16, 36),
          y: 95 + i * 135 + rng.range(-18, 18),
          cls: 'su-gutter',
          dur: rng.pick(PRIME_DURATIONS_SLOW),
          phase: rng.next(),
          opacity: rng.range(0.55, 0.8),
          scale: rng.range(0.58, 0.85),
          inner: `<use href="#${i % 2 === 0 ? 'su-ff-gold' : 'su-ff-jade'}"/>`,
        })
      );
      rightGutterItems.push(
        placedAnim({
          x: rng.range(64, 84),
          y: 120 + i * 135 + rng.range(-18, 18),
          cls: 'su-gutter',
          dur: rng.pick(PRIME_DURATIONS_SLOW),
          phase: rng.next(),
          opacity: rng.range(0.55, 0.8),
          scale: rng.range(0.58, 0.85),
          inner: `<use href="#${i % 2 === 0 ? 'su-ff-jade' : 'su-ff-gold'}"/>`,
        })
      );
    }

    return wrapComposerSvg({
      style: SUMMER_MOTION_CSS,
      defs,
      auraLayer,
      horizonLayer,
      leftCornerLayer,
      rightCornerLayer,
      centerHaloLayer: centerItems.join(''),
      leftGutterLayer: leftGutterItems.join(''),
      rightGutterLayer: rightGutterItems.join(''),
    });
  }

  // Light Mode Composer: Sunlit Golden-Jade Cradle, Leaf Sprays, Bokeh & Shimmering Air Motes
  const defs =
    buildLightSummerDefs() +
    radialGrad('su-laura-wide', [
      [0, '#38bfa6', 0.34],
      [40, '#f0c659', 0.2],
      [74, '#a8ebd9', 0.08],
      [94, '#f4fbf9', 0],
      [100, '#f4fbf9', 0],
    ]) +
    radialGrad('su-laura-ell', [
      [0, '#f5cc5d', 0.34],
      [50, '#3bc2a6', 0.18],
      [92, '#f4fbf9', 0],
      [100, '#f4fbf9', 0],
    ]) +
    linearGrad('su-lrim', '0', '0', '1000', '0', [
      [0, '#2bb59b', 0],
      [6, '#2bb59b', 0],
      [25, '#19947d', 0.45],
      [50, '#d99e24', 0.56],
      [75, '#19947d', 0.45],
      [94, '#2bb59b', 0],
      [100, '#2bb59b', 0],
    ], 'userSpaceOnUse') +
    radialGrad('su-lsend-glow', [
      [0, '#f2c44d', 0.4],
      [50, '#38bfa6', 0.16],
      [92, '#f4fbf9', 0],
      [100, '#f4fbf9', 0],
    ]);

  const auraLayer =
    `<ellipse cx="50%" cy="100%" rx="49%" ry="30%" fill="url(#su-laura-wide)"/>` +
    `<ellipse cx="50%" cy="98%" rx="44%" ry="18%" fill="url(#su-laura-ell)"/>`;

  const horizonLayer =
    `<g class="su-beam" style="${animTiming(15.7, 0.35)}">` +
    `<path d="M-80,184 C230,136 480,202 740,158 C865,136 945,154 1080,176 L1080,264 L-80,264 Z" fill="url(#su-lrim)" fill-opacity="0.32"/>` +
    `<path d="M-80,196 C250,160 515,216 775,174 C895,154 960,168 1080,184" fill="none" stroke="url(#su-lrim)" stroke-width="2.2"/>` +
    `</g>`;

  // Bottom-left soft diagonal sunbeams, sunlit bokeh & shimmering air motes (x: 34..166, y: 188..332, zero stems)
  const leftCornerLayer =
    `<g transform="translate(88,266) rotate(-26)"><g class="su-beam" style="${animTiming(15.7, 0.18)}">` +
    `<ellipse cx="0" cy="0" rx="28" ry="62" fill="url(#su-ray-gold)" opacity="0.84"/>` +
    `<ellipse cx="26" cy="4" rx="18" ry="52" fill="url(#su-ray-jade)" opacity="0.72"/>` +
    `</g></g>` +
    placedAnim({
      x: 68,
      y: 294,
      cls: 'su-bokeh',
      dur: 14.9,
      phase: 0.12,
      opacity: 0.78,
      scale: 0.92,
      inner: '<use href="#su-bokeh-jade"/>',
    }) +
    placedAnim({
      x: 114,
      y: 230,
      cls: 'su-bokeh',
      dur: 13.1,
      phase: 0.42,
      opacity: 0.8,
      scale: 0.84,
      inner: '<use href="#su-bokeh-gold"/>',
    }) +
    placedAnim({
      x: 132,
      y: 298,
      cls: 'su-bokeh',
      dur: 16.7,
      phase: 0.76,
      opacity: 0.68,
      scale: 0.68,
      inner: '<use href="#su-bokeh-gold"/>',
    }) +
    placedAnim({
      x: 74,
      y: 206,
      cls: 'su-mote',
      dur: 8.9,
      phase: 0.65,
      opacity: 0.9,
      scale: 0.98,
      inner: '<use href="#su-mote-gold"/>',
    }) +
    placedAnim({
      x: 122,
      y: 266,
      cls: 'su-mote',
      dur: 10.7,
      phase: 0.24,
      opacity: 0.84,
      scale: 0.86,
      inner: '<use href="#su-mote-jade"/>',
    });

  // Bottom-right soft diagonal sunbeams, sunlit bokeh & shimmering air motes hugging Send glow (x: 194..332, zero stems)
  const rightCornerLayer =
    `<ellipse cx="290" cy="286" rx="62" ry="56" fill="url(#su-lsend-glow)"/>` +
    `<g transform="translate(270,264) rotate(26)"><g class="su-beam" style="${animTiming(15.7, 0.56)}">` +
    `<ellipse cx="0" cy="0" rx="28" ry="62" fill="url(#su-ray-gold)" opacity="0.82"/>` +
    `<ellipse cx="-26" cy="4" rx="18" ry="52" fill="url(#su-ray-jade)" opacity="0.7"/>` +
    `</g></g>` +
    placedAnim({
      x: 292,
      y: 296,
      cls: 'su-bokeh',
      dur: 13.1,
      phase: 0.28,
      opacity: 0.76,
      scale: 0.88,
      inner: '<use href="#su-bokeh-gold"/>',
    }) +
    placedAnim({
      x: 248,
      y: 224,
      cls: 'su-bokeh',
      dur: 14.9,
      phase: 0.7,
      opacity: 0.8,
      scale: 0.86,
      inner: '<use href="#su-bokeh-jade"/>',
    }) +
    placedAnim({
      x: 226,
      y: 294,
      cls: 'su-bokeh',
      dur: 16.7,
      phase: 0.44,
      opacity: 0.68,
      scale: 0.68,
      inner: '<use href="#su-bokeh-jade"/>',
    }) +
    placedAnim({
      x: 294,
      y: 266,
      cls: 'su-mote',
      dur: 7.3,
      phase: 0.2,
      opacity: 0.94,
      scale: 1.08,
      inner: '<use href="#su-mote-gold"/>',
    }) +
    placedAnim({
      x: 246,
      y: 264,
      cls: 'su-mote',
      dur: 9.7,
      phase: 0.82,
      opacity: 0.86,
      scale: 0.88,
      inner: '<use href="#su-mote-jade"/>',
    });

  // Bottom-center sunlit bokeh & shimmering air motes (640x280)
  const centerItems = [];
  for (let i = 0; i < 10; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(86, 554),
        y: rng.range(58, 224),
        cls: 'su-bokeh',
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.52, 0.86),
        scale: rng.range(0.58, 1.15),
        inner: `<use href="#${i % 2 === 0 ? 'su-bokeh-jade' : 'su-bokeh-gold'}"/>`,
      })
    );
  }
  for (let i = 0; i < 10; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(92, 548),
        y: rng.range(54, 218),
        cls: 'su-mote',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.62, 0.94),
        scale: rng.range(0.7, 1.18),
        inner: `<use href="#${i % 3 === 0 ? 'su-mote-jade' : 'su-mote-gold'}"/>`,
      })
    );
  }

  // Ultra-sparse sunlit motes in outer gutters
  const leftGutterItems = [];
  const rightGutterItems = [];
  for (let i = 0; i < 4; i += 1) {
    leftGutterItems.push(
      placedAnim({
        x: rng.range(16, 36),
        y: 100 + i * 135 + rng.range(-18, 18),
        cls: 'su-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.5, 0.74),
        scale: rng.range(0.65, 0.9),
        inner: `<use href="#${i % 2 === 0 ? 'su-mote-gold' : 'su-mote-jade'}"/>`,
      })
    );
    rightGutterItems.push(
      placedAnim({
        x: rng.range(64, 84),
        y: 120 + i * 135 + rng.range(-18, 18),
        cls: 'su-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.5, 0.74),
        scale: rng.range(0.65, 0.9),
        inner: `<use href="#${i % 2 === 0 ? 'su-mote-jade' : 'su-mote-gold'}"/>`,
      })
    );
  }

  return wrapComposerSvg({
    style: SUMMER_MOTION_CSS,
    defs,
    auraLayer,
    horizonLayer,
    leftCornerLayer,
    rightCornerLayer,
    centerHaloLayer: centerItems.join(''),
    leftGutterLayer: leftGutterItems.join(''),
    rightGutterLayer: rightGutterItems.join(''),
  });
}

/**
 * Generate Summer ultra-calm ambient Chat backdrop (`1600x1000`, target 2-6 KiB).
 * @param {'dark' | 'light'} mode
 */
export function generateSummerChatSvg(mode) {
  const m = normalizeMode(mode);
  const rng = createPrng(`summer-chat-${m}`);

  const style = `
    .suc-glow{animation:sucGlow 25.1s ease-in-out infinite;}
    .suc-orb{animation:sucOrb 19.3s ease-in-out infinite;}
    @keyframes sucGlow{
      0%,100%{transform:scale(0.96);opacity:0.7;}
      50%{transform:scale(1.05);opacity:1;}
    }
    @keyframes sucOrb{
      0%,100%{transform:translate3d(-10px,12px,0) scale(0.92);opacity:0.3;}
      50%{transform:translate3d(12px,-14px,0) scale(1.08);opacity:0.7;}
    }
  `;

  const c1 = m === 'dark' ? '#46c9b0' : '#2bb59b';
  const c2 = m === 'dark' ? '#e8d86b' : '#e6b847';

  const defs =
    radialGrad('suc-g1', [
      [0, c1, m === 'dark' ? 0.34 : 0.26],
      [62, c1, m === 'dark' ? 0.1 : 0.08],
      [100, c1, 0],
    ]) +
    radialGrad('suc-g2', [
      [0, c2, m === 'dark' ? 0.28 : 0.22],
      [60, c2, m === 'dark' ? 0.08 : 0.06],
      [100, c2, 0],
    ]);

  const orbs = [];
  for (let i = 0; i < 8; i += 1) {
    const r = rng.range(36, 92);
    orbs.push(
      placedAnim({
        x: rng.range(140, 1460),
        y: rng.range(120, 880),
        cls: 'suc-orb',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.42, 0.72),
        inner: `<circle r="${fmt(r, 1)}" fill="url(#${i % 2 === 0 ? 'suc-g1' : 'suc-g2'})"/>`,
      })
    );
  }

  const content =
    `<g transform="translate(240,220)"><g class="suc-glow" style="${animTiming(25.1, 0.2)}"><circle r="480" fill="url(#suc-g1)"/></g></g>` +
    `<g transform="translate(1360,780)"><g class="suc-glow" style="${animTiming(27.1, 0.65)}"><circle r="500" fill="url(#suc-g2)"/></g></g>` +
    orbs.join('');

  return wrapChatSvg({ style, defs, content });
}
