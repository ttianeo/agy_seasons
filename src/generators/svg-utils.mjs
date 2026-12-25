/**
 * Shared deterministic SVG utilities, layout wrappers, and animation helpers
 * for the `agy-seasons` Antigravity Desktop plugin.
 *
 * Pure Node.js ESM, zero dependencies, 100% deterministic output.
 */

export const PRIME_DURATIONS_FAST = [7.3, 8.9, 9.7, 10.7, 11.3, 12.7];
export const PRIME_DURATIONS_MID = [13.1, 14.9, 15.7, 16.7, 17.9, 19.3];
export const PRIME_DURATIONS_SLOW = [19.7, 21.1, 22.9, 23.3, 25.1, 27.1];

/**
 * Normalize theme mode to `'dark'` or `'light'`.
 * @param {string} mode
 * @returns {'dark' | 'light'}
 */
export function normalizeMode(mode) {
  return String(mode).toLowerCase() === 'light' ? 'light' : 'dark';
}

/**
 * Compact numeric formatter for clean SVG coordinates and sizes.
 * @param {number} value
 * @param {number} [digits=2]
 * @returns {string}
 */
export function fmt(value, digits = 2) {
  const fixed = Number(value).toFixed(digits);
  if (!fixed.includes('.')) return fixed;
  const trimmed = fixed.replace(/\.?0+$/, '');
  return trimmed === '-0' ? '0' : trimmed;
}

/**
 * Deterministic Mulberry32 PRNG seeded from a string or integer.
 * Never uses Math.random().
 * @param {string | number} seedInput
 */
export function createPrng(seedInput) {
  let seed = 0x811c9dc5;
  const str = String(seedInput);
  for (let i = 0; i < str.length; i += 1) {
    seed ^= str.charCodeAt(i);
    seed = Math.imul(seed, 0x01000193);
  }
  let state = seed >>> 0;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    chance(probability) {
      return next() < probability;
    },
  };
}

/**
 * Build an inline CSS animation timing declaration with negative delay so
 * frame 0 is already gracefully distributed in motion.
 * @param {number} durationSec
 * @param {number} phaseRatio Value in [0, 1)
 * @param {string} [extra='']
 * @returns {string}
 */
export function animTiming(durationSec, phaseRatio, extra = '') {
  const dur = fmt(durationSec, 2);
  const delay = fmt(-(durationSec * (phaseRatio % 1)), 2);
  const tail = extra ? `;${extra}` : '';
  return `animation-duration:${dur}s;animation-delay:${delay}s${tail}`;
}

/**
 * Render an XML-safe <linearGradient>.
 * @param {string} id
 * @param {string | number} x1
 * @param {string | number} y1
 * @param {string | number} x2
 * @param {string | number} y2
 * @param {Array<[string | number, string, number?]>} stops
 * @param {string} [units='objectBoundingBox']
 */
export function linearGrad(id, x1, y1, x2, y2, stops, units = 'objectBoundingBox') {
  const unitAttr = units === 'userSpaceOnUse' ? ' gradientUnits="userSpaceOnUse"' : '';
  const body = stops
    .map(([offset, color, opacity]) => {
      const off = typeof offset === 'number' ? `${fmt(offset, 1)}%` : offset;
      const op = opacity === undefined ? '' : ` stop-opacity="${fmt(opacity, 3)}"`;
      return `<stop offset="${off}" stop-color="${color}"${op}/>`;
    })
    .join('');
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${unitAttr}>${body}</linearGradient>`;
}

/**
 * Render an XML-safe <radialGradient>.
 * @param {string} id
 * @param {Array<[string | number, string, number?]>} stops
 * @param {object} [opts]
 */
export function radialGrad(id, stops, opts = {}) {
  const cx = opts.cx ?? '50%';
  const cy = opts.cy ?? '50%';
  const r = opts.r ?? '50%';
  const fx = opts.fx !== undefined ? ` fx="${opts.fx}"` : '';
  const fy = opts.fy !== undefined ? ` fy="${opts.fy}"` : '';
  const unitAttr = opts.units === 'userSpaceOnUse' ? ' gradientUnits="userSpaceOnUse"' : '';
  const body = stops
    .map(([offset, color, opacity]) => {
      const off = typeof offset === 'number' ? `${fmt(offset, 1)}%` : offset;
      const op = opacity === undefined ? '' : ` stop-opacity="${fmt(opacity, 3)}"`;
      return `<stop offset="${off}" stop-color="${color}"${op}/>`;
    })
    .join('');
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx}${fy}${unitAttr}>${body}</radialGradient>`;
}

/**
 * Place a centered animated element at (x, y) so transform keyframes operate
 * around local (0, 0) and reduced-motion freezes cleanly at a balanced base
 * position and opacity.
 */
export function placedAnim({
  x,
  y,
  cls,
  dur,
  phase,
  opacity = 1,
  scale = 1,
  rotate = 0,
  inner,
}) {
  const parts = [`translate(${fmt(x)},${fmt(y)})`];
  if (rotate !== 0) parts.push(`rotate(${fmt(rotate, 1)})`);
  if (scale !== 1) parts.push(`scale(${fmt(scale, 3)})`);
  const style = animTiming(dur, phase);
  const opAttr = opacity === 1 ? '' : ` opacity="${fmt(opacity, 3)}"`;
  return `<g transform="${parts.join(' ')}"${opAttr}><g class="${cls}" style="${style}">${inner}</g></g>`;
}

/**
 * Base reduced-motion CSS block guaranteed in every animated wallpaper SVG.
 * Uses no XML-unsafe characters (<, >, &).
 */
export const REDUCED_MOTION_CSS =
  '@media (prefers-reduced-motion: reduce){*{animation:none !important;transition:none !important;}}';

/**
 * Compact CSS whitespace cleanly without altering selectors or keyframe tokens.
 * @param {string} css
 */
export function compactCss(css) {
  return css
    .replace(/\s+/g, ' ')
    .replace(/\s*([{:;,}])\s*/g, '$1')
    .trim();
}

/**
 * Wrap a Home wallpaper SVG (`1600x1000`, `xMidYMid slice`).
 */
export function wrapHomeSvg({ style, defs, content }) {
  const css = compactCss(`${style} ${REDUCED_MOTION_CSS}`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">` +
    `<style>${css}</style>` +
    `<defs>${defs}</defs>` +
    `${content}` +
    `</svg>`
  );
}

/**
 * Wrap a Chat-column Composer wallpaper SVG (`width="100%" height="100%"`, no root viewBox)
 * with 5 core responsive composer-anchored layers plus optional ultra-sparse outer-gutter drift.
 */
export function wrapComposerSvg({
  style,
  defs,
  auraLayer,
  horizonLayer,
  leftCornerLayer,
  rightCornerLayer,
  centerHaloLayer,
  leftGutterLayer = '',
  rightGutterLayer = '',
}) {
  const css = compactCss(`${style} ${REDUCED_MOTION_CSS}`);
  const leftGutter = leftGutterLayer
    ? `<svg x="0" y="6%" width="100%" height="56%" viewBox="0 0 100 600" preserveAspectRatio="xMinYMid meet">${leftGutterLayer}</svg>`
    : '';
  const rightGutter = rightGutterLayer
    ? `<svg x="0" y="6%" width="100%" height="56%" viewBox="0 0 100 600" preserveAspectRatio="xMaxYMid meet">${rightGutterLayer}</svg>`
    : '';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">` +
    `<style>${css}</style>` +
    `<defs>${defs}</defs>` +
    `<g class="layer-aura">${auraLayer}</g>` +
    `<svg x="0" y="76%" width="100%" height="24%" viewBox="0 0 1000 240" preserveAspectRatio="none">${horizonLayer}</svg>` +
    leftGutter +
    rightGutter +
    `<svg x="0" y="54%" width="100%" height="46%" viewBox="0 0 360 360" preserveAspectRatio="xMinYMax meet">${leftCornerLayer}</svg>` +
    `<svg x="0" y="54%" width="100%" height="46%" viewBox="0 0 360 360" preserveAspectRatio="xMaxYMax meet">${rightCornerLayer}</svg>` +
    `<svg x="0" y="64%" width="100%" height="36%" viewBox="0 0 640 280" preserveAspectRatio="xMidYMax meet">${centerHaloLayer}</svg>` +
    `</svg>`
  );
}

/**
 * Wrap an ultra-calm ambient Chat backdrop SVG (`1600x1000`, `xMidYMid slice`, target 2–6 KiB).
 */
export function wrapChatSvg({ style, defs, content }) {
  const css = compactCss(`${style} ${REDUCED_MOTION_CSS}`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">` +
    `<style>${css}</style>` +
    `<defs>${defs}</defs>` +
    `${content}` +
    `</svg>`
  );
}
