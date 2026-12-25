/**
 * Autumn animated SVG wallpaper generator (`home`, `composer`, `chat`).
 *
 * Visual language:
 * - Three finely detailed botanical autumn leaf templates (zero heart-shaped silhouettes):
 *   1. 7-lobe Japanese Maple (Acer palmatum) with deeply incised serrated fingers & 7 radiating veins
 *   2. 5-lobe Serrated Red Maple with bold toothed crowns, branching veins & edge highlight
 *   3. Elongated Serrated Autumn Leaf (Zelkova / birch style) with curved asymmetric toothed blade & herringbone veins
 * - Layered crimson, vermilion, terracotta, burnt amber, and antique gold multi-stop gradients
 * - Delicate, well-proportioned leaf scale (~18-26px max span in composer) with pendulum-swaying fall
 * - Warm golden-hour sunset glow cradling the bottom composer (zero side trunks, zero seams)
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

function getAutumnPalette(mode) {
  if (mode === 'light') {
    return {
      skyTop: '#f5be8e',
      skyMid: '#fae3cb',
      auraCore: '#d96b27',
      auraMid: '#eb9a49',
      auraSoft: '#f8d7b2',
      haloCore: '#df782e',
      haloMid: '#f2b15c',
      crimson1: '#f05c2e',
      crimson2: '#c92a14',
      crimson3: '#85150a',
      vermilion1: '#f27c29',
      vermilion2: '#d94318',
      vermilion3: '#96230d',
      terracotta1: '#eb9634',
      terracotta2: '#c95d1c',
      terracotta3: '#8c330c',
      amber1: '#f0b335',
      amber2: '#cf7617',
      amber3: '#91460a',
      gold1: '#ebbf38',
      gold2: '#c98816',
      gold3: '#8f540a',
      stem: '#6e2c12',
      vein: '#5e1a0a',
      veinWarm: '#6b2808',
      veinOp: 0.5,
      veinSubOp: 0.32,
      leafStroke: '#6b1e0c',
      leafStrokeOp: 0.28,
      highlight: '#fff7e0',
      highlightOp: 0.18,
      edgeHighlightOp: 0.26,
      ribbonA: '#d66727',
      ribbonB: '#e6a035',
      mote: '#c76e10',
      moteCore: '#fff2bd',
      bokehA: '#de7833',
      bokehB: '#e8a83c',
      auraOp: 0.34,
      haloOp: 0.4,
      ribbonOp: 0.32,
    };
  }
  return {
    skyTop: '#4a2515',
    skyMid: '#261710',
    auraCore: '#eb8c3d',
    auraMid: '#c44d24',
    auraSoft: '#5e2412',
    haloCore: '#eb944d',
    haloMid: '#d45a28',
    crimson1: '#ff8454',
    crimson2: '#e63e24',
    crimson3: '#9e1a12',
    vermilion1: '#ffab52',
    vermilion2: '#f25f2c',
    vermilion3: '#b82d16',
    terracotta1: '#ffc46b',
    terracotta2: '#eb7f34',
    terracotta3: '#ab4016',
    amber1: '#ffe07d',
    amber2: '#f59d36',
    amber3: '#ba5c16',
    gold1: '#fff0a3',
    gold2: '#f7c04a',
    gold3: '#c77d1c',
    stem: '#c97a44',
    vein: '#ffefd6',
    veinWarm: '#8c3d0c',
    veinOp: 0.44,
    veinSubOp: 0.28,
    leafStroke: '#ffd499',
    leafStrokeOp: 0.2,
    highlight: '#fff3d6',
    highlightOp: 0.14,
    edgeHighlightOp: 0.28,
    ribbonA: '#f09446',
    ribbonB: '#d9532b',
    mote: '#ffd67a',
    moteCore: '#fff8db',
    bokehA: '#eb8c3d',
    bokehB: '#d9572b',
    auraOp: 0.46,
    haloOp: 0.5,
    ribbonOp: 0.34,
  };
}

/**
 * Compute botanical outline, petiole, primary/secondary veins, and sunlit sheen
 * for Template 1: 7-lobe Japanese Maple Leaf (Acer palmatum).
 * Centered near (0, 0), total height ~29.6u, width ~27.8u.
 */
function buildPalmatumGeometry() {
  const hx = 0;
  const hy = 4.4;
  const lobes = [
    { ang: -124, len: 8.8, hw: 1.32, teeth: 1 },
    { ang: -83, len: 13.8, hw: 2.0, teeth: 2 },
    { ang: -42, len: 17.4, hw: 2.42, teeth: 3 },
    { ang: 1, len: 19.6, hw: 2.62, teeth: 3 },
    { ang: 44, len: 17.1, hw: 2.38, teeth: 3 },
    { ang: 85, len: 13.5, hw: 1.96, teeth: 2 },
    { ang: 126, len: 8.6, hw: 1.28, teeth: 1 },
  ];
  const sinusRadii = [3.5, 4.2, 4.6, 4.6, 4.2, 3.5];

  const lobePt = (angDeg, u, v) => {
    const rad = (angDeg * Math.PI) / 180;
    const fx = Math.sin(rad);
    const fy = -Math.cos(rad);
    const rx = Math.cos(rad);
    const ry = Math.sin(rad);
    return `${fmt(hx + u * fx + v * rx, 1)},${fmt(hy + u * fy + v * ry, 1)}`;
  };

  const parts = [`M${fmt(hx - 0.5, 1)},${fmt(hy + 1.1, 1)}`];
  const primaryVeins = [];
  const subVeins = [];

  for (let i = 0; i < lobes.length; i += 1) {
    const { ang, len: L, hw: w, teeth } = lobes[i];
    if (teeth === 1) {
      parts.push(
        `Q${lobePt(ang, 0.28 * L, -0.78 * w)} ${lobePt(ang, 0.48 * L, -0.94 * w)}` +
        ` L${lobePt(ang, 0.59 * L, -1.08 * w)} L${lobePt(ang, 0.63 * L, -0.68 * w)}` +
        ` Q${lobePt(ang, 0.82 * L, -0.44 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.82 * L, 0.44 * w)} ${lobePt(ang, 0.63 * L, 0.68 * w)}` +
        ` L${lobePt(ang, 0.59 * L, 1.08 * w)} L${lobePt(ang, 0.48 * L, 0.94 * w)}`
      );
    } else if (teeth === 2) {
      parts.push(
        `Q${lobePt(ang, 0.28 * L, -0.68 * w)} ${lobePt(ang, 0.4 * L, -0.86 * w)}` +
        ` L${lobePt(ang, 0.5 * L, -1.08 * w)} L${lobePt(ang, 0.53 * L, -0.74 * w)}` +
        ` L${lobePt(ang, 0.7 * L, -0.82 * w)} L${lobePt(ang, 0.73 * L, -0.52 * w)}` +
        ` Q${lobePt(ang, 0.87 * L, -0.28 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.87 * L, 0.28 * w)} ${lobePt(ang, 0.73 * L, 0.52 * w)}` +
        ` L${lobePt(ang, 0.7 * L, 0.82 * w)} L${lobePt(ang, 0.53 * L, 0.74 * w)}` +
        ` L${lobePt(ang, 0.5 * L, 1.08 * w)} L${lobePt(ang, 0.4 * L, 0.86 * w)}`
      );
    } else {
      parts.push(
        `Q${lobePt(ang, 0.26 * L, -0.64 * w)} ${lobePt(ang, 0.36 * L, -0.82 * w)}` +
        ` L${lobePt(ang, 0.46 * L, -1.06 * w)} L${lobePt(ang, 0.49 * L, -0.76 * w)}` +
        ` L${lobePt(ang, 0.64 * L, -0.94 * w)} L${lobePt(ang, 0.67 * L, -0.64 * w)}` +
        ` L${lobePt(ang, 0.8 * L, -0.62 * w)} L${lobePt(ang, 0.83 * L, -0.36 * w)}` +
        ` Q${lobePt(ang, 0.92 * L, -0.18 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.92 * L, 0.18 * w)} ${lobePt(ang, 0.83 * L, 0.36 * w)}` +
        ` L${lobePt(ang, 0.8 * L, 0.62 * w)} L${lobePt(ang, 0.67 * L, 0.64 * w)}` +
        ` L${lobePt(ang, 0.64 * L, 0.94 * w)} L${lobePt(ang, 0.49 * L, 0.76 * w)}` +
        ` L${lobePt(ang, 0.46 * L, 1.06 * w)} L${lobePt(ang, 0.36 * L, 0.82 * w)}`
      );
    }

    if (i < lobes.length - 1) {
      const midAng = (lobes[i].ang + lobes[i + 1].ang) / 2;
      const rSinus = sinusRadii[i];
      parts.push(`Q${lobePt(ang, 0.28 * L, 0.64 * w)} ${lobePt(midAng, rSinus, 0)}`);
    } else {
      parts.push(`Q${lobePt(ang, 0.28 * L, 0.78 * w)} ${fmt(hx + 0.5, 1)},${fmt(hy + 1.1, 1)} Z`);
    }

    // Radiating primary vein with gentle organic bow
    const bow = i < 3 ? -0.22 : i > 3 ? 0.22 : 0.16;
    primaryVeins.push(
      `M${fmt(hx, 1)},${fmt(hy + 0.3, 1)} Q${lobePt(ang, 0.46 * L, bow)} ${lobePt(ang, 0.88 * L, 0)}`
    );

    // Delicate branching secondary veinlets on main lobes
    if (teeth >= 2) {
      subVeins.push(
        `M${lobePt(ang, 0.34 * L, 0)} L${lobePt(ang, 0.48 * L, -0.86 * w)}` +
        ` M${lobePt(ang, 0.34 * L, 0)} L${lobePt(ang, 0.48 * L, 0.86 * w)}`
      );
    }
    if (teeth === 3) {
      subVeins.push(
        `M${lobePt(ang, 0.52 * L, 0)} L${lobePt(ang, 0.64 * L, -0.78 * w)}` +
        ` M${lobePt(ang, 0.52 * L, 0)} L${lobePt(ang, 0.64 * L, 0.78 * w)}`
      );
    }
  }

  // Slender gently curved petiole tapering to a tiny abscission foot
  const petiole =
    'M-0.44,4.7 Q-0.08,9.6 1.35,14.2 Q1.75,14.68 2.08,14.18 Q0.72,9.45 0.44,4.7 Z';

  // Subtle sunlit sheen confined cleanly inside the left half of the central lobe
  const cL = lobes[3];
  const sheen =
    `M${fmt(hx, 1)},${fmt(hy + 0.2, 1)}` +
    ` Q${lobePt(cL.ang, 0.34 * cL.len, -0.7 * cL.hw)} ${lobePt(cL.ang, 0.46 * cL.len, -0.92 * cL.hw)}` +
    ` L${lobePt(cL.ang, 0.64 * cL.len, -0.82 * cL.hw)}` +
    ` Q${lobePt(cL.ang, 0.85 * cL.len, -0.32 * cL.hw)} ${lobePt(cL.ang, 0.96 * cL.len, 0)}` +
    ` Q${lobePt(cL.ang, 0.46 * cL.len, 0.16)} ${fmt(hx, 1)},${fmt(hy + 0.2, 1)} Z`;

  return {
    blade: parts.join(' '),
    petiole,
    primaryVeins: primaryVeins.join(' '),
    subVeins: subVeins.join(' '),
    sheen,
  };
}

/**
 * Compute botanical outline, petiole, primary/secondary veins, and edge highlight
 * for Template 2: 5-lobe Serrated Red Maple Leaf.
 * Centered near (0, 0), total height ~28.8u, width ~27.0u.
 */
function buildMaple5Geometry() {
  const hx = 0;
  const hy = 4.6;
  const lobes = [
    { ang: -108, len: 10.6, hw: 2.35, kind: 'basal-l' },
    { ang: -52, len: 16.6, hw: 3.1, kind: 'upper-l' },
    { ang: -1, len: 19.2, hw: 3.55, kind: 'center' },
    { ang: 50, len: 16.4, hw: 3.05, kind: 'upper-r' },
    { ang: 106, len: 10.4, hw: 2.3, kind: 'basal-r' },
  ];
  const sinusRadii = [5.6, 6.5, 6.5, 5.6];

  const lobePt = (angDeg, u, v) => {
    const rad = (angDeg * Math.PI) / 180;
    const fx = Math.sin(rad);
    const fy = -Math.cos(rad);
    const rx = Math.cos(rad);
    const ry = Math.sin(rad);
    return `${fmt(hx + u * fx + v * rx, 1)},${fmt(hy + u * fy + v * ry, 1)}`;
  };

  const parts = [`M${fmt(hx - 0.55, 1)},${fmt(hy + 1.1, 1)}`];
  const primaryVeins = [];
  const subVeins = [];

  for (let i = 0; i < lobes.length; i += 1) {
    const { ang, len: L, hw: w, kind } = lobes[i];
    if (kind === 'center') {
      parts.push(
        `Q${lobePt(ang, 0.38 * L, -0.64 * w)} ${lobePt(ang, 0.46 * L, -0.74 * w)}` +
        ` L${lobePt(ang, 0.62 * L, -1.12 * w)} L${lobePt(ang, 0.65 * L, -0.72 * w)}` +
        ` L${lobePt(ang, 0.79 * L, -0.78 * w)} L${lobePt(ang, 0.82 * L, -0.44 * w)}` +
        ` Q${lobePt(ang, 0.91 * L, -0.22 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.91 * L, 0.22 * w)} ${lobePt(ang, 0.82 * L, 0.44 * w)}` +
        ` L${lobePt(ang, 0.79 * L, 0.78 * w)} L${lobePt(ang, 0.65 * L, 0.72 * w)}` +
        ` L${lobePt(ang, 0.62 * L, 1.12 * w)} L${lobePt(ang, 0.46 * L, 0.74 * w)}`
      );
      subVeins.push(
        `M${lobePt(ang, 0.4 * L, 0)} L${lobePt(ang, 0.58 * L, -0.92 * w)}` +
        ` M${lobePt(ang, 0.4 * L, 0)} L${lobePt(ang, 0.58 * L, 0.92 * w)}` +
        ` M${lobePt(ang, 0.62 * L, 0)} L${lobePt(ang, 0.76 * L, -0.64 * w)}` +
        ` M${lobePt(ang, 0.62 * L, 0)} L${lobePt(ang, 0.76 * L, 0.64 * w)}`
      );
    } else if (kind === 'upper-l' || kind === 'upper-r') {
      const outerNeg = kind === 'upper-l';
      const lm = outerNeg ? 1.08 : 0.94;
      const rm = outerNeg ? 0.94 : 1.08;
      parts.push(
        `Q${lobePt(ang, 0.38 * L, -0.66 * w * lm)} ${lobePt(ang, 0.45 * L, -0.78 * w * lm)}` +
        ` L${lobePt(ang, 0.6 * L, -1.08 * w * lm)} L${lobePt(ang, 0.64 * L, -0.68 * w * lm)}` +
        ` L${lobePt(ang, 0.78 * L, -0.72 * w * lm)} L${lobePt(ang, 0.81 * L, -0.4 * w * lm)}` +
        ` Q${lobePt(ang, 0.91 * L, -0.2 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.91 * L, 0.2 * w)} ${lobePt(ang, 0.81 * L, 0.4 * w * rm)}` +
        ` L${lobePt(ang, 0.78 * L, 0.72 * w * rm)} L${lobePt(ang, 0.64 * L, 0.68 * w * rm)}` +
        ` L${lobePt(ang, 0.6 * L, 1.08 * w * rm)} L${lobePt(ang, 0.45 * L, 0.78 * w * rm)}`
      );
      subVeins.push(
        `M${lobePt(ang, 0.38 * L, 0)} L${lobePt(ang, 0.56 * L, -0.88 * w * lm)}` +
        ` M${lobePt(ang, 0.38 * L, 0)} L${lobePt(ang, 0.56 * L, 0.88 * w * rm)}` +
        ` M${lobePt(ang, 0.6 * L, 0)} L${lobePt(ang, 0.75 * L, -0.58 * w * lm)}` +
        ` M${lobePt(ang, 0.6 * L, 0)} L${lobePt(ang, 0.75 * L, 0.58 * w * rm)}`
      );
    } else if (kind === 'basal-l') {
      parts.push(
        `Q${lobePt(ang, 0.32 * L, -0.82 * w)} ${lobePt(ang, 0.48 * L, -0.9 * w)}` +
        ` L${lobePt(ang, 0.6 * L, -1.06 * w)} L${lobePt(ang, 0.66 * L, -0.64 * w)}` +
        ` Q${lobePt(ang, 0.84 * L, -0.36 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.82 * L, 0.44 * w)} ${lobePt(ang, 0.68 * L, 0.74 * w)}` +
        ` L${lobePt(ang, 0.58 * L, 0.86 * w)} L${lobePt(ang, 0.48 * L, 0.66 * w)}`
      );
      subVeins.push(`M${lobePt(ang, 0.36 * L, 0)} L${lobePt(ang, 0.56 * L, -0.82 * w)}`);
    } else {
      parts.push(
        `Q${lobePt(ang, 0.42 * L, -0.62 * w)} ${lobePt(ang, 0.58 * L, -0.86 * w)}` +
        ` L${lobePt(ang, 0.68 * L, -0.74 * w)}` +
        ` Q${lobePt(ang, 0.82 * L, -0.44 * w)} ${lobePt(ang, L, 0)}` +
        ` Q${lobePt(ang, 0.84 * L, 0.36 * w)} ${lobePt(ang, 0.66 * L, 0.64 * w)}` +
        ` L${lobePt(ang, 0.6 * L, 1.06 * w)} L${lobePt(ang, 0.48 * L, 0.9 * w)}`
      );
      subVeins.push(`M${lobePt(ang, 0.36 * L, 0)} L${lobePt(ang, 0.56 * L, 0.82 * w)}`);
    }

    if (i < lobes.length - 1) {
      const midAng = (lobes[i].ang + lobes[i + 1].ang) / 2;
      const rSinus = sinusRadii[i];
      parts.push(`Q${lobePt(ang, 0.34 * L, 0.62 * w)} ${lobePt(midAng, rSinus, 0)}`);
    } else {
      parts.push(`Q${lobePt(ang, 0.32 * L, 0.82 * w)} ${fmt(hx + 0.55, 1)},${fmt(hy + 1.1, 1)} Z`);
    }

    const bow = i < 2 ? -0.25 : i > 2 ? 0.25 : -0.14;
    primaryVeins.push(
      `M${fmt(hx, 1)},${fmt(hy + 0.3, 1)} Q${lobePt(ang, 0.48 * L, bow)} ${lobePt(ang, 0.89 * L, 0)}`
    );
  }

  const petiole =
    'M-0.44,4.8 Q-0.68,9.8 -1.85,14.2 Q-1.5,14.68 -1.16,14.18 Q0.08,9.75 0.44,4.8 Z';

  // Subtle sunlit bevel highlight hugging the inner sunlit edge of the central & upper-left lobes
  const uL = lobes[1];
  const cM = lobes[2];
  const edgeHighlight =
    `M${lobePt(uL.ang, 0.46 * uL.len, -0.68 * uL.hw)} L${lobePt(uL.ang, 0.6 * uL.len, -0.94 * uL.hw)}` +
    ` L${lobePt(uL.ang, 0.78 * uL.len, -0.6 * uL.hw)} Q${lobePt(uL.ang, 0.9 * uL.len, -0.18 * uL.hw)} ${lobePt(uL.ang, 0.96 * uL.len, 0)}` +
    ` M${lobePt(cM.ang, 0.48 * cM.len, -0.64 * cM.hw)} L${lobePt(cM.ang, 0.62 * cM.len, -0.96 * cM.hw)}` +
    ` L${lobePt(cM.ang, 0.79 * cM.len, -0.64 * cM.hw)} Q${lobePt(cM.ang, 0.9 * cM.len, -0.18 * cM.hw)} ${lobePt(cM.ang, 0.96 * cM.len, 0)}`;

  return {
    blade: parts.join(' '),
    petiole,
    primaryVeins: primaryVeins.join(' '),
    subVeins: subVeins.join(' '),
    edgeHighlight,
  };
}

/**
 * Compute botanical outline, petiole, midrib, herringbone lateral veins, and split-plane
 * highlight for Template 3: Elongated Serrated Autumn Leaf (Zelkova / birch style).
 * Slender gently curved asymmetric lanceolate blade with cuneate acute base & 6 pairs of
 * sharp forward-pointing serration teeth — physically impossible to resemble a heart.
 * Total span ~30.6u x 12.6u.
 */
function buildSerratedLeafGeometry() {
  const p0 = { x: -2.2, y: 9.6 };
  const p1 = { x: -0.3, y: -1.8 };
  const p2 = { x: 3.4, y: -15.4 };

  const spine = (t) => {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    };
  };

  const normalRight = (t) => {
    const tx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
    const ty = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
    const mag = Math.hypot(tx, ty) || 1;
    return { x: -ty / mag, y: tx / mag };
  };

  // Lanceolate-ovate half-width profile with acute cuneate base (W(0)=0) and acuminate tip (W(1)=0)
  const halfW = (t) => 5.35 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.78))), 0.92);

  const offsetPt = (t, side, widthScale) => {
    const s = spine(t);
    const n = normalRight(t);
    const d = side * halfW(t) * widthScale;
    return `${fmt(s.x + n.x * d, 1)},${fmt(s.y + n.y * d, 1)}`;
  };

  const leftStops = [0.14, 0.25, 0.37, 0.49, 0.61, 0.73, 0.85];
  const rightStops = [0.16, 0.27, 0.39, 0.51, 0.63, 0.75, 0.87];
  const leftMult = 1.04;
  const rightMult = 0.94;

  const bladeParts = [
    `M${fmt(p0.x, 1)},${fmt(p0.y, 1)}`,
    `Q${offsetPt(0.07, -1, 0.88 * leftMult)} ${offsetPt(leftStops[0], -1, 0.84 * leftMult)}`,
  ];
  const lateralVeins = [];

  // Ascending left serrated margin (6 forward-pointing Zelkova/birch teeth)
  for (let k = 0; k < leftStops.length - 1; k += 1) {
    const t0 = leftStops[k];
    const t1 = leftStops[k + 1];
    const tMid = t0 + 0.52 * (t1 - t0);
    const tTip = t0 + 0.84 * (t1 - t0);
    const tipBoost = k === leftStops.length - 2 ? 1.11 : 1.18;
    bladeParts.push(
      `Q${offsetPt(tMid, -1, 1.08 * leftMult)} ${offsetPt(tTip, -1, tipBoost * leftMult)}` +
      ` L${offsetPt(t1, -1, 0.84 * leftMult)}`
    );
    const tBase = Math.max(0.06, t0 - 0.04);
    const sBase = spine(tBase);
    const tCtrl = tBase + 0.52 * (tTip - tBase);
    lateralVeins.push(
      `M${fmt(sBase.x, 1)},${fmt(sBase.y, 1)} Q${offsetPt(tCtrl, -1, 0.44 * leftMult)} ${offsetPt(tTip, -1, 0.92 * leftMult)}`
    );
  }

  // Slender curved acuminate apex
  bladeParts.push(
    `Q${offsetPt(0.93, -1, 0.72 * leftMult)} ${fmt(p2.x, 1)},${fmt(p2.y, 1)}`,
    `Q${offsetPt(0.94, 1, 0.72 * rightMult)} ${offsetPt(rightStops[rightStops.length - 1], 1, 0.84 * rightMult)}`
  );

  // Descending right serrated margin (6 slightly staggered forward-pointing teeth)
  for (let k = rightStops.length - 2; k >= 0; k -= 1) {
    const t0 = rightStops[k];
    const t1 = rightStops[k + 1];
    const tMid = t0 + 0.52 * (t1 - t0);
    const tTip = t0 + 0.84 * (t1 - t0);
    const tipBoost = k === rightStops.length - 2 ? 1.11 : 1.18;
    bladeParts.push(
      `L${offsetPt(tTip, 1, tipBoost * rightMult)}` +
      ` Q${offsetPt(tMid, 1, 1.08 * rightMult)} ${offsetPt(t0, 1, 0.84 * rightMult)}`
    );
    const tBase = Math.max(0.07, t0 - 0.04);
    const sBase = spine(tBase);
    const tCtrl = tBase + 0.52 * (tTip - tBase);
    lateralVeins.push(
      `M${fmt(sBase.x, 1)},${fmt(sBase.y, 1)} Q${offsetPt(tCtrl, 1, 0.44 * rightMult)} ${offsetPt(tTip, 1, 0.92 * rightMult)}`
    );
  }

  bladeParts.push(`Q${offsetPt(0.08, 1, 0.88 * rightMult)} ${fmt(p0.x, 1)},${fmt(p0.y, 1)} Z`);

  const petiole =
    'M-2.55,9.3 Q-3.05,12.2 -4.25,14.95 Q-3.95,15.42 -3.55,15.05 Q-2.32,12.3 -1.82,9.45 Z';

  const tipVeinEnd = spine(0.92);
  const midrib = `M${fmt(p0.x, 1)},${fmt(p0.y, 1)} Q${fmt(p1.x, 1)},${fmt(p1.y, 1)} ${fmt(tipVeinEnd.x, 1)},${fmt(tipVeinEnd.y, 1)}`;

  // Subtle sunlit half-blade highlight along the folded left plane
  const sheen =
    `M${fmt(p0.x, 1)},${fmt(p0.y, 1)}` +
    ` Q${fmt(p1.x, 1)},${fmt(p1.y, 1)} ${fmt(p2.x, 1)},${fmt(p2.y, 1)}` +
    ` Q${offsetPt(0.7, -1, 0.96 * leftMult)} ${offsetPt(0.42, -1, 0.92 * leftMult)}` +
    ` Q${offsetPt(0.18, -1, 0.86 * leftMult)} ${fmt(p0.x, 1)},${fmt(p0.y, 1)} Z`;

  return {
    blade: bladeParts.join(' '),
    petiole,
    midrib,
    lateralVeins: lateralVeins.join(' '),
    sheen,
  };
}

function buildAutumnDefs(p) {
  const palmatum = buildPalmatumGeometry();
  const maple5 = buildMaple5Geometry();
  const serrated = buildSerratedLeafGeometry();

  const makePalmatum = (id, gradId) =>
    `<g id="${id}">` +
    `<path d="${palmatum.petiole}" fill="${p.stem}"/>` +
    `<path d="${palmatum.blade}" fill="url(#${gradId})" stroke="${p.leafStroke}" stroke-opacity="${p.leafStrokeOp}" stroke-width="0.46" stroke-linejoin="round"/>` +
    `<path d="${palmatum.sheen}" fill="${p.highlight}" fill-opacity="${p.highlightOp}"/>` +
    `<path d="${palmatum.primaryVeins}" fill="none" stroke="${p.vein}" stroke-opacity="${p.veinOp}" stroke-width="0.58" stroke-linecap="round"/>` +
    `<path d="${palmatum.subVeins}" fill="none" stroke="${p.vein}" stroke-opacity="${p.veinSubOp}" stroke-width="0.34" stroke-linecap="round"/>` +
    `</g>`;

  const makeMaple5 = (id, gradId) =>
    `<g id="${id}">` +
    `<path d="${maple5.petiole}" fill="${p.stem}"/>` +
    `<path d="${maple5.blade}" fill="url(#${gradId})" stroke="${p.leafStroke}" stroke-opacity="${p.leafStrokeOp}" stroke-width="0.48" stroke-linejoin="round"/>` +
    `<path d="${maple5.edgeHighlight}" fill="none" stroke="${p.highlight}" stroke-opacity="${p.edgeHighlightOp}" stroke-width="0.48" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${maple5.primaryVeins}" fill="none" stroke="${p.vein}" stroke-opacity="${p.veinOp}" stroke-width="0.6" stroke-linecap="round"/>` +
    `<path d="${maple5.subVeins}" fill="none" stroke="${p.vein}" stroke-opacity="${p.veinSubOp}" stroke-width="0.36" stroke-linecap="round"/>` +
    `</g>`;

  const makeSerrated = (id, gradId) =>
    `<g id="${id}">` +
    `<path d="${serrated.petiole}" fill="${p.stem}"/>` +
    `<path d="${serrated.blade}" fill="url(#${gradId})" stroke="${p.leafStroke}" stroke-opacity="${p.leafStrokeOp}" stroke-width="0.46" stroke-linejoin="round"/>` +
    `<path d="${serrated.sheen}" fill="${p.highlight}" fill-opacity="${p.highlightOp}"/>` +
    `<path d="${serrated.midrib}" fill="none" stroke="${p.veinWarm}" stroke-opacity="0.5" stroke-width="0.66" stroke-linecap="round"/>` +
    `<path d="${serrated.lateralVeins}" fill="none" stroke="${p.veinWarm}" stroke-opacity="0.36" stroke-width="0.38" stroke-linecap="round"/>` +
    `</g>`;

  return (
    linearGrad('au-g-crimson', '15%', '90%', '85%', '5%', [
      [0, p.crimson1],
      [52, p.crimson2],
      [100, p.crimson3],
    ]) +
    linearGrad('au-g-vermilion', '15%', '90%', '85%', '5%', [
      [0, p.vermilion1],
      [50, p.vermilion2],
      [100, p.vermilion3],
    ]) +
    linearGrad('au-g-terracotta', '15%', '90%', '85%', '5%', [
      [0, p.terracotta1],
      [52, p.terracotta2],
      [100, p.terracotta3],
    ]) +
    linearGrad('au-g-amber', '15%', '92%', '85%', '5%', [
      [0, p.amber1],
      [54, p.amber2],
      [100, p.amber3],
    ]) +
    linearGrad('au-g-gold', '15%', '92%', '85%', '5%', [
      [0, p.gold1],
      [52, p.gold2],
      [100, p.gold3],
    ]) +
    makePalmatum('au-palmatum-crimson', 'au-g-crimson') +
    makePalmatum('au-palmatum-vermilion', 'au-g-vermilion') +
    makeMaple5('au-maple5-terracotta', 'au-g-terracotta') +
    makeMaple5('au-maple5-crimson', 'au-g-crimson') +
    makeSerrated('au-serrated-gold', 'au-g-gold') +
    makeSerrated('au-serrated-amber', 'au-g-amber') +
    `<g id="au-mote">` +
    `<circle r="3.8" fill="${p.mote}" fill-opacity="0.34"/>` +
    `<circle r="1.45" fill="${p.moteCore}"/>` +
    `</g>`
  );
}

const AUTUMN_MOTION_CSS = `
  .au-float-a{animation:auFloatA 11.3s ease-in-out infinite;}
  .au-float-b{animation:auFloatB 13.7s ease-in-out infinite;}
  .au-pend-a{animation:auPendA 14.9s ease-in-out infinite;}
  .au-pend-b{animation:auPendB 16.7s ease-in-out infinite;}
  .au-pend-c{animation:auPendC 12.7s ease-in-out infinite;}
  .au-gutter{animation:auGutter 19.3s ease-in-out infinite;}
  .au-sunset{animation:auSunset 15.7s ease-in-out infinite;}
  .au-hor-drift{animation:auHorDrift 16.7s ease-in-out infinite;}
  .au-mote-a{animation:auMoteA 9.7s ease-in-out infinite;}
  @keyframes auFloatA{
    0%,100%{transform:translate3d(-9px,7px,0) rotate(-14deg) scaleX(0.94);opacity:0.78;}
    50%{transform:translate3d(10px,-8px,0) rotate(14deg) scaleX(0.8);opacity:0.96;}
  }
  @keyframes auFloatB{
    0%,100%{transform:translate3d(9px,-6px,0) rotate(15deg) scaleX(0.92);opacity:0.76;}
    50%{transform:translate3d(-10px,8px,0) rotate(-13deg) scaleX(0.82);opacity:0.95;}
  }
  @keyframes auPendA{
    0%{transform:translate3d(-36px,-76px,0) rotate(-26deg) scaleX(0.92);opacity:0;}
    14%{opacity:0.94;}
    36%{transform:translate3d(42px,-20px,0) rotate(28deg) scaleX(0.68);opacity:0.96;}
    66%{transform:translate3d(-34px,34px,0) rotate(-22deg) scaleX(0.95);opacity:0.88;}
    88%{opacity:0.62;}
    100%{transform:translate3d(36px,86px,0) rotate(32deg) scaleX(0.72);opacity:0;}
  }
  @keyframes auPendB{
    0%{transform:translate3d(34px,-72px,0) rotate(24deg) scaleX(0.9);opacity:0;}
    16%{opacity:0.9;}
    42%{transform:translate3d(-38px,-12px,0) rotate(-30deg) scaleX(0.64);opacity:0.95;}
    72%{transform:translate3d(32px,42px,0) rotate(26deg) scaleX(0.92);opacity:0.82;}
    100%{transform:translate3d(-24px,82px,0) rotate(-24deg) scaleX(0.74);opacity:0;}
  }
  @keyframes auPendC{
    0%{transform:translate3d(-28px,-46px,0) rotate(-18deg) scaleX(0.94);opacity:0;}
    18%{opacity:0.92;}
    50%{transform:translate3d(26px,4px,0) rotate(24deg) scaleX(0.66);opacity:0.95;}
    84%{transform:translate3d(-18px,42px,0) rotate(-20deg) scaleX(0.92);opacity:0.74;}
    100%{transform:translate3d(22px,64px,0) rotate(22deg) scaleX(0.75);opacity:0;}
  }
  @keyframes auGutter{
    0%{transform:translate3d(-7px,-72px,0) rotate(-24deg) scaleX(0.9);opacity:0;}
    18%{opacity:0.76;}
    50%{transform:translate3d(9px,0,0) rotate(28deg) scaleX(0.66);opacity:0.82;}
    82%{transform:translate3d(-6px,66px,0) rotate(-22deg) scaleX(0.92);opacity:0.65;}
    100%{transform:translate3d(6px,94px,0) rotate(24deg) scaleX(0.72);opacity:0;}
  }
  @keyframes auSunset{
    0%,100%{transform:scale(0.97);opacity:0.78;}
    50%{transform:scale(1.04);opacity:1;}
  }
  @keyframes auHorDrift{
    0%,100%{transform:translate3d(-16px,2px,0);opacity:0.74;}
    50%{transform:translate3d(16px,-4px,0);opacity:1;}
  }
  @keyframes auMoteA{
    0%,100%{transform:translate3d(-10px,10px,0) scale(0.72);opacity:0.28;}
    50%{transform:translate3d(12px,-12px,0) scale(1.22);opacity:0.92;}
  }
`;

/**
 * Generate Autumn Home wallpaper (`1600x1000`, `xMidYMid slice`).
 * @param {'dark' | 'light'} mode
 */
export function generateAutumnHomeSvg(mode) {
  const m = normalizeMode(mode);
  const p = getAutumnPalette(m);
  const rng = createPrng(`autumn-home-${m}`);

  const defs =
    buildAutumnDefs(p) +
    linearGrad('au-h-sky', '0%', '0%', '0%', '100%', [
      [0, p.skyTop, m === 'dark' ? 0.58 : 0.44],
      [44, p.skyMid, m === 'dark' ? 0.26 : 0.2],
      [85, p.skyMid, 0],
    ]) +
    radialGrad('au-h-cradle', [
      [0, p.haloCore, p.haloOp],
      [46, p.haloMid, p.haloOp * 0.54],
      [78, p.auraSoft, p.haloOp * 0.14],
      [100, p.auraSoft, 0],
    ]) +
    radialGrad('au-h-corner', [
      [0, p.auraCore, m === 'dark' ? 0.34 : 0.28],
      [62, p.auraMid, m === 'dark' ? 0.1 : 0.08],
      [100, p.auraSoft, 0],
    ]) +
    linearGrad('au-h-rib', '0%', '0%', '100%', '0%', [
      [0, p.ribbonA, 0],
      [26, p.ribbonA, p.ribbonOp],
      [64, p.ribbonB, p.ribbonOp * 0.9],
      [100, p.ribbonB, 0],
    ]);

  const leafIds = [
    'au-palmatum-crimson',
    'au-palmatum-vermilion',
    'au-maple5-terracotta',
    'au-maple5-crimson',
    'au-serrated-gold',
    'au-serrated-amber',
  ];
  const pendClasses = ['au-pend-a', 'au-pend-b', 'au-pend-c'];
  const leaves = [];

  // Freely swaying detailed autumn leaves framing top-left & top-right (zero branches, x: 520..1080 clear)
  const upperLeaves = [
    { x: 112, y: 84, id: 'au-palmatum-crimson', s: 0.82, r: 22, cls: 'au-float-a', dur: 11.3, p: 0.14 },
    { x: 238, y: 120, id: 'au-serrated-gold', s: 0.8, r: 34, cls: 'au-float-b', dur: 13.7, p: 0.42 },
    { x: 164, y: 192, id: 'au-maple5-terracotta', s: 0.72, r: -18, cls: 'au-float-a', dur: 12.7, p: 0.68 },
    { x: 356, y: 92, id: 'au-palmatum-vermilion', s: 0.74, r: 30, cls: 'au-float-b', dur: 14.9, p: 0.28 },
    { x: 432, y: 174, id: 'au-serrated-amber', s: 0.68, r: 52, cls: 'au-float-a', dur: 11.3, p: 0.84 },
    { x: 1488, y: 86, id: 'au-maple5-crimson', s: 0.8, r: -24, cls: 'au-float-b', dur: 12.7, p: 0.34 },
    { x: 1362, y: 124, id: 'au-serrated-gold', s: 0.78, r: -38, cls: 'au-float-a', dur: 11.3, p: 0.62 },
    { x: 1436, y: 194, id: 'au-palmatum-crimson', s: 0.72, r: 20, cls: 'au-float-b', dur: 13.7, p: 0.18 },
    { x: 1244, y: 94, id: 'au-serrated-amber', s: 0.72, r: -32, cls: 'au-float-a', dur: 14.9, p: 0.52 },
    { x: 1168, y: 176, id: 'au-maple5-terracotta', s: 0.68, r: -44, cls: 'au-float-b', dur: 12.7, p: 0.86 },
  ];
  for (const lf of upperLeaves) {
    leaves.push(
      placedAnim({
        x: lf.x,
        y: lf.y,
        cls: lf.cls,
        dur: lf.dur,
        phase: lf.p,
        opacity: 0.9,
        scale: lf.s,
        rotate: lf.r,
        inner: `<use href="#${lf.id}"/>`,
      })
    );
  }

  // 24 delicate pendulum-swaying leaves across Composer Cradle Zone (y: 235..655, max ~27u in 1600x1000)
  for (let i = 0; i < 24; i += 1) {
    leaves.push(
      placedAnim({
        x: rng.range(160, 1440),
        y: rng.range(240, 648),
        cls: rng.pick(pendClasses),
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.74, 0.96),
        scale: rng.range(0.54, 0.86),
        rotate: rng.range(-38, 38),
        inner: `<use href="#${rng.pick(leafIds)}"/>`,
      })
    );
  }
  // 12 upper flank drifting leaves
  for (let i = 0; i < 12; i += 1) {
    const x = i % 2 === 0 ? rng.range(85, 500) : rng.range(1100, 1515);
    leaves.push(
      placedAnim({
        x,
        y: rng.range(72, 248),
        cls: rng.pick(pendClasses),
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.7, 0.92),
        scale: rng.range(0.48, 0.76),
        rotate: rng.range(-32, 32),
        inner: `<use href="#${rng.pick(leafIds)}"/>`,
      })
    );
  }
  // 12 golden-hour sunset dust motes
  for (let i = 0; i < 12; i += 1) {
    leaves.push(
      placedAnim({
        x: rng.range(220, 1380),
        y: rng.range(235, 625),
        cls: 'au-mote-a',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.55, 0.88),
        scale: rng.range(0.72, 1.2),
        inner: '<use href="#au-mote"/>',
      })
    );
  }

  const content =
    `<rect width="1600" height="1000" fill="url(#au-h-sky)"/>` +
    `<ellipse cx="200" cy="145" rx="380" ry="255" fill="url(#au-h-corner)"/>` +
    `<ellipse cx="1400" cy="145" rx="380" ry="255" fill="url(#au-h-corner)"/>` +
    `<g transform="translate(800,468)"><g class="au-sunset" style="${animTiming(15.7, 0.3)}">` +
    `<ellipse cx="0" cy="0" rx="660" ry="260" fill="url(#au-h-cradle)"/>` +
    `</g></g>` +
    `<path d="M120,442 C440,362 760,518 1120,432 C1290,392 1420,425 1540,466" fill="none" stroke="url(#au-h-rib)" stroke-width="38" stroke-linecap="round"/>` +
    `<path d="M160,552 C480,486 810,610 1160,536 C1310,504 1425,530 1520,564" fill="none" stroke="url(#au-h-rib)" stroke-width="24" stroke-linecap="round"/>` +
    `<g>${leaves.join('')}</g>`;

  return wrapHomeSvg({ style: AUTUMN_MOTION_CSS, defs, content });
}

/**
 * Generate Autumn Chat-Column Composer wallpaper (`width="100%" height="100%"`, 5 responsive layers).
 * @param {'dark' | 'light'} mode
 */
export function generateAutumnComposerSvg(mode) {
  const m = normalizeMode(mode);
  const p = getAutumnPalette(m);
  const rng = createPrng(`autumn-composer-${m}`);

  const defs =
    buildAutumnDefs(p) +
    radialGrad('au-aura-wide', [
      [0, p.auraCore, p.auraOp * 0.96],
      [38, p.auraMid, p.auraOp * 0.54],
      [72, p.auraSoft, p.auraOp * 0.14],
      [94, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]) +
    radialGrad('au-aura-ell', [
      [0, p.haloCore, p.auraOp * 0.92],
      [50, p.auraMid, p.auraOp * 0.34],
      [92, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]) +
    linearGrad('au-hor-wave', '0', '0', '1000', '0', [
      [0, p.ribbonB, 0],
      [6, p.ribbonB, 0],
      [25, p.ribbonA, p.ribbonOp * 1.25],
      [50, p.gold1, p.ribbonOp * 1.35],
      [75, p.ribbonA, p.ribbonOp * 1.25],
      [94, p.ribbonB, 0],
      [100, p.ribbonB, 0],
    ], 'userSpaceOnUse') +
    linearGrad('au-rim-line', '0', '0', '1000', '0', [
      [0, p.auraCore, 0],
      [6, p.auraCore, 0],
      [24, p.ribbonA, m === 'dark' ? 0.58 : 0.48],
      [50, p.gold1, m === 'dark' ? 0.74 : 0.58],
      [76, p.ribbonA, m === 'dark' ? 0.58 : 0.48],
      [94, p.auraCore, 0],
      [100, p.auraCore, 0],
    ], 'userSpaceOnUse') +
    radialGrad('au-send-glow', [
      [0, p.gold1, m === 'dark' ? 0.44 : 0.34],
      [50, p.auraCore, m === 'dark' ? 0.2 : 0.14],
      [92, p.auraSoft, 0],
      [100, p.auraSoft, 0],
    ]);

  // 1. Warm golden-hour bottom composer aura cradle (edge-feathered radial ellipses)
  const auraLayer =
    `<ellipse cx="50%" cy="100%" rx="49%" ry="30%" fill="url(#au-aura-wide)"/>` +
    `<ellipse cx="50%" cy="98%" rx="44%" ry="18%" fill="url(#au-aura-ell)"/>`;

  // 2. Stretch-safe golden-hour sunset horizon rim (1000x240, pure translate3d + padded bounds)
  const horizonLayer =
    `<g class="au-hor-drift" style="${animTiming(16.7, 0.25)}">` +
    `<path d="M-80,182 C240,132 510,202 760,154 C885,130 955,148 1080,174 L1080,264 L-80,264 Z" fill="url(#au-hor-wave)" fill-opacity="0.46"/>` +
    `<path d="M-80,198 C250,160 520,218 780,174 C895,154 960,168 1080,186" fill="none" stroke="url(#au-rim-line)" stroke-width="2.4"/>` +
    `<path d="M-80,226 C270,212 530,234 790,214 C905,206 968,212 1080,222" fill="none" stroke="url(#au-rim-line)" stroke-width="1.5" stroke-opacity="0.72"/>` +
    `</g>`;

  // 3. Bottom-left delicate floating botanical leaves + sunset motes (360x360, max ~23u, zero branches)
  const leftCornerLayer =
    placedAnim({
      x: 68,
      y: 296,
      cls: 'au-float-a',
      dur: 11.3,
      phase: 0.16,
      opacity: 0.88,
      scale: 0.74,
      rotate: -18,
      inner: '<use href="#au-palmatum-crimson"/>',
    }) +
    placedAnim({
      x: 118,
      y: 266,
      cls: 'au-float-b',
      dur: 13.7,
      phase: 0.52,
      opacity: 0.86,
      scale: 0.72,
      rotate: 28,
      inner: '<use href="#au-serrated-gold"/>',
    }) +
    placedAnim({
      x: 108,
      y: 222,
      cls: 'au-pend-c',
      dur: 12.7,
      phase: 0.34,
      opacity: 0.9,
      scale: 0.66,
      rotate: -12,
      inner: '<use href="#au-maple5-terracotta"/>',
    }) +
    placedAnim({
      x: 72,
      y: 244,
      cls: 'au-pend-c',
      dur: 14.9,
      phase: 0.78,
      opacity: 0.84,
      scale: 0.6,
      rotate: 22,
      inner: '<use href="#au-serrated-amber"/>',
    }) +
    placedAnim({
      x: 62,
      y: 234,
      cls: 'au-mote-a',
      dur: 9.7,
      phase: 0.28,
      opacity: 0.84,
      scale: 0.95,
      inner: '<use href="#au-mote"/>',
    });

  // 4. Bottom-right delicate floating botanical leaves hugging Send glow (360x360, max ~22.5u, zero branches)
  const rightCornerLayer =
    `<ellipse cx="290" cy="286" rx="62" ry="56" fill="url(#au-send-glow)"/>` +
    placedAnim({
      x: 292,
      y: 296,
      cls: 'au-float-b',
      dur: 13.1,
      phase: 0.54,
      opacity: 0.88,
      scale: 0.72,
      rotate: 22,
      inner: '<use href="#au-maple5-terracotta"/>',
    }) +
    placedAnim({
      x: 242,
      y: 266,
      cls: 'au-float-a',
      dur: 11.3,
      phase: 0.2,
      opacity: 0.86,
      scale: 0.72,
      rotate: -30,
      inner: '<use href="#au-serrated-gold"/>',
    }) +
    placedAnim({
      x: 252,
      y: 222,
      cls: 'au-pend-c',
      dur: 14.9,
      phase: 0.62,
      opacity: 0.9,
      scale: 0.68,
      rotate: 14,
      inner: '<use href="#au-palmatum-vermilion"/>',
    }) +
    placedAnim({
      x: 284,
      y: 246,
      cls: 'au-pend-c',
      dur: 12.7,
      phase: 0.14,
      opacity: 0.84,
      scale: 0.6,
      rotate: -24,
      inner: '<use href="#au-serrated-amber"/>',
    }) +
    placedAnim({
      x: 294,
      y: 266,
      cls: 'au-mote-a',
      dur: 8.9,
      phase: 0.22,
      opacity: 0.92,
      scale: 1.1,
      inner: '<use href="#au-mote"/>',
    });

  // 5. Bottom-center pendulum-drifting botanical leaves & golden motes across composer top edge (640x280, max ~24.8u)
  const leafIds = [
    'au-palmatum-crimson',
    'au-palmatum-vermilion',
    'au-maple5-terracotta',
    'au-maple5-crimson',
    'au-serrated-gold',
    'au-serrated-amber',
  ];
  const pendClasses = ['au-pend-a', 'au-pend-b', 'au-pend-c'];
  const centerItems = [];
  for (let i = 0; i < 14; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(78, 562),
        y: rng.range(54, 222),
        cls: rng.pick(pendClasses),
        dur: rng.pick(PRIME_DURATIONS_MID),
        phase: rng.next(),
        opacity: rng.range(0.7, 0.95),
        scale: rng.range(0.5, 0.78),
        rotate: rng.range(-36, 36),
        inner: `<use href="#${rng.pick(leafIds)}"/>`,
      })
    );
  }
  for (let i = 0; i < 7; i += 1) {
    centerItems.push(
      placedAnim({
        x: rng.range(100, 540),
        y: rng.range(68, 214),
        cls: 'au-mote-a',
        dur: rng.pick(PRIME_DURATIONS_FAST),
        phase: rng.next(),
        opacity: rng.range(0.5, 0.85),
        scale: rng.range(0.68, 1.05),
        inner: '<use href="#au-mote"/>',
      })
    );
  }

  // Ultra-sparse outer-gutter autumn leaves (max ~17.8u)
  const leftGutterItems = [];
  const rightGutterItems = [];
  for (let i = 0; i < 4; i += 1) {
    leftGutterItems.push(
      placedAnim({
        x: rng.range(16, 36),
        y: 95 + i * 135 + rng.range(-20, 20),
        cls: 'au-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.52, 0.76),
        scale: rng.range(0.42, 0.58),
        rotate: rng.range(-24, 24),
        inner: `<use href="#${rng.pick(leafIds)}"/>`,
      })
    );
    rightGutterItems.push(
      placedAnim({
        x: rng.range(64, 84),
        y: 115 + i * 135 + rng.range(-20, 20),
        cls: 'au-gutter',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.52, 0.76),
        scale: rng.range(0.42, 0.58),
        rotate: rng.range(-24, 24),
        inner: `<use href="#${rng.pick(leafIds)}"/>`,
      })
    );
  }

  return wrapComposerSvg({
    style: AUTUMN_MOTION_CSS,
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
 * Generate Autumn ultra-calm ambient Chat backdrop (`1600x1000`, target 2-6 KiB).
 * @param {'dark' | 'light'} mode
 */
export function generateAutumnChatSvg(mode) {
  const m = normalizeMode(mode);
  const p = getAutumnPalette(m);
  const rng = createPrng(`autumn-chat-${m}`);

  const style = `
    .auc-glow{animation:aucGlow 25.1s ease-in-out infinite;}
    .auc-orb{animation:aucOrb 21.1s ease-in-out infinite;}
    @keyframes aucGlow{
      0%,100%{transform:scale(0.96);opacity:0.72;}
      50%{transform:scale(1.05);opacity:1;}
    }
    @keyframes aucOrb{
      0%,100%{transform:translate3d(-12px,-10px,0) scale(0.92);opacity:0.32;}
      50%{transform:translate3d(14px,12px,0) scale(1.08);opacity:0.68;}
    }
  `;

  const defs =
    radialGrad('auc-g1', [
      [0, p.bokehA, m === 'dark' ? 0.36 : 0.28],
      [62, p.bokehB, m === 'dark' ? 0.12 : 0.08],
      [100, p.bokehB, 0],
    ]) +
    radialGrad('auc-g2', [
      [0, p.bokehB, m === 'dark' ? 0.3 : 0.22],
      [64, p.bokehA, m === 'dark' ? 0.08 : 0.06],
      [100, p.bokehA, 0],
    ]);

  const orbs = [];
  for (let i = 0; i < 8; i += 1) {
    const r = rng.range(38, 96);
    orbs.push(
      placedAnim({
        x: rng.range(130, 1470),
        y: rng.range(120, 880),
        cls: 'auc-orb',
        dur: rng.pick(PRIME_DURATIONS_SLOW),
        phase: rng.next(),
        opacity: rng.range(0.45, 0.72),
        inner: `<circle r="${fmt(r, 1)}" fill="url(#${i % 2 === 0 ? 'auc-g1' : 'auc-g2'})"/>`,
      })
    );
  }

  const content =
    `<g transform="translate(260,220)"><g class="auc-glow" style="${animTiming(25.1, 0.18)}"><circle r="480" fill="url(#auc-g1)"/></g></g>` +
    `<g transform="translate(1360,780)"><g class="auc-glow" style="${animTiming(27.1, 0.62)}"><circle r="520" fill="url(#auc-g2)"/></g></g>` +
    orbs.join('');

  return wrapChatSvg({ style, defs, content });
}
