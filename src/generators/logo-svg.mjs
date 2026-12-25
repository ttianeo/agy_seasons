/**
 * Four Seasons (`agy-seasons`) plugin logo generator.
 *
 * Output: 256x256 transparent-background minimalist SVG with ~11.7% outer margin
 * (all artwork strictly inside [30..226]). Four identical sculptural seasonal
 * leaf-petals arranged around (128, 128) carve a clean negative-space 4-point
 * composer spark in the center. Crisp from 20px up to 256px on both dark and
 * light backgrounds.
 */

import { fmt, linearGrad } from './svg-utils.mjs';

const CENTER = 128;
const OUTER_RADIUS = 98;
const AXIS_HALF_GAP = 6.5;
const TIP_Y = 85;
const JOIN_X = 21;
const TIP_HANDLE = 8.8;
const SPARK_CTRL = 18.5;

const QUADRANT_SEASONS = [
  {
    id: 'lg-spring',
    rotations: 0, // Top-left: Spring (Blossom Pink)
    grad: ['12%', '12%', '90%', '90%'],
    stops: [
      [0, '#f58ab6'],
      [100, '#d63e7c'],
    ],
  },
  {
    id: 'lg-summer',
    rotations: 1, // Top-right: Summer (Fresh Teal-Mint)
    grad: ['88%', '12%', '10%', '90%'],
    stops: [
      [0, '#3ad0ae'],
      [100, '#128976'],
    ],
  },
  {
    id: 'lg-autumn',
    rotations: 2, // Bottom-right: Autumn (Warm Maple Amber)
    grad: ['88%', '88%', '10%', '10%'],
    stops: [
      [0, '#f49f42'],
      [100, '#cc5018'],
    ],
  },
  {
    id: 'lg-winter',
    rotations: 3, // Bottom-left: Winter (Clear Ice Blue)
    grad: ['12%', '88%', '90%', '10%'],
    stops: [
      [0, '#63bbf9'],
      [100, '#256dc2'],
    ],
  },
];

/**
 * Rotate local (u, v) clockwise by `steps * 90` degrees around the origin and
 * translate to canvas center (128, 128).
 * @param {number} u
 * @param {number} v
 * @param {number} steps
 * @returns {string}
 */
function pt(u, v, steps) {
  let x = u;
  let y = v;
  for (let i = 0; i < steps; i += 1) {
    const nextX = -y;
    const nextY = x;
    x = nextX;
    y = nextY;
  }
  return `${fmt(CENTER + x, 1)},${fmt(CENTER + y, 1)}`;
}

/**
 * Build one G1-smooth sculptural leaf-petal path rotated into its quadrant.
 * All vertices and Bezier control points stay strictly inside [30..226].
 * @param {number} rotations
 * @returns {string}
 */
function buildPetalPath(rotations) {
  const joinY = Math.sqrt(OUTER_RADIUS * OUTER_RADIUS - JOIN_X * JOIN_X);
  // Unit tangent along outer circle going backward toward the vertical axis at (-JOIN_X, -joinY)
  const tx = joinY / OUTER_RADIUS;
  const ty = -JOIN_X / OUTER_RADIUS;
  const c2x = -JOIN_X + TIP_HANDLE * tx;
  const c2y = -joinY + TIP_HANDLE * ty;

  const g = AXIS_HALF_GAP;
  const topHandleY = -(TIP_Y + TIP_HANDLE);

  return (
    `M${pt(-g, -TIP_Y, rotations)} ` +
    `C${pt(-g, topHandleY, rotations)} ${pt(c2x, c2y, rotations)} ${pt(-JOIN_X, -joinY, rotations)} ` +
    `A${OUTER_RADIUS},${OUTER_RADIUS} 0 0,0 ${pt(-joinY, -JOIN_X, rotations)} ` +
    `C${pt(c2y, c2x, rotations)} ${pt(topHandleY, -g, rotations)} ${pt(-TIP_Y, -g, rotations)} ` +
    `C${pt(-SPARK_CTRL, -g, rotations)} ${pt(-g, -SPARK_CTRL, rotations)} ${pt(-g, -TIP_Y, rotations)} Z`
  );
}

/**
 * Generate the simplified Four Seasons plugin logo SVG (`256x256`, transparent background, ~11.7% margin).
 * @returns {string}
 */
export function generateLogoSvg() {
  const defs = QUADRANT_SEASONS.map(({ id, grad, stops }) =>
    linearGrad(id, grad[0], grad[1], grad[2], grad[3], stops),
  ).join('');

  const paths = QUADRANT_SEASONS.map(
    ({ id, rotations }) => `<path d="${buildPetalPath(rotations)}" fill="url(#${id})"/>`,
  ).join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<defs>${defs}</defs>` +
    `${paths}` +
    `</svg>`
  );
}
