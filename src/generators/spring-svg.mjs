/**
 * Spring animated SVG wallpaper generator (`home`, `composer`, `chat`).
 *
 * Visual language:
 * - Sculpted 5-petal notched sakura blossoms with inner glow & radiating stamens
 * - Three distinct fluttering single-petal paths with 3D-like rotate + scaleX tumble
 * - Graceful unattached drifting sakura blossoms, petals, and pollen sparkles
 * - Flowing pastel silk breeze ribbons cradling the composer
 * - Light mode uses richer rose-berry tones for crisp visibility on #fdf7f9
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

function getSpringPalette(mode) {
  if (mode === 'light') {
    return {
      skyTop: '#f5b2cb',
      skyMid: '#fae0ea',
      auraCore: '#e8689b',
      auraMid: '#f29bbd',
      auraSoft: '#f9cfe0',
      haloCore: '#e25c92',
      haloMid: '#f3a4c3',
      petalA1: '#f8a8c7',
      petalA2: '#d94c84',
      petalB1: '#f48cb4',
      petalB2: '#b83268',
      petalC1: '#fbc0d7',
      petalC2: '#e26296',
      petalStroke: '#9c2455',
      petalStrokeOp: 0.34,
      blossomInner: '#b52b63',
      stamen: '#d47f16',
      stamenTip: '#f5b841',
      ribbonA: '#d9578c',
      ribbonB: '#eb87b0',
      sparkle: '#d94b82',
      bokehA: '#e86f9f',
      bokehB: '#f29bc0',
      bokehC: '#d47ec2',
      particleOpBoost: 0.92,
      ribbonOp: 0.34,
      auraOp: 0.34,
      haloOp: 0.42,
    };
  }
  return {
    skyTop: '#4a2139',
    skyMid: '#261724',
    auraCore: '#f08bb2',
    auraMid: '#c45b91',
    auraSoft: '#6e2d54',
    haloCore: '#f48fb1',
    haloMid: '#c96ca5',
    petalA1: '#fff1f7',
    petalA2: '#f7a1c5',
    petalB1: '#ffd9ea',
    petalB2: '#ea75a7',
    petalC1: '#ffe8f2',
    petalC2: '#d988c6',
    petalStroke: '#ffffff',
    petalStrokeOp: 0.22,
    blossomInner: '#e05b92',
    stamen: '#ffe299',
    stamenTip: '#fff5cf',
    ribbonA: '#f7a8cc',
    ribbonB: '#c88ae0',
    sparkle: '#ffe4f0',
    bokehA: '#f59bc1',
    bokehB: '#d98ad4',
    bokehC: '#ffd0e5',
    particleOpBoost: 0.9,
    ribbonOp: 0.32,
    auraOp: 0.44,
    haloOp: 0.48,
  };
}

function buildSakuraDefs(p) {
  const notchedPetal = (r) =>
    `M0,-2 C${fmt(-r * 0.42)},${fmt(-r * 0.35)} ${fmt(-r * 0.48)},${fmt(-r * 0.88)} ${fmt(-r * 0.13)},${fmt(-r)} L0,${fmt(-r * 0.84)} L${fmt(r * 0.13)},${fmt(-r)} C${fmt(r * 0.48)},${fmt(-r * 0.88)} ${fmt(r * 0.42)},${fmt(-r * 0.35)} 0,-2 Z`;

  const makeBlossom = (id, r, gradId) => {
    const petals = [];
    const stamens = [];
    for (let i = 0; i < 5; i += 1) {
      const a = i * 72 - 90;
      petals.push(`<path d="${notchedPetal(r)}" transform="rotate(${a})"/>`);
      const sa = (i * 72 - 54) * (Math.PI / 180);
      const sx = Math.cos(sa) * (r * 0.34);
      const sy = Math.sin(sa) * (r * 0.34);
      stamens.push(
        `<line x1="0" y1="0" x2="${fmt(sx)}" y2="${fmt(sy)}" stroke="${p.stamen}" stroke-width="0.9" stroke-opacity="0.85"/>` +
        `<circle cx="${fmt(sx)}" cy="${fmt(sy)}" r="1.25" fill="${p.stamenTip}"/>`
      );
    }
    return (
      `<g id="${id}">` +
      `<g fill="url(#${gradId})" stroke="${p.petalStroke}" stroke-opacity="${p.petalStrokeOp}" stroke-width="0.7">${petals.join('')}</g>` +
      `<circle r="${fmt(r * 0.23)}" fill="${p.blossomInner}" fill-opacity="0.34"/>` +
      stamens.join('') +
      `<circle r="${fmt(r * 0.11)}" fill="${p.stamenTip}"/>` +
      `</g>`
    );
  };

  return (
    linearGrad('sp-pgrad-a', '0%', '0%', '100%', '100%', [
      [0, p.petalA1],
      [100, p.petalA2],
    ]) +
    linearGrad('sp-pgrad-b', '10%', '0%', '90%', '100%', [
      [0, p.petalB1],
      [100, p.petalB2],
    ]) +
    linearGrad('sp-pgrad-c', '0%', '10%', '100%', '90%', [
      [0, p.petalC1],
      [100, p.petalC2],
    ]) +
    makeBlossom('sp-blossom-lg', 19, 'sp-pgrad-a') +
    makeBlossom('sp-blossom-md', 13.5, 'sp-pgrad-b') +
    // Sculpted single notched sakura petals centered at (0,0)
    `<g id="sp-petal-1">` +
    `<path d="M0,9 C-6.5,5 -8.2,-3.5 -3,-9.2 L0,-6.6 L3,-9.2 C8.2,-3.5 6.5,5 0,9 Z" fill="url(#sp-pgrad-a)" stroke="${p.petalStroke}" stroke-opacity="${p.petalStrokeOp}" stroke-width="0.6"/>` +
    `<path d="M0,6.5 Q0.4,0 0,-5.5" stroke="${p.petalStroke}" stroke-opacity="0.22" stroke-width="0.55" fill="none"/>` +
    `</g>` +
    `<g id="sp-petal-2">` +
    `<path d="M0,7.5 C-5,4 -6.4,-3 -2.2,-7.8 L0,-5.5 L2.2,-7.8 C6.4,-3 5,4 0,7.5 Z" fill="url(#sp-pgrad-b)" stroke="${p.petalStroke}" stroke-opacity="${p.petalStrokeOp}" stroke-width="0.55"/>` +
    `</g>` +
    `<g id="sp-petal-3">` +
    `<path d="M-1,6.5 C-6,2 -5.5,-5.5 0,-7.5 C5.5,-5.5 6,2 1,6.5 L0,4.8 Z" fill="url(#sp-pgrad-c)" stroke="${p.petalStroke}" stroke-opacity="${p.petalStrokeOp}" stroke-width="0.5"/>` +
    `</g>` +
    // Tiny pollen sparkle
    `<g id="sp-spark">` +
    `<path d="M0,-4.5 L1.1,-1.1 L4.5,0 L1.1,1.1 L0,4.5 L-1.1,1.1 L-4.5,0 L-1.1,-1.1 Z" fill="${p.sparkle}"/>` +
    `</g>`
  );
}

const SPRING_MOTION_CSS = `
  .sp-float-a{animation:spFloatA 11.3s ease-in-out infinite;}
  .sp-float-b{animation:spFloatB 13.7s ease-in-out infinite;}
  .sp-drift-a{animation:spDriftA 13.1s ease-in-out infinite;}
  .sp-drift-b{animation:spDriftB 15.7s ease-in-out infinite;}
  .sp-drift-c{animation:spDriftC 11.3s ease-in-out infinite;}
  .sp-gutter{animation:spGutter 17.9s ease-in-out infinite;}
  .sp-ribbon{animation:spRibbon 16.7s ease-in-out infinite;}
  .sp-breathe{animation:spBreathe 13.7s ease-in-out infinite;}
  .sp-twinkle{animation:spTwinkle 8.9s ease-in-out infinite;}
  @keyframes spFloatA{
    0%,100%{transform:translate3d(-9px,7px,0) rotate(-10deg);opacity:0.74;}
    50%{transform:translate3d(10px,-8px,0) rotate(12deg);opacity:0.96;}
  }
  @keyframes spFloatB{
    0%,100%{transform:translate3d(9px,-6px,0) rotate(11deg);opacity:0.72;}
    50%{transform:translate3d(-10px,8px,0) rotate(-11deg);opacity:0.95;}
  }
  @keyframes spDriftA{
    0%{transform:translate3d(-72px,-64px,0) rotate(-32deg) scaleX(0.95);opacity:0;}
    14%{opacity:0.95;}
    42%{transform:translate3d(-8px,-4px,0) rotate(24deg) scaleX(0.55);opacity:0.92;}
    74%{transform:translate3d(48px,42px,0) rotate(78deg) scaleX(0.92);opacity:0.86;}
    100%{transform:translate3d(96px,84px,0) rotate(132deg) scaleX(0.6);opacity:0;}
  }
  @keyframes spDriftB{
    0%{transform:translate3d(-58px,-48px,0) rotate(18deg) scaleX(0.85);opacity:0;}
    16%{opacity:0.88;}
    52%{transform:translate3d(14px,10px,0) rotate(-36deg) scaleX(0.52);opacity:0.95;}
    84%{transform:translate3d(62px,52px,0) rotate(48deg) scaleX(0.9);opacity:0.74;}
    100%{transform:translate3d(88px,76px,0) rotate(94deg) scaleX(0.68);opacity:0;}
  }
  @keyframes spDriftC{
    0%{transform:translate3d(-44px,-32px,0) rotate(-14deg) scaleX(1);opacity:0;}
    18%{opacity:0.92;}
    50%{transform:translate3d(6px,2px,0) rotate(38deg) scaleX(0.56);opacity:0.96;}
    85%{transform:translate3d(48px,30px,0) rotate(84deg) scaleX(0.92);opacity:0.76;}
    100%{transform:translate3d(68px,46px,0) rotate(120deg) scaleX(0.7);opacity:0;}
  }
  @keyframes spGutter{
    0%{transform:translate3d(-6px,-68px,0) rotate(-25deg) scaleX(0.9);opacity:0;}
    18%{opacity:0.72;}
    50%{transform:translate3d(8px,0,0) rotate(34deg) scaleX(0.58);opacity:0.78;}
    82%{transform:translate3d(-5px,62px,0) rotate(96deg) scaleX(0.94);opacity:0.65;}
    100%{transform:translate3d(5px,92px,0) rotate(142deg) scaleX(0.7);opacity:0;}
  }
  @keyframes spRibbon{
    0%,100%{transform:translate3d(-16px,2px,0);opacity:0.68;}
    50%{transform:translate3d(16px,-4px,0);opacity:1;}
  }
  @keyframes spBreathe{
    0%,100%{transform:scale(0.97);opacity:0.78;}
    50%{transform:scale(1.04);opacity:1;}
  }
  @keyframes spTwinkle{
    0%,100%{transform:scale(0.65) rotate(0deg);opacity:0.28;}
    50%{transform:scale(1.18) rotate(45deg);opacity:0.96;}
  }
`;

/**
 * Generate Spring Home wallpaper (`1600x1000`, `xMidYMid slice`).
 * Engineered for Antigravity's vertical fade mask (100% top -> 60% at 35% -> 25% at 55%).
 * @param {'dark' | 'light'} mode
 */
export function generateSpringHomeSvg(mode) {
  const m = normalizeMode(mode);
  const p = getSpringPalette(m);
  const rng = createPrng(`spring-home-${m}`);

  const defs =
    buildSakuraDefs(p) +
    linearGrad('sp-home-sky', '0%', '0%', '0%', '100%', [
      [0, p.skyTop, m === 'dark' ? 0.56 : 0.42],
      [42, p.skyMid, m === 'dark' ? 0.24 : 0.2],
      [84, p.skyMid, 0],
    ]) +
    radialGrad('sp-home-cradle', [
      [0, p.haloCore, p.haloOp],
      [44, p.haloMid, p.haloOp * 0.56],
      [78, p.auraSoft, p.haloOp * 0.14],
      [100, p.auraSoft, 0],
    ]) +
    radialGrad('sp-home-corner-glow', [
      [0, p.auraCore, m === 'dark' ? 0.34 : 0.28],
      [62, p.auraMid, m === 'dark' ? 0.1 : 0.08],
      [100, p.auraSoft, 0],
    ]) +
    linearGrad('sp-rib-grad-a', '0%', '0%', '100%', '0%', [
      [0, p.ribbonA, 0],
      [25, p.ribbonA, p.ribbonOp],
      [65, p.ribbonB, p.ribbonOp * 0.9],
      [100, p.ribbonB, 0],
    ]) +
    linearGrad('sp-rib-grad-b', '0%', '0%', '100%', '0%', [
      [0, p.ribbonB, 0],
      [35, p.ribbonA, p.ribbonOp * 0.85],
      [78, p.ribbonB, p.ribbonOp * 0.6],
      [100, p.ribbonA, 0],
    ]);

  // Composer Cradle Zone (y: 240..660) — boosted contrast to shine through 60%->13% Home fade mask
  const cradleRibbons =
    `<g class="sp-ribbon" style="${animTiming(16.7, 0.18)}">` +
    `<path d="M120,375 C410,275 680,455 960,360 C1180,285 1380,350 1540,420" fill="none" stroke="url(#sp-rib-grad-a)" stroke-width="46" stroke-linecap="round"/>` +
    `<path d="M80,492 C390,415 690,565 1020,470 C1235,408 1420,468 1560,520" fill="none" stroke="url(#sp-rib-grad-b)" stroke-width="34" stroke-linecap="round"/>` +
    `<path d="M220,588 C510,515 790,630 1120,560 C1285,526 1410,558 1510,596" fill="none" stroke="url(#sp-rib-grad-a)" stroke-width="22" stroke-linecap="round"/>` +
    `</g>`;

  // Drifting petals & floating blossoms concentrated in upper flanks (avoiding greeting pill) + Composer Cradle Zone
  const particles = [];
  const petalIds = ['sp-petal-1', 'sp-petal-2', 'sp-petal-3'];
  const driftClasses = ['sp-drift-a', 'sp-drift-b', 'sp-drift-c'];

  // Graceful unattached floating sakura blossoms framing top-left & top-right (leaving x: 520..1080 clear)
  const upperBlossoms = [
    { x: 118, y: 84, id: 'sp-blossom-lg', s: 1.08, r: 14, cls: 'sp-float-a', dur: 11.3, p: 0.14 },
    { x: 242, y: 122, id: 'sp-blossom-md', s: 1.02, r: -18, cls: 'sp-float-b', dur: 13.7, p: 0.42 },
    { x: 168, y: 186, id: 'sp-blossom-md', s: 0.88, r: 26, cls: 'sp-float-a', dur: 12.7, p: 0.71 },
    { x: 356, y: 92, id: 'sp-blossom-lg', s: 0.92, r: -12, cls: 'sp-float-b', dur: 14.9, p: 0.28 },
    { x: 432, y: 168, id: 'sp-blossom-md', s: 0.84, r: 34, cls: 'sp-float-a', dur: 11.3, p: 0.85 },
    { x: 1482, y: 88, id: 'sp-blossom-lg', s: 1.06, r: -22, cls: 'sp-float-b', dur: 12.7, p: 0.36 },
    { x: 1356, y: 128, id: 'sp-blossom-md', s: 1.0, r: 16, cls: 'sp-float-a', dur: 11.3, p: 0.64 },
    { x: 1432, y: 192, id: 'sp-blossom-md', s: 0.88, r: -28, cls: 'sp-float-b', dur: 13.7, p: 0.19 },
    { x: 1244, y: 96, id: 'sp-blossom-lg', s: 0.9, r: 18, cls: 'sp-float-a', dur: 14.9, p: 0.52 },
    { x: 1168, y: 174, id: 'sp-blossom-md', s: 0.82, r: -30, cls: 'sp-float-b', dur: 12.7, p: 0.88 },
  ];
  for (const b of upperBlossoms) {
    particles.push(
      placedAnim({
        x: b.x,
        y: b.y,
        cls: b.cls,
        dur: b.dur,
        phase: b.p,
        opacity: 0.88,
        scale: b.s,
        rotate: b.r,
        inner: `<use href="#${b.id}"/>`,
      })
    );
  }

  // 24 vibrant petals sweeping through the Composer Cradle Zone (y: 235..665)
  for (let i = 0; i < 24; i += 1) {
    const x = rng.range(140, 1460);
    const y = rng.range(240, 655);
    const id = rng.pick(petalIds);
    const cls = rng.pick(driftClasses);
    const dur = rng.pick(PRIME_DURATIONS_MID);
    const scale = rng.range(0.82, 1.55);
    const opacity = rng.range(0.68, p.particleOpBoost);
    particles.push(
      placedAnim({
        x,
        y,
        cls,
        dur,
        phase: rng.next(),
        opacity,
        scale,
        rotate: rng.range(-40, 40),
        inner: `<use href="#${id}"/>`,
      })
    );
  }

  // 14 delicate upper-zone petals cascading cleanly across the left & right flanks (avoiding center greeting)
  for (let i = 0; i < 14; i += 1) {
    const leftSide = i % 2 === 0;
    const x = leftSide ? rng.range(85, 500) : rng.range(1100, 1515);
    const y = rng.range(68, 248);
    const id = i % 5 === 0 ? 'sp-blossom-md' : rng.pick(petalIds);
    const scale = id === 'sp-blossom-md' ? rng.range(0.58, 0.78) : rng.range(0.8, 1.3);
    particles.push(
      placedAnim({
        x,
        y,
        cls: rng.pick(driftClasses),
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.64, 0.9),
        scale,
        rotate: rng.range(-30, 30),
        inner: `<use href="#${id}"/>`,
      })
    );
  }

  // 10 subtle sparkling pollen accents across the upper flanks and composer cradle
  for (let i = 0; i < 10; i += 1) {
    particles.push(
      placedAnim({
        x: rng.range(240, 1360),
        y: rng.range(240, 620),
        cls: 'sp-twinkle',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.55, 0.88),
        scale: rng.range(0.75, 1.3),
        inner: '<use href="#sp-spark"/>',
      })
    );
  }

  const content =
    `<rect width="1600" height="1000" fill="url(#sp-home-sky)"/>` +
    `<ellipse cx="180" cy="140" rx="380" ry="260" fill="url(#sp-home-corner-glow)"/>` +
    `<ellipse cx="1420" cy="140" rx="380" ry="260" fill="url(#sp-home-corner-glow)"/>` +
    `<g transform="translate(800,458)"><g class="sp-breathe" style="${animTiming(13.7, 0.35)}">` +
    `<ellipse cx="0" cy="0" rx="640" ry="255" fill="url(#sp-home-cradle)"/>` +
    `</g></g>` +
    cradleRibbons +
    `<g>${particles.join('')}</g>`;

  return wrapHomeSvg({ style: SPRING_MOTION_CSS, defs, content });
}

/**
 * Generate Spring Chat-Column Composer wallpaper (`width="100%" height="100%"`, 5 responsive layers).
 * @param {'dark' | 'light'} mode
 */
export function generateSpringComposerSvg(mode) {
  const m = normalizeMode(mode);
  const p = getSpringPalette(m);
  const rng = createPrng(`spring-composer-${m}`);

  const defs =
    buildSakuraDefs(p) +
    radialGrad('sp-aura-wide', [
      [0, p.auraCore, p.auraOp * 0.96],
      [36, p.auraMid, p.auraOp * 0.56],
      [70, p.auraSoft, p.auraOp * 0.16],
      [94, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]) +
    radialGrad('sp-aura-ell', [
      [0, p.haloCore, p.auraOp * 0.9],
      [50, p.auraMid, p.auraOp * 0.34],
      [92, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]) +
    linearGrad('sp-hor-rib', '0', '0', '1000', '0', [
      [0, p.ribbonA, 0],
      [6, p.ribbonA, 0],
      [24, p.ribbonA, p.ribbonOp * 1.15],
      [50, p.ribbonB, p.ribbonOp * 1.35],
      [76, p.ribbonA, p.ribbonOp * 1.15],
      [94, p.ribbonB, 0],
      [100, p.ribbonB, 0],
    ], 'userSpaceOnUse') +
    linearGrad('sp-rim-line', '0', '0', '1000', '0', [
      [0, p.auraCore, 0],
      [6, p.auraCore, 0],
      [22, p.ribbonA, m === 'dark' ? 0.56 : 0.48],
      [50, p.sparkle, m === 'dark' ? 0.72 : 0.55],
      [78, p.ribbonA, m === 'dark' ? 0.56 : 0.48],
      [94, p.auraCore, 0],
      [100, p.auraCore, 0],
    ], 'userSpaceOnUse') +
    radialGrad('sp-send-glow', [
      [0, p.haloCore, m === 'dark' ? 0.5 : 0.36],
      [52, p.auraMid, m === 'dark' ? 0.18 : 0.12],
      [92, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]);

  // 1. Bottom composer aura cradle (edge-feathered radial ellipses — zero left/right seam)
  const auraLayer =
    `<ellipse cx="50%" cy="100%" rx="49%" ry="30%" fill="url(#sp-aura-wide)"/>` +
    `<ellipse cx="50%" cy="98%" rx="44%" ry="18%" fill="url(#sp-aura-ell)"/>`;

  // 2. Stretch-safe composer horizon edge trim (1000x240, preserveAspectRatio="none")
  const horizonLayer =
    `<g class="sp-ribbon" style="${animTiming(16.7, 0.3)}">` +
    `<path d="M-80,178 C210,122 420,196 680,148 C815,124 918,144 1080,172 L1080,264 L-80,264 Z" fill="url(#sp-hor-rib)" fill-opacity="0.48"/>` +
    `<path d="M-80,198 C240,158 510,218 760,172 C880,150 955,164 1080,186" fill="none" stroke="url(#sp-rim-line)" stroke-width="2.4"/>` +
    `<path d="M-80,226 C260,210 520,234 780,214 C900,206 965,212 1080,222" fill="none" stroke="url(#sp-rim-line)" stroke-width="1.6" stroke-opacity="0.72"/>` +
    `</g>`;

  // 3. Bottom-left 1:1 unattached drifting sakura blossoms, petals & sparkles (360x360, xMinYMax meet)
  // Kept strictly inside x: 34..166, y: 190..332 with zero trunks/branches/stems
  const leftCornerLayer =
    placedAnim({
      x: 68,
      y: 298,
      cls: 'sp-float-a',
      dur: 11.3,
      phase: 0.14,
      opacity: 0.84,
      scale: 0.82,
      rotate: -14,
      inner: '<use href="#sp-blossom-lg"/>',
    }) +
    placedAnim({
      x: 118,
      y: 264,
      cls: 'sp-float-b',
      dur: 13.7,
      phase: 0.48,
      opacity: 0.8,
      scale: 0.84,
      rotate: 22,
      inner: '<use href="#sp-blossom-md"/>',
    }) +
    placedAnim({
      x: 102,
      y: 214,
      cls: 'sp-drift-c',
      dur: 10.7,
      phase: 0.28,
      opacity: 0.88,
      scale: 0.96,
      inner: '<use href="#sp-petal-1"/>',
    }) +
    placedAnim({
      x: 74,
      y: 242,
      cls: 'sp-drift-c',
      dur: 13.1,
      phase: 0.68,
      opacity: 0.82,
      scale: 0.82,
      inner: '<use href="#sp-petal-2"/>',
    }) +
    placedAnim({
      x: 92,
      y: 278,
      cls: 'sp-drift-c',
      dur: 12.7,
      phase: 0.84,
      opacity: 0.78,
      scale: 0.78,
      inner: '<use href="#sp-petal-3"/>',
    }) +
    placedAnim({
      x: 56,
      y: 238,
      cls: 'sp-twinkle',
      dur: 8.9,
      phase: 0.36,
      opacity: 0.82,
      scale: 0.92,
      inner: '<use href="#sp-spark"/>',
    });

  // 4. Bottom-right 1:1 unattached drifting sakura accents hugging Send-button glow (360x360, xMaxYMax meet)
  // Kept strictly inside x: 194..332, y: 190..332 (send glow cx=290 rx=62 stays <= 352)
  const rightCornerLayer =
    `<ellipse cx="290" cy="286" rx="62" ry="56" fill="url(#sp-send-glow)"/>` +
    placedAnim({
      x: 292,
      y: 298,
      cls: 'sp-float-b',
      dur: 12.7,
      phase: 0.56,
      opacity: 0.84,
      scale: 0.8,
      rotate: 18,
      inner: '<use href="#sp-blossom-lg"/>',
    }) +
    placedAnim({
      x: 242,
      y: 262,
      cls: 'sp-float-a',
      dur: 11.3,
      phase: 0.22,
      opacity: 0.8,
      scale: 0.82,
      rotate: -20,
      inner: '<use href="#sp-blossom-md"/>',
    }) +
    placedAnim({
      x: 248,
      y: 214,
      cls: 'sp-drift-c',
      dur: 11.3,
      phase: 0.44,
      opacity: 0.88,
      scale: 0.92,
      inner: '<use href="#sp-petal-1"/>',
    }) +
    placedAnim({
      x: 278,
      y: 238,
      cls: 'sp-drift-c',
      dur: 13.7,
      phase: 0.78,
      opacity: 0.82,
      scale: 0.8,
      inner: '<use href="#sp-petal-2"/>',
    }) +
    placedAnim({
      x: 258,
      y: 276,
      cls: 'sp-drift-c',
      dur: 12.7,
      phase: 0.12,
      opacity: 0.78,
      scale: 0.76,
      inner: '<use href="#sp-petal-3"/>',
    }) +
    placedAnim({
      x: 298,
      y: 256,
      cls: 'sp-twinkle',
      dur: 7.3,
      phase: 0.2,
      opacity: 0.88,
      scale: 1.05,
      inner: '<use href="#sp-spark"/>',
    });

  // 5. Bottom-center 1:1 undistorted kinetic halo (640x280, xMidYMax meet)
  const centerItems = [];
  const petalIds = ['sp-petal-1', 'sp-petal-2', 'sp-petal-3'];
  const driftClasses = ['sp-drift-a', 'sp-drift-b', 'sp-drift-c'];
  for (let i = 0; i < 15; i += 1) {
    const x = rng.range(76, 564);
    const y = rng.range(48, 224);
    centerItems.push(
      placedAnim({
        x,
        y,
        cls: rng.pick(driftClasses),
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.62, p.particleOpBoost),
        scale: rng.range(0.7, 1.18),
        rotate: rng.range(-35, 35),
        inner: `<use href="#${rng.pick(petalIds)}"/>`,
      })
    );
  }
  for (let i = 0; i < 6; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(110, 530),
        y: rng.range(72, 212),
        cls: 'sp-twinkle',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.45, 0.82),
        scale: rng.range(0.65, 1.08),
        inner: '<use href="#sp-spark"/>',
      })
    );
  }
  const centerHaloLayer = centerItems.join('');

  // Ultra-sparse outer-gutter drift (strictly x: 10..36 left, 64..90 right so center prose stays 100% clean)
  const leftGutterItems = [];
  const rightGutterItems = [];
  for (let i = 0; i < 4; i += 1) {
    leftGutterItems.push(
      placedAnim({
        x: rng.range(14, 34),
        y: 85 + i * 135 + rng.range(-20, 20),
        cls: 'sp-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.45, 0.68),
        scale: rng.range(0.62, 0.88),
        inner: `<use href="#${rng.pick(petalIds)}"/>`,
      })
    );
    rightGutterItems.push(
      placedAnim({
        x: rng.range(66, 86),
        y: 110 + i * 135 + rng.range(-20, 20),
        cls: 'sp-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.45, 0.68),
        scale: rng.range(0.62, 0.88),
        inner: `<use href="#${rng.pick(petalIds)}"/>`,
      })
    );
  }

  return wrapComposerSvg({
    style: SPRING_MOTION_CSS,
    defs,
    auraLayer,
    horizonLayer,
    leftCornerLayer,
    rightCornerLayer,
    centerHaloLayer,
    leftGutterLayer: leftGutterItems.join(''),
    rightGutterLayer: rightGutterItems.join(''),
  });
}

/**
 * Generate Spring ultra-calm ambient Chat backdrop (`1600x1000`, target 2-6 KiB).
 * Theme renders with opacity: 0.4 so assistant prose stays crisp.
 * @param {'dark' | 'light'} mode
 */
export function generateSpringChatSvg(mode) {
  const m = normalizeMode(mode);
  const p = getSpringPalette(m);
  const rng = createPrng(`spring-chat-${m}`);

  const style = `
    .sc-glow{animation:scGlow 23.3s ease-in-out infinite;}
    .sc-orb{animation:scOrb 19.7s ease-in-out infinite;}
    @keyframes scGlow{
      0%,100%{transform:scale(0.96);opacity:0.72;}
      50%{transform:scale(1.05);opacity:1;}
    }
    @keyframes scOrb{
      0%,100%{transform:translate3d(-12px,-10px,0) scale(0.94);opacity:0.32;}
      50%{transform:translate3d(14px,12px,0) scale(1.08);opacity:0.68;}
    }
  `;

  const defs =
    radialGrad('sc-g1', [
      [0, p.bokehA, m === 'dark' ? 0.36 : 0.28],
      [60, p.bokehB, m === 'dark' ? 0.12 : 0.09],
      [100, p.bokehB, 0],
    ]) +
    radialGrad('sc-g2', [
      [0, p.bokehC, m === 'dark' ? 0.3 : 0.22],
      [65, p.bokehA, m === 'dark' ? 0.08 : 0.06],
      [100, p.bokehA, 0],
    ]);

  const orbs = [];
  for (let i = 0; i < 8; i += 1) {
    const r = rng.range(38, 96);
    const fill = i % 2 === 0 ? 'url(#sc-g1)' : 'url(#sc-g2)';
    orbs.push(
      placedAnim({
        x: rng.range(120, 1480),
        y: rng.range(120, 880),
        cls: 'sc-orb',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.45, 0.72),
        inner: `<circle r="${fmt(r, 1)}" fill="${fill}"/>`,
      })
    );
  }

  const content =
    `<g transform="translate(260,220)"><g class="sc-glow" style="${animTiming(23.3, 0.15)}"><circle r="480" fill="url(#sc-g1)"/></g></g>` +
    `<g transform="translate(1360,780)"><g class="sc-glow" style="${animTiming(27.1, 0.58)}"><circle r="520" fill="url(#sc-g2)"/></g></g>` +
    orbs.join('');

  return wrapChatSvg({ style, defs, content });
}
