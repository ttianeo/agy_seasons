/**
 * Winter animated SVG wallpaper generator (`home`, `composer`, `chat`).
 *
 * Visual language:
 * - Three delicate, intricate 6-fold crystalline snowflake templates in 3 parallax
 *   depth layers falling smoothly at 8-24s
 * - Smooth, edge-feathered horizontal frost glow & aurora mist ribbon hugging
 *   the composer base (zero jagged peaks or bottom spikes)
 * - Dark mode: luminous glacier-white snowflakes + silky aurora borealis ribbons
 * - Light mode: crisp steel-blue & sapphire ice crystals + faceted ice-prism glints
 *   engineered for sharp contrast against #f5f9fe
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

function getWinterPalette(mode) {
  if (mode === 'light') {
    return {
      skyTop: '#a3ccf5',
      skyMid: '#d9ebfc',
      auraCore: '#3a84cc',
      auraMid: '#68ace8',
      auraSoft: '#cde4fa',
      haloCore: '#3882c9',
      haloMid: '#7cbbf2',
      flakePrimary: '#1e66b0',
      flakeSecondary: '#3a84cc',
      flakeCore: '#e6f3ff',
      flakeOutline: '#175291',
      frostMain: '#2872bd',
      frostSub: '#5196d9',
      frostHighlight: '#d9eeff',
      prismMain: '#1e66b0',
      prismCore: '#ffffff',
      auroraA: '#4e9ae3',
      auroraB: '#6fb8f5',
      auroraC: '#8398e8',
      bokehA: '#4892d6',
      bokehB: '#7ab8f0',
      auraOp: 0.34,
      haloOp: 0.4,
    };
  }
  return {
    skyTop: '#162d4a',
    skyMid: '#121d2e',
    auraCore: '#79c0f8',
    auraMid: '#4389d6',
    auraSoft: '#193557',
    haloCore: '#79c0f8',
    haloMid: '#58d4d8',
    flakePrimary: '#f2f9ff',
    flakeSecondary: '#a8dcff',
    flakeCore: '#ffffff',
    flakeOutline: '#79c0f8',
    frostMain: '#cce9ff',
    frostSub: '#79c0f8',
    frostHighlight: '#ffffff',
    prismMain: '#b8e4ff',
    prismCore: '#ffffff',
    auroraA: '#48d6e8',
    auroraB: '#5ce8c6',
    auroraC: '#8295f7',
    bokehA: '#79c0f8',
    bokehB: '#5ce0d6',
    auraOp: 0.44,
    haloOp: 0.48,
  };
}

function buildSnowflakeDefs(p) {
  // 1. Stellar Dendrite snowflake (6-fold paired 60-deg chevron branches, base diameter ~29u)
  const dendriteArms = [];
  for (let i = 0; i < 6; i += 1) {
    dendriteArms.push(
      `<g transform="rotate(${i * 60})">` +
      `<line x1="0" y1="0" x2="0" y2="-13.5" stroke="${p.flakePrimary}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M-3.7,-8.2 L0,-11 L3.7,-8.2" fill="none" stroke="${p.flakePrimary}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M-2.7,-4.8 L0,-7 L2.7,-4.8" fill="none" stroke="${p.flakeSecondary}" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="0" cy="-13.5" r="1.05" fill="${p.flakeCore}" stroke="${p.flakeOutline}" stroke-width="0.45"/>` +
      `</g>`
    );
  }
  const flakeDendrite =
    `<g id="wi-flake-dendrite">` +
    dendriteArms.join('') +
    `<polygon points="0,-3.3 2.86,-1.65 2.86,1.65 0,3.3 -2.86,1.65 -2.86,-1.65" fill="${p.flakeCore}" fill-opacity="0.9" stroke="${p.flakePrimary}" stroke-width="0.95"/>` +
    `</g>`;

  // 2. Faceted 6-point Crystal Star (base diameter ~26u)
  const starArms = [];
  for (let i = 0; i < 6; i += 1) {
    starArms.push(
      `<g transform="rotate(${i * 60})">` +
      `<polygon points="0,-13 2,-7.6 0,-3.6 -2,-7.6" fill="${p.flakePrimary}" fill-opacity="0.94" stroke="${p.flakeOutline}" stroke-opacity="0.38" stroke-width="0.45"/>` +
      `<line x1="0" y1="-3.6" x2="0" y2="-11.8" stroke="${p.flakeCore}" stroke-width="0.65" stroke-opacity="0.82"/>` +
      `</g>`
    );
  }
  const flakeStar =
    `<g id="wi-flake-star">` +
    `<polygon points="0,-5.2 4.5,-2.6 4.5,2.6 0,5.2 -4.5,2.6 -4.5,-2.6" fill="none" stroke="${p.flakeSecondary}" stroke-width="1.1"/>` +
    starArms.join('') +
    `<circle r="1.85" fill="${p.flakeCore}" stroke="${p.flakePrimary}" stroke-width="0.75"/>` +
    `</g>`;

  // 3. Delicate Hexagonal Rosette Plate (base diameter ~22.8u)
  const rosetteArms = [];
  for (let i = 0; i < 6; i += 1) {
    rosetteArms.push(
      `<g transform="rotate(${i * 60})">` +
      `<line x1="0" y1="0" x2="0" y2="-10.2" stroke="${p.flakeSecondary}" stroke-width="1.15" stroke-linecap="round"/>` +
      `<polygon points="0,-11.4 1.7,-9.2 0,-7.2 -1.7,-9.2" fill="${p.flakePrimary}" fill-opacity="0.9"/>` +
      `</g>`
    );
  }
  const flakeRosette =
    `<g id="wi-flake-rosette">` +
    `<polygon points="0,-6.2 5.37,-3.1 5.37,3.1 0,6.2 -5.37,3.1 -5.37,-3.1" fill="${p.flakeCore}" fill-opacity="0.4" stroke="${p.flakePrimary}" stroke-width="1.05"/>` +
    rosetteArms.join('') +
    `<circle r="1.55" fill="${p.flakeCore}"/>` +
    `</g>`;

  // 4. Faceted 4-point Ice-Prism Glint (base diameter 17u, crisp on Light & Dark)
  const prism =
    `<g id="wi-prism">` +
    `<path d="M0,-8.5 L1.9,-1.9 L8.5,0 L1.9,1.9 L0,8.5 L-1.9,1.9 L-8.5,0 L-1.9,-1.9 Z" fill="${p.prismMain}" fill-opacity="0.9"/>` +
    `<path d="M0,-5.1 L1.05,-1.05 L5.1,0 L1.05,1.05 L0,5.1 L-1.05,1.05 L-5.1,0 L-1.05,-1.05 Z" fill="${p.prismCore}"/>` +
    `<line x1="-4.4" y1="-4.4" x2="4.4" y2="4.4" stroke="${p.frostSub}" stroke-width="0.75" stroke-opacity="0.65"/>` +
    `<line x1="4.4" y1="-4.4" x2="-4.4" y2="4.4" stroke="${p.frostSub}" stroke-width="0.75" stroke-opacity="0.65"/>` +
    `</g>`;

  return flakeDendrite + flakeStar + flakeRosette + prism;
}

const WINTER_MOTION_CSS = `
  .wi-fall-near{animation:wiFallNear 9.7s linear infinite;}
  .wi-fall-mid{animation:wiFallMid 14.9s linear infinite;}
  .wi-fall-far{animation:wiFallFar 21.1s linear infinite;}
  .wi-flake-float{animation:wiFlakeFloat 12.7s ease-in-out infinite;}
  .wi-gutter{animation:wiGutter 19.3s linear infinite;}
  .wi-aurora-a{animation:wiAuroraA 17.9s ease-in-out infinite;}
  .wi-aurora-b{animation:wiAuroraB 23.3s ease-in-out infinite;}
  .wi-prism-glint{animation:wiPrismGlint 7.3s ease-in-out infinite;}
  .wi-breathe{animation:wiBreathe 15.7s ease-in-out infinite;}
  @keyframes wiFallNear{
    0%{transform:translate3d(-26px,-82px,0) rotate(0deg);opacity:0;}
    12%{opacity:0.96;}
    50%{transform:translate3d(20px,0,0) rotate(90deg);opacity:0.98;}
    88%{opacity:0.84;}
    100%{transform:translate3d(-14px,86px,0) rotate(180deg);opacity:0;}
  }
  @keyframes wiFallMid{
    0%{transform:translate3d(20px,-74px,0) rotate(0deg);opacity:0;}
    14%{opacity:0.86;}
    52%{transform:translate3d(-18px,2px,0) rotate(-78deg);opacity:0.9;}
    86%{opacity:0.72;}
    100%{transform:translate3d(16px,78px,0) rotate(-156deg);opacity:0;}
  }
  @keyframes wiFallFar{
    0%{transform:translate3d(-12px,-56px,0) rotate(0deg);opacity:0;}
    16%{opacity:0.68;}
    50%{transform:translate3d(10px,0,0) rotate(60deg);opacity:0.74;}
    84%{opacity:0.56;}
    100%{transform:translate3d(-8px,60px,0) rotate(120deg);opacity:0;}
  }
  @keyframes wiFlakeFloat{
    0%,100%{transform:translate3d(-8px,-7px,0) rotate(-18deg);opacity:0.76;}
    50%{transform:translate3d(9px,8px,0) rotate(22deg);opacity:0.98;}
  }
  @keyframes wiGutter{
    0%{transform:translate3d(-6px,-74px,0) rotate(0deg);opacity:0;}
    16%{opacity:0.78;}
    50%{transform:translate3d(7px,0,0) rotate(82deg);opacity:0.82;}
    84%{opacity:0.62;}
    100%{transform:translate3d(-5px,80px,0) rotate(165deg);opacity:0;}
  }
  @keyframes wiAuroraA{
    0%,100%{transform:translate3d(-28px,2px,0);opacity:0.66;}
    50%{transform:translate3d(28px,-6px,0);opacity:1;}
  }
  @keyframes wiAuroraB{
    0%,100%{transform:translate3d(26px,4px,0);opacity:0.58;}
    50%{transform:translate3d(-26px,-6px,0);opacity:0.94;}
  }
  @keyframes wiPrismGlint{
    0%,100%{transform:scale(0.64) rotate(0deg);opacity:0.32;}
    50%{transform:scale(1.18) rotate(35deg);opacity:0.98;}
  }
  @keyframes wiBreathe{
    0%,100%{transform:scale(0.97);opacity:0.78;}
    50%{transform:scale(1.04);opacity:1;}
  }
`;

/**
 * Generate Winter Home wallpaper (`1600x1000`, `xMidYMid slice`).
 * @param {'dark' | 'light'} mode
 */
export function generateWinterHomeSvg(mode) {
  const m = normalizeMode(mode);
  const p = getWinterPalette(m);
  const rng = createPrng(`winter-home-${m}`);

  // Dedicated muted, low-saturation Home wave/mist palette (keeps Composer/Chat untouched)
  const wave =
    m === 'dark'
      ? {
          slate: '#35557a',
          steel: '#4f78a6',
          mist: '#7ba4cf',
          indigo: '#445d8c',
          cradleMid: '#4b7eb3',
        }
      : {
          slate: '#7a9ec2',
          steel: '#95b4d1',
          mist: '#b2c9de',
          indigo: '#909fbf',
          cradleMid: p.haloMid,
        };

  const lightRayDefs =
    m === 'light'
      ? radialGrad('wi-ray-ice-a', [
          [0, wave.slate, 0.15],
          [42, wave.steel, 0.08],
          [74, wave.indigo, 0.03],
          [100, wave.indigo, 0],
        ]) +
        radialGrad('wi-ray-ice-b', [
          [0, wave.steel, 0.13],
          [44, wave.indigo, 0.07],
          [76, wave.slate, 0.025],
          [100, wave.slate, 0],
        ])
      : '';

  const defs =
    buildSnowflakeDefs(p) +
    linearGrad('wi-h-sky', '0%', '0%', '0%', '100%', [
      [0, p.skyTop, m === 'dark' ? 0.64 : 0.46],
      [44, p.skyMid, m === 'dark' ? 0.28 : 0.22],
      [85, p.skyMid, 0],
    ]) +
    radialGrad('wi-h-cradle', [
      [0, p.haloCore, p.haloOp],
      [48, wave.cradleMid, p.haloOp * 0.52],
      [80, p.auraSoft, p.haloOp * 0.14],
      [100, p.auraSoft, 0],
    ]) +
    linearGrad('wi-aur-g1', '0%', '0%', '100%', '100%', [
      [0, wave.slate, 0],
      [20, wave.slate, m === 'dark' ? 0.22 : 0.13],
      [52, wave.steel, m === 'dark' ? 0.24 : 0.15],
      [80, wave.indigo, m === 'dark' ? 0.17 : 0.1],
      [100, wave.indigo, 0],
    ]) +
    linearGrad('wi-aur-g2', '100%', '0%', '0%', '100%', [
      [0, wave.indigo, 0],
      [26, wave.steel, m === 'dark' ? 0.18 : 0.11],
      [62, wave.mist, m === 'dark' ? 0.16 : 0.09],
      [86, wave.slate, m === 'dark' ? 0.1 : 0.06],
      [100, wave.slate, 0],
    ]) +
    lightRayDefs;

  // Lowered, muted winter twilight wave ribbons (y ~ 248..503, calm clean sky above y ~ 0..240)
  const waveRibbons =
    `<g class="wi-aurora-a" style="${animTiming(17.9, 0.2)}">` +
    `<path d="M-160,330 C180,224 470,352 780,274 C1080,196 1390,326 1760,248 L1760,446 C1370,504 1060,382 770,450 C470,520 175,402 -160,474 Z" fill="url(#wi-aur-g1)"/>` +
    `</g>` +
    `<g class="wi-aurora-b" style="${animTiming(23.3, 0.64)}">` +
    `<path d="M-160,264 C230,360 550,222 890,316 C1180,394 1460,252 1760,320 L1760,498 C1430,428 1140,552 860,478 C540,394 220,510 -160,424 Z" fill="url(#wi-aur-g2)"/>` +
    `</g>`;

  // Atmospheric waves (Dark) + harmonized soft lowered frosty waves & feathered ice rays (Light)
  const skyEffect =
    m === 'dark'
      ? waveRibbons
      : waveRibbons +
        `<g class="wi-aurora-a" style="${animTiming(17.9, 0.24)}">` +
        `<g transform="translate(240,340) rotate(-30)"><ellipse cx="0" cy="0" rx="145" ry="360" fill="url(#wi-ray-ice-a)"/></g>` +
        `<g transform="translate(425,360) rotate(-35)"><ellipse cx="0" cy="0" rx="94" ry="320" fill="url(#wi-ray-ice-b)"/></g>` +
        `<g transform="translate(1360,340) rotate(30)"><ellipse cx="0" cy="0" rx="145" ry="360" fill="url(#wi-ray-ice-b)"/></g>` +
        `<g transform="translate(1175,360) rotate(35)"><ellipse cx="0" cy="0" rx="94" ry="320" fill="url(#wi-ray-ice-a)"/></g>` +
        `</g>`;

  // 3 Parallax depth layers of snowflakes across Composer Cradle Zone (y: 230..665) & upper flanks (zero frost-fern stalks)
  const flakeIds = ['wi-flake-dendrite', 'wi-flake-star', 'wi-flake-rosette'];
  const flakes = [];

  // Crisp delicate floating crystalline snowflakes framing upper-left & upper-right flanks (leaving greeting pill clear)
  const upperFlakes = [
    { x: 118, y: 84, id: 'wi-flake-dendrite', s: 0.86, p: 0.14 },
    { x: 248, y: 122, id: 'wi-flake-star', s: 0.78, p: 0.46 },
    { x: 162, y: 186, id: 'wi-flake-rosette', s: 0.74, p: 0.72 },
    { x: 374, y: 94, id: 'wi-flake-star', s: 0.70, p: 0.28 },
    { x: 1482, y: 86, id: 'wi-flake-dendrite', s: 0.84, p: 0.36 },
    { x: 1352, y: 124, id: 'wi-flake-star', s: 0.76, p: 0.64 },
    { x: 1438, y: 188, id: 'wi-flake-rosette', s: 0.72, p: 0.18 },
    { x: 1226, y: 96, id: 'wi-flake-star', s: 0.70, p: 0.82 },
  ];
  for (const uf of upperFlakes) {
    flakes.push(
      placedAnim({
        x: uf.x,
        y: uf.y,
        cls: 'wi-flake-float',
        dur: 12.7,
        phase: uf.p,
        opacity: 0.9,
        scale: uf.s,
        inner: `<use href="#${uf.id}"/>`,
      })
    );
  }

  // Far layer (19-24s, delicate)
  for (let i = 0; i < 14; i += 1) {
    flakes.push(
      placedAnim({
        x: rng.range(120, 1480),
        y: rng.range(120, 640),
        cls: 'wi-fall-far',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.52, 0.74),
        scale: rng.range(0.38, 0.56),
        inner: `<use href="#${rng.pick(flakeIds)}"/>`,
      })
    );
  }
  // Mid layer (13-17s)
  for (let i = 0; i < 13; i += 1) {
    flakes.push(
      placedAnim({
        x: rng.range(160, 1440),
        y: rng.range(235, 650),
        cls: 'wi-fall-mid',
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.72, 0.9),
        scale: rng.range(0.56, 0.74),
        inner: `<use href="#${rng.pick(flakeIds)}"/>`,
      })
    );
  }
  // Near layer (8-11s, crisp delicate foreground crystals, max ~26.8u in 1600x1000)
  for (let i = 0; i < 10; i += 1) {
    flakes.push(
      placedAnim({
        x: rng.range(190, 1410),
        y: rng.range(250, 645),
        cls: 'wi-fall-near',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.84, 0.98),
        scale: rng.range(0.72, 0.92),
        inner: `<use href="#${rng.pick(['wi-flake-dendrite', 'wi-flake-star'])}"/>`,
      })
    );
  }
  // Sparkling ice-prism glints across upper flanks & Composer Cradle Zone
  const glintCount = m === 'light' ? 14 : 10;
  for (let i = 0; i < glintCount; i += 1) {
    const inCradle = i < glintCount - 4;
    const x = inCradle
      ? rng.range(220, 1380)
      : i % 2 === 0
        ? rng.range(100, 460)
        : rng.range(1140, 1500);
    const y = inCradle ? rng.range(240, 625) : rng.range(72, 224);
    flakes.push(
      placedAnim({
        x,
        y,
        cls: 'wi-prism-glint',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.65, 0.95),
        scale: rng.range(0.56, 0.88),
        inner: '<use href="#wi-prism"/>',
      })
    );
  }

  const content =
    `<rect width="1600" height="1000" fill="url(#wi-h-sky)"/>` +
    skyEffect +
    `<g transform="translate(800,466)"><g class="wi-breathe" style="${animTiming(15.7, 0.28)}">` +
    `<ellipse cx="0" cy="0" rx="660" ry="255" fill="url(#wi-h-cradle)"/>` +
    `</g></g>` +
    `<g>${flakes.join('')}</g>`;

  return wrapHomeSvg({ style: WINTER_MOTION_CSS, defs, content });
}

/**
 * Generate Winter Chat-Column Composer wallpaper (`width="100%" height="100%"`, 5 responsive layers).
 * @param {'dark' | 'light'} mode
 */
export function generateWinterComposerSvg(mode) {
  const m = normalizeMode(mode);
  const p = getWinterPalette(m);
  const rng = createPrng(`winter-composer-${m}`);

  const defs =
    buildSnowflakeDefs(p) +
    radialGrad('wi-aura-wide', [
      [0, p.auraCore, p.auraOp * 0.96],
      [38, p.auraMid, p.auraOp * 0.52],
      [72, p.auraSoft, p.auraOp * 0.14],
      [94, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]) +
    radialGrad('wi-aura-ell', [
      [0, p.haloCore, p.auraOp * 0.9],
      [50, p.haloMid, p.auraOp * 0.34],
      [92, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]) +
    linearGrad('wi-rim-aurora', '0', '0', '1000', '0', [
      [0, p.auroraA, 0],
      [6, p.auroraA, 0],
      [25, p.auroraA, m === 'dark' ? 0.38 : 0.3],
      [50, p.auroraB, m === 'dark' ? 0.44 : 0.36],
      [75, p.auroraC, m === 'dark' ? 0.36 : 0.28],
      [94, p.auroraA, 0],
      [100, p.auroraA, 0],
    ], 'userSpaceOnUse') +
    linearGrad('wi-rim-line', '0', '0', '1000', '0', [
      [0, p.frostMain, 0],
      [6, p.frostMain, 0],
      [22, p.frostMain, m === 'dark' ? 0.72 : 0.65],
      [50, p.frostHighlight, m === 'dark' ? 0.88 : 0.76],
      [78, p.frostMain, m === 'dark' ? 0.72 : 0.65],
      [94, p.frostMain, 0],
      [100, p.frostMain, 0],
    ], 'userSpaceOnUse') +
    linearGrad('wi-mist-fill', '0', '0', '1000', '0', [
      [0, p.frostSub, 0],
      [6, p.frostSub, 0],
      [26, p.frostSub, m === 'dark' ? 0.2 : 0.16],
      [50, p.frostMain, m === 'dark' ? 0.26 : 0.22],
      [74, p.frostSub, m === 'dark' ? 0.2 : 0.16],
      [94, p.frostSub, 0],
      [100, p.frostSub, 0],
    ], 'userSpaceOnUse') +
    radialGrad('wi-send-glow', [
      [0, p.prismMain, m === 'dark' ? 0.5 : 0.36],
      [50, p.auraCore, m === 'dark' ? 0.2 : 0.14],
      [92, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]);

  // 1. Bottom composer frost/glacier aura cradle (edge-feathered radial ellipses)
  const auraLayer =
    `<ellipse cx="50%" cy="100%" rx="49%" ry="30%" fill="url(#wi-aura-wide)"/>` +
    `<ellipse cx="50%" cy="98%" rx="44%" ry="18%" fill="url(#wi-aura-ell)"/>`;

  // 2. Clean, serene horizontal frost mist & aurora shimmer (1000x240, edge-tapered, zero peaks/spikes)
  const horizonLayer =
    `<g class="wi-aurora-a" style="${animTiming(17.9, 0.32)}">` +
    `<path d="M-80,182 C240,136 510,204 760,156 C885,132 955,150 1080,174 L1080,264 L-80,264 Z" fill="url(#wi-rim-aurora)"/>` +
    `</g>` +
    `<path d="M-80,214 C250,198 540,224 780,206 C900,196 965,204 1080,214 L1080,264 L-80,264 Z" fill="url(#wi-mist-fill)"/>` +
    `<path d="M-80,198 C250,168 520,216 780,180 C895,164 960,176 1080,192" fill="none" stroke="url(#wi-rim-line)" stroke-width="2" stroke-opacity="0.82"/>` +
    `<path d="M-80,224 C270,212 530,232 790,216 C905,208 968,214 1080,222" fill="none" stroke="url(#wi-rim-line)" stroke-width="1.25" stroke-opacity="0.56"/>`;

  // 3. Bottom-left 1:1 delicate floating snowflakes & ice-prism glints (360x360, xMinYMax meet, max ~21u)
  const leftCornerLayer =
    placedAnim({
      x: 68,
      y: 294,
      cls: 'wi-flake-float',
      dur: 12.7,
      phase: 0.14,
      opacity: 0.9,
      scale: 0.72,
      inner: '<use href="#wi-flake-dendrite"/>',
    }) +
    placedAnim({
      x: 118,
      y: 256,
      cls: 'wi-flake-float',
      dur: 14.9,
      phase: 0.52,
      opacity: 0.84,
      scale: 0.66,
      inner: '<use href="#wi-flake-star"/>',
    }) +
    placedAnim({
      x: 78,
      y: 214,
      cls: 'wi-fall-mid',
      dur: 15.7,
      phase: 0.34,
      opacity: 0.8,
      scale: 0.62,
      inner: '<use href="#wi-flake-rosette"/>',
    }) +
    placedAnim({
      x: 102,
      y: 312,
      cls: 'wi-prism-glint',
      dur: 8.9,
      phase: 0.62,
      opacity: 0.84,
      scale: 0.64,
      inner: '<use href="#wi-prism"/>',
    }) +
    placedAnim({
      x: 132,
      y: 218,
      cls: 'wi-prism-glint',
      dur: 7.3,
      phase: 0.18,
      opacity: 0.9,
      scale: 0.74,
      inner: '<use href="#wi-prism"/>',
    });

  // 4. Bottom-right 1:1 delicate floating snowflakes & ice-prism glints hugging Send glow (max ~20.4u)
  const rightCornerLayer =
    `<ellipse cx="290" cy="286" rx="62" ry="56" fill="url(#wi-send-glow)"/>` +
    placedAnim({
      x: 292,
      y: 298,
      cls: 'wi-flake-float',
      dur: 13.1,
      phase: 0.48,
      opacity: 0.9,
      scale: 0.7,
      inner: '<use href="#wi-flake-dendrite"/>',
    }) +
    placedAnim({
      x: 242,
      y: 258,
      cls: 'wi-flake-float',
      dur: 11.3,
      phase: 0.16,
      opacity: 0.84,
      scale: 0.66,
      inner: '<use href="#wi-flake-star"/>',
    }) +
    placedAnim({
      x: 282,
      y: 216,
      cls: 'wi-fall-mid',
      dur: 14.9,
      phase: 0.74,
      opacity: 0.82,
      scale: 0.62,
      inner: '<use href="#wi-flake-rosette"/>',
    }) +
    placedAnim({
      x: 294,
      y: 264,
      cls: 'wi-prism-glint',
      dur: 7.3,
      phase: 0.42,
      opacity: 0.94,
      scale: 0.84,
      inner: '<use href="#wi-prism"/>',
    }) +
    placedAnim({
      x: 234,
      y: 222,
      cls: 'wi-prism-glint',
      dur: 9.7,
      phase: 0.8,
      opacity: 0.84,
      scale: 0.64,
      inner: '<use href="#wi-prism"/>',
    });

  // 5. Bottom-center 3 parallax layers of delicate falling snowflakes + ice-prism glints (640x280, max ~22.7u)
  const flakeIds = ['wi-flake-dendrite', 'wi-flake-star', 'wi-flake-rosette'];
  const centerItems = [];

  // Far parallax layer
  for (let i = 0; i < 8; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(78, 562),
        y: rng.range(52, 222),
        cls: 'wi-fall-far',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.5, 0.72),
        scale: rng.range(0.36, 0.5),
        inner: `<use href="#${rng.pick(flakeIds)}"/>`,
      })
    );
  }
  // Mid parallax layer
  for (let i = 0; i < 7; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(84, 556),
        y: rng.range(56, 218),
        cls: 'wi-fall-mid',
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.7, 0.88),
        scale: rng.range(0.5, 0.65),
        inner: `<use href="#${rng.pick(flakeIds)}"/>`,
      })
    );
  }
  // Near parallax layer (crisp foreground crystals, rendered ~17-22.7u)
  for (let i = 0; i < 5; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(96, 544),
        y: rng.range(58, 212),
        cls: 'wi-fall-near',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.82, 0.98),
        scale: rng.range(0.64, 0.78),
        inner: `<use href="#${rng.pick(['wi-flake-dendrite', 'wi-flake-star'])}"/>`,
      })
    );
  }
  // Ice-prism glints hovering along composer top rim
  const prismCount = m === 'light' ? 7 : 5;
  for (let i = 0; i < prismCount; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(108, 532),
        y: rng.range(64, 214),
        cls: 'wi-prism-glint',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.6, 0.92),
        scale: rng.range(0.5, 0.8),
        inner: '<use href="#wi-prism"/>',
      })
    );
  }

  // Ultra-sparse falling snowflakes in outer 3rem gutters
  const leftGutterItems = [];
  const rightGutterItems = [];
  for (let i = 0; i < 5; i += 1) {
    leftGutterItems.push(
      placedAnim({
        x: rng.range(16, 36),
        y: 80 + i * 112 + rng.range(-16, 16),
        cls: 'wi-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.52, 0.78),
        scale: rng.range(0.38, 0.56),
        inner: `<use href="#${rng.pick(flakeIds)}"/>`,
      })
    );
    rightGutterItems.push(
      placedAnim({
        x: rng.range(64, 84),
        y: 96 + i * 112 + rng.range(-16, 16),
        cls: 'wi-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.52, 0.78),
        scale: rng.range(0.38, 0.56),
        inner: `<use href="#${rng.pick(flakeIds)}"/>`,
      })
    );
  }

  return wrapComposerSvg({
    style: WINTER_MOTION_CSS,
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
 * Generate Winter ultra-calm ambient Chat backdrop (`1600x1000`, target 2-6 KiB).
 * @param {'dark' | 'light'} mode
 */
export function generateWinterChatSvg(mode) {
  const m = normalizeMode(mode);
  const p = getWinterPalette(m);
  const rng = createPrng(`winter-chat-${m}`);

  const style = `
    .wic-glow{animation:wicGlow 25.1s ease-in-out infinite;}
    .wic-orb{animation:wicOrb 21.1s ease-in-out infinite;}
    @keyframes wicGlow{
      0%,100%{transform:scale(0.96);opacity:0.72;}
      50%{transform:scale(1.05);opacity:1;}
    }
    @keyframes wicOrb{
      0%,100%{transform:translate3d(-10px,-10px,0) scale(0.92);opacity:0.3;}
      50%{transform:translate3d(12px,12px,0) scale(1.08);opacity:0.68;}
    }
  `;

  const defs =
    radialGrad('wic-g1', [
      [0, p.bokehA, m === 'dark' ? 0.36 : 0.28],
      [62, p.bokehB, m === 'dark' ? 0.12 : 0.08],
      [100, p.bokehB, 0],
    ]) +
    radialGrad('wic-g2', [
      [0, p.bokehB, m === 'dark' ? 0.3 : 0.24],
      [64, p.bokehA, m === 'dark' ? 0.08 : 0.06],
      [100, p.bokehA, 0],
    ]);

  const orbs = [];
  for (let i = 0; i < 8; i += 1) {
    const r = rng.range(38, 94);
    orbs.push(
      placedAnim({
        x: rng.range(130, 1470),
        y: rng.range(120, 880),
        cls: 'wic-orb',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.42, 0.72),
        inner: `<circle r="${fmt(r, 1)}" fill="url(#${i % 2 === 0 ? 'wic-g1' : 'wic-g2'})"/>`,
      })
    );
  }

  const content =
    `<g transform="translate(260,220)"><g class="wic-glow" style="${animTiming(25.1, 0.16)}"><circle r="490" fill="url(#wic-g1)"/></g></g>` +
    `<g transform="translate(1360,780)"><g class="wic-glow" style="${animTiming(27.1, 0.64)}"><circle r="520" fill="url(#wic-g2)"/></g></g>` +
    orbs.join('');

  return wrapChatSvg({ style, defs, content });
}
