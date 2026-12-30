#!/usr/bin/env node
/**
 * Strict offline validator for the `agy-seasons` Antigravity Desktop plugin bundle.
 *
 * Enforces:
 * 1. `plugin.json` manifest field whitelist, kebab-case name, valid relative logo, <= 3 suggestedPrompts.
 * 2. `hooks.json` schema (`SessionStart` flat handler list, valid command/type/timeout, existing script).
 * 3. `skills/season-control/SKILL.md` frontmatter, `customization://agy-seasons` link, no `plugin://`, no config.json edits.
 * 4. `themes/*.json`: <= 32 themes, <= 64 KiB each, valid JSONC, unique ids, zero reserved-label collisions,
 *    strictly opaque core seeds (#rgb/#rrggbb), valid extra seeds (#rgb/#rrggbb/#rrggbbaa), 18 syntax keys,
 *    safe relative wallpaper paths inside plugin dir, valid opacity (0, 1] and rendering ('auto'|'pixelated').
 * 5. WCAG AA contrast gate:
 *    - >= 4.5:1 for foreground on background, card (over bg), cardStrong (over bg), card (over worst-case backing),
 *      sidebar (over bg), sidebarStrong (over bg), and primaryForeground on primary.
 *    - >= 3.0:1 for codeForeground, link, success, warning, error, syntax.comment on background,
 *      card (over bg), cardStrong (over bg), and card (over worst-case backing).
 * 6. SVG compliance & security gate (all `assets/*.svg`):
 *    - Valid UTF-8, well-formed XML, root `<svg xmlns="http://www.w3.org/2000/svg">`, <= 512 KiB,
 *      zero DOCTYPE/DTD, zero `<script>`, zero `on*=` attributes, zero external URLs.
 *    - Wallpaper SVGs must contain `@keyframes` and `prefers-reduced-motion`.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  CORE_SEED_KEYS,
  EXTRA_SEED_KEYS,
  SYNTAX_KEYS,
} from '../src/palettes/seasons.mjs';
import {
  ALLOWED_PLUGIN_MANIFEST_FIELDS,
  readPackageVersion,
} from '../src/templates/plugin-manifest.mjs';
import { MCP_SERVER_NAME, PANEL_ASSET_REL_PATH } from '../src/templates/mcp-config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_BUNDLE_DIR = path.resolve(__dirname, '..', 'dist', 'agy-seasons');

export const MAX_THEMES = 32;
export const MAX_THEME_BYTES = 64 * 1024;
export const MAX_SVG_BYTES = 512 * 1024;
export const CJK_CHAR_REGEX = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;
export const README_EN_SWITCHER = 'English | [\u4e2d\u6587](./README_zh.md)';
export const README_ZH_SWITCHER = '[English](./README.md) | \u4e2d\u6587';

export const RESERVED_THEME_LABELS = new Set([
  // Both modes
  'Default',
  'Catppuccin',
  'Everforest',
  'Gruvbox Material',
  // Light
  'Default Light',
  'Legacy Light',
  'One Light',
  'Solarized Light',
  // Dark
  'Default Dark',
  'Legacy Dark',
  'Dracula',
  'Monokai',
  'Nord',
  'One Dark Pro',
  'Solarized Dark',
  'Tokyo Night',
  'Vesper',
]);

const RESERVED_LABELS_LOWER = new Set([...RESERVED_THEME_LABELS].map((s) => s.toLowerCase()));
const ALLOWED_LOGO_EXTS = new Set(['.png', '.svg', '.jpg', '.jpeg', '.webp']);
const ALLOWED_WALLPAPER_EXTS = new Set(['.svg', '.webp', '.png', '.jpg', '.jpeg']);
const ALLOWED_MANIFEST_SET = new Set(ALLOWED_PLUGIN_MANIFEST_FIELDS);
const ALLOWED_WALLPAPER_SURFACES = new Set(['home', 'chat', 'chatColumn']);

/**
 * Strip JSONC comments (`//`, `/* ... *\/`) and trailing commas outside string literals, then parse.
 * @param {string} input
 */
export function parseJsonc(input) {
  let out = '';
  let i = 0;
  let inString = false;
  let escaped = false;

  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      i++;
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      i += 2;
      while (i < input.length && input[i] !== '\n') i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < input.length && !(input[i] === '*' && input[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }

  // Strip trailing commas before } or ] outside strings
  let cleaned = '';
  inString = false;
  escaped = false;
  for (let j = 0; j < out.length; j++) {
    const ch = out[j];
    if (inString) {
      cleaned += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      cleaned += ch;
      continue;
    }
    if (ch === ',') {
      let k = j + 1;
      while (k < out.length && /\s/.test(out[k])) k++;
      if (out[k] === '}' || out[k] === ']') {
        continue;
      }
    }
    cleaned += ch;
  }

  return JSON.parse(cleaned);
}

/**
 * Parse `#rgb`, `#rrggbb`, or `#rrggbbaa` hex string.
 * `isOpaqueFormat` is true ONLY for 3-digit or 6-digit hex (no alpha channel).
 * @param {string} value
 */
export function parseHexColor(value) {
  if (typeof value !== 'string') return null;
  const m3 = /^#([0-9a-fA-F]{3})$/.exec(value);
  if (m3) {
    const [r, g, b] = m3[1].split('').map((c) => parseInt(c + c, 16));
    return { r, g, b, a: 1, isOpaqueFormat: true };
  }
  const m6 = /^#([0-9a-fA-F]{6})$/.exec(value);
  if (m6) {
    const h = m6[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
      isOpaqueFormat: true,
    };
  }
  const m8 = /^#([0-9a-fA-F]{8})$/.exec(value);
  if (m8) {
    const h = m8[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: parseInt(h.slice(6, 8), 16) / 255,
      isOpaqueFormat: false,
    };
  }
  return null;
}

/**
 * Alpha-composite foreground RGBA over opaque background RGB.
 * @param {{ r: number, g: number, b: number, a: number }} fg
 * @param {{ r: number, g: number, b: number }} bg
 */
export function compositeOver(fg, bg) {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

/**
 * Compute WCAG 2.1 relative luminance for an RGB color (0..255 channels).
 * @param {{ r: number, g: number, b: number }} rgb
 */
export function relativeLuminance(rgb) {
  const toLinear = (channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/**
 * Compute WCAG 2.1 contrast ratio (>= 1.0).
 * @param {{ r: number, g: number, b: number }} c1
 * @param {{ r: number, g: number, b: number }} c2
 */
export function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Resolve a relative asset path safely inside `pluginRoot` (no URLs, no absolute paths, no symlink escape).
 * @param {string} pluginRoot
 * @param {string} relPath
 */
export function resolveSafePluginAsset(pluginRoot, relPath) {
  if (typeof relPath !== 'string' || relPath.trim().length === 0) {
    return { ok: false, reason: 'Path must be a non-empty string' };
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(relPath) || relPath.startsWith('//') || path.isAbsolute(relPath)) {
    return { ok: false, reason: `Path must be relative inside plugin directory: "${relPath}"` };
  }
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.split('/').includes('..')) {
    return { ok: false, reason: `Path must not traverse parent directories: "${relPath}"` };
  }

  const rootReal = fs.realpathSync(pluginRoot);
  const candidate = path.resolve(rootReal, relPath);
  if (!fs.existsSync(candidate)) {
    return { ok: false, reason: `Referenced file does not exist: "${relPath}"` };
  }
  const stat = fs.lstatSync(candidate);
  const targetReal = fs.realpathSync(candidate);
  const relativeFromRoot = path.relative(rootReal, targetReal);
  if (relativeFromRoot.startsWith('..') || path.isAbsolute(relativeFromRoot)) {
    return { ok: false, reason: `Path resolves outside plugin directory: "${relPath}"` };
  }
  const targetStat = stat.isSymbolicLink() ? fs.statSync(targetReal) : stat;
  if (!targetStat.isFile()) {
    return { ok: false, reason: `Referenced path is not a regular file: "${relPath}"` };
  }
  return { ok: true, fullPath: targetReal, size: targetStat.size };
}

/**
 * Validate SVG well-formedness, security constraints, and animation requirements.
 *
 * @param {string|Buffer} rawInput
 * @param {{ fileLabel?: string, requireAnimation?: boolean }} [options]
 */
export function validateSvgContent(rawInput, options = {}) {
  const errors = [];
  const label = options.fileLabel ?? '<svg>';
  const requireAnimation = options.requireAnimation ?? false;

  const buf = Buffer.isBuffer(rawInput) ? rawInput : Buffer.from(rawInput, 'utf8');
  if (buf.length > MAX_SVG_BYTES) {
    errors.push(`${label}: exceeds 512 KiB limit (${buf.length} bytes)`);
  }

  // Strict UTF-8 decoding check
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    errors.push(`${label}: invalid UTF-8 byte sequence`);
    return { ok: false, errors, bytes: buf.length };
  }

  // Security bans before XML parse
  if (/<!DOCTYPE\b/i.test(text) || /<!ENTITY\b/i.test(text) || /<!ELEMENT\b/i.test(text) || /<!ATTLIST\b/i.test(text)) {
    errors.push(`${label}: DOCTYPE / DTD declarations are forbidden`);
  }
  if (/<\s*script\b/i.test(text)) {
    errors.push(`${label}: <script> elements are forbidden`);
  }
  if (/javascript\s*:/i.test(text) || /vbscript\s*:/i.test(text)) {
    errors.push(`${label}: javascript:/vbscript: URIs are forbidden`);
  }

  // XML well-formedness & attribute scanner
  const stack = [];
  let rootElement = null;
  let rootHasXmlns = false;
  let closedRootCount = 0;

  let i = 0;
  const len = text.length;
  // Optional UTF-8 BOM
  if (text.charCodeAt(0) === 0xfeff) i = 1;

  const validateTextEntities = (segment) => {
    const ampRe = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g;
    if (ampRe.test(segment)) {
      errors.push(`${label}: unescaped '&' in XML content`);
    }
  };

  while (i < len) {
    if (text[i] === '<') {
      // Comment <!-- ... -->
      if (text.startsWith('<!--', i)) {
        const end = text.indexOf('-->', i + 4);
        if (end === -1) {
          errors.push(`${label}: unterminated XML comment`);
          break;
        }
        if (text.slice(i + 4, end).includes('--')) {
          errors.push(`${label}: invalid '--' inside XML comment`);
        }
        i = end + 3;
        continue;
      }

      // CDATA <![CDATA[ ... ]]>
      if (text.startsWith('<![CDATA[', i)) {
        const end = text.indexOf(']]>', i + 9);
        if (end === -1) {
          errors.push(`${label}: unterminated CDATA section`);
          break;
        }
        i = end + 3;
        continue;
      }

      // Processing instruction <? ... ?>
      if (text.startsWith('<?', i)) {
        const end = text.indexOf('?>', i + 2);
        if (end === -1) {
          errors.push(`${label}: unterminated XML processing instruction`);
          break;
        }
        i = end + 2;
        continue;
      }

      // Closing tag </name>
      if (text[i + 1] === '/') {
        const closeMatch = /^<\/([A-Za-z_][\w:.-]*)\s*>/.exec(text.slice(i));
        if (!closeMatch) {
          errors.push(`${label}: malformed closing tag near offset ${i}`);
          break;
        }
        const tagName = closeMatch[1];
        if (stack.length === 0) {
          errors.push(`${label}: unexpected closing tag </${tagName}>`);
          break;
        }
        const top = stack.pop();
        if (top !== tagName) {
          errors.push(`${label}: mismatched closing tag </${tagName}>, expected </${top}>`);
          break;
        }
        if (stack.length === 0) {
          closedRootCount++;
        }
        i += closeMatch[0].length;
        continue;
      }

      // Opening or self-closing tag
      const openNameMatch = /^<([A-Za-z_][\w:.-]*)/.exec(text.slice(i));
      if (!openNameMatch) {
        errors.push(`${label}: malformed opening tag near offset ${i}`);
        break;
      }
      const tagName = openNameMatch[1];
      let j = i + openNameMatch[0].length;
      const seenAttrs = new Set();
      let selfClosing = false;
      let isRoot = false;

      if (stack.length === 0) {
        if (closedRootCount > 0) {
          errors.push(`${label}: multiple root elements detected (<${tagName}>)`);
        }
        rootElement = tagName;
        isRoot = true;
      }

      // Scan attributes until > or />
      while (j < len) {
        while (j < len && /\s/.test(text[j])) j++;
        if (j >= len) {
          errors.push(`${label}: unterminated tag <${tagName}>`);
          break;
        }
        if (text[j] === '>') {
          j++;
          break;
        }
        if (text[j] === '/' && text[j + 1] === '>') {
          selfClosing = true;
          j += 2;
          break;
        }

        const attrMatch = /^([A-Za-z_][\w:.-]*)\s*=\s*(["'])/.exec(text.slice(j));
        if (!attrMatch) {
          errors.push(`${label}: malformed attribute inside <${tagName}> near offset ${j}`);
          j = len;
          break;
        }
        const attrName = attrMatch[1];
        const quote = attrMatch[2];
        const valStart = j + attrMatch[0].length;
        const valEnd = text.indexOf(quote, valStart);
        if (valEnd === -1) {
          errors.push(`${label}: unterminated attribute value for ${attrName} in <${tagName}>`);
          j = len;
          break;
        }
        const attrVal = text.slice(valStart, valEnd);
        if (seenAttrs.has(attrName)) {
          errors.push(`${label}: duplicate attribute "${attrName}" on <${tagName}>`);
        }
        seenAttrs.add(attrName);

        if (attrVal.includes('<')) {
          errors.push(`${label}: unescaped '<' in attribute ${attrName} on <${tagName}>`);
        }
        validateTextEntities(attrVal);

        // Security checks on attributes
        if (/^on[a-z]/i.test(attrName)) {
          errors.push(`${label}: inline event handler attribute "${attrName}" is forbidden`);
        }

        if (isRoot && attrName === 'xmlns' && attrVal === 'http://www.w3.org/2000/svg') {
          rootHasXmlns = true;
        }

        // External URL check (allow xmlns declarations only)
        const isXmlnsAttr = attrName === 'xmlns' || attrName.startsWith('xmlns:');
        if (!isXmlnsAttr) {
          if (/(?:https?:|file:|\/\/)/i.test(attrVal)) {
            errors.push(`${label}: external URL forbidden in attribute ${attrName}="${attrVal}"`);
          }
          if ((attrName === 'href' || attrName === 'xlink:href' || attrName === 'src') && !attrVal.startsWith('#')) {
            errors.push(`${label}: non-fragment ${attrName}="${attrVal}" is forbidden`);
          }
        }

        j = valEnd + 1;
      }

      if (!selfClosing) {
        stack.push(tagName);
      } else if (stack.length === 0) {
        closedRootCount++;
      }

      // For <style>, scan CSS text for external URLs (@import / url(http...))
      if (!selfClosing && tagName.toLowerCase() === 'style') {
        const closeStyleMatch = /<\/style\s*>/i.exec(text.slice(j));
        if (!closeStyleMatch) {
          errors.push(`${label}: unterminated <style> element`);
          break;
        }
        const closeStyleIdx = j + closeStyleMatch.index;
        const cssBody = text.slice(j, closeStyleIdx);
        // If not wrapped in CDATA, verify no raw '<' and valid entities
        if (!cssBody.includes('<![CDATA[')) {
          if (cssBody.includes('<')) {
            errors.push(`${label}: unescaped '<' inside <style>`);
          }
          validateTextEntities(cssBody);
        }
        if (/@import\b/i.test(cssBody) || /url\(\s*['"]?(?:https?:|\/\/|file:|javascript:)/i.test(cssBody)) {
          errors.push(`${label}: external URL or @import forbidden inside <style>`);
        }
        stack.pop();
        i = closeStyleIdx + closeStyleMatch[0].length;
        continue;
      }

      i = j;
      continue;
    }

    // Text node until next '<'
    const nextLt = text.indexOf('<', i);
    const textChunk = nextLt === -1 ? text.slice(i) : text.slice(i, nextLt);
    if (stack.length === 0 && textChunk.trim().length > 0) {
      errors.push(`${label}: unexpected text outside root element`);
    } else if (stack.length > 0) {
      validateTextEntities(textChunk);
    }
    i = nextLt === -1 ? len : nextLt;
  }

  if (stack.length > 0) {
    errors.push(`${label}: unclosed XML tag(s): ${stack.join(', ')}`);
  }
  if (rootElement !== 'svg') {
    errors.push(`${label}: root element must be <svg>, got <${rootElement ?? 'none'}>`);
  }
  if (!rootHasXmlns) {
    errors.push(`${label}: root <svg> must declare xmlns="http://www.w3.org/2000/svg"`);
  }

  if (requireAnimation) {
    if (!/@keyframes\s+[\w-]+/i.test(text)) {
      errors.push(`${label}: wallpaper SVG must include CSS @keyframes animation`);
    }
    if (!/@media\s*\([^)]*prefers-reduced-motion\s*:\s*reduce[^)]*\)/i.test(text)) {
      errors.push(`${label}: wallpaper SVG must include @media (prefers-reduced-motion: reduce)`);
    }
  }

  return { ok: errors.length === 0, errors, bytes: buf.length };
}

/**
 * Audit a single parsed theme object's schema & WCAG AA contrast ratios.
 * @param {object} theme
 * @param {string} labelForErrors
 */
export function auditThemeWcag(theme, labelForErrors = theme?.id ?? 'theme') {
  const errors = [];
  const metrics = {};
  const seeds = theme?.seeds ?? {};
  const syntax = theme?.syntax ?? {};
  const mode = String(theme?.mode ?? 'dark').toLowerCase();

  const bg = parseHexColor(seeds.background);
  const fg = parseHexColor(seeds.foreground);
  const pri = parseHexColor(seeds.primary);
  const priFg = parseHexColor(seeds.primaryForeground);
  const card = parseHexColor(seeds.card);
  const cardStrong = parseHexColor(seeds.cardStrong);
  const sidebar = parseHexColor(seeds.sidebar);
  const sidebarStrong = parseHexColor(seeds.sidebarStrong);

  if (!bg || !fg || !pri || !priFg || !card || !cardStrong || !sidebar || !sidebarStrong) {
    errors.push(`${labelForErrors}: missing required color seeds for WCAG audit`);
    return { ok: false, errors, metrics };
  }

  const worstCaseBacking = mode === 'dark' ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
  const cardOnBg = compositeOver(card, bg);
  const cardStrongOnBg = compositeOver(cardStrong, bg);
  const cardWorstCase = compositeOver(card, worstCaseBacking);
  const sidebarOnBg = compositeOver(sidebar, bg);
  const sidebarStrongOnBg = compositeOver(sidebarStrong, bg);

  const checkPair = (name, cFg, cBg, minRatio) => {
    const ratio = contrastRatio(cFg, cBg);
    metrics[name] = Number(ratio.toFixed(2));
    if (ratio < minRatio) {
      errors.push(`${labelForErrors}: WCAG contrast failed for ${name}: ${ratio.toFixed(2)}:1 < ${minRatio}:1`);
    }
  };

  // >= 4.5:1 body & primary controls
  checkPair('foreground/background', fg, bg, 4.5);
  checkPair('foreground/card(bg)', fg, cardOnBg, 4.5);
  checkPair('foreground/cardStrong(bg)', fg, cardStrongOnBg, 4.5);
  checkPair('foreground/card(worst-case)', fg, cardWorstCase, 4.5);
  checkPair('foreground/sidebar(bg)', fg, sidebarOnBg, 4.5);
  checkPair('foreground/sidebarStrong(bg)', fg, sidebarStrongOnBg, 4.5);
  checkPair('primaryForeground/primary', priFg, pri, 4.5);

  // >= 3.0:1 accents & comments on bg, card(bg), cardStrong(bg), and card(worst-case)
  const accentEntries = [
    ['codeForeground', seeds.codeForeground],
    ['link', seeds.link],
    ['success', seeds.success],
    ['warning', seeds.warning],
    ['error', seeds.error],
    ['syntax.comment', syntax.comment],
  ];

  for (const [key, hex] of accentEntries) {
    const parsed = parseHexColor(hex);
    if (!parsed) {
      errors.push(`${labelForErrors}: invalid hex color for ${key}: "${hex}"`);
      continue;
    }
    const fgOverBg = parsed.a < 1 ? compositeOver(parsed, bg) : parsed;
    const fgOverCard = parsed.a < 1 ? compositeOver(parsed, cardOnBg) : parsed;
    const fgOverCardStrong = parsed.a < 1 ? compositeOver(parsed, cardStrongOnBg) : parsed;
    const fgOverWorst = parsed.a < 1 ? compositeOver(parsed, cardWorstCase) : parsed;

    checkPair(`${key}/background`, fgOverBg, bg, 3.0);
    checkPair(`${key}/card(bg)`, fgOverCard, cardOnBg, 3.0);
    checkPair(`${key}/cardStrong(bg)`, fgOverCardStrong, cardStrongOnBg, 3.0);
    checkPair(`${key}/card(worst-case)`, fgOverWorst, cardWorstCase, 3.0);
  }

  return { ok: errors.length === 0, errors, metrics };
}

/**
 * Run full validation across a built plugin bundle directory.
 * @param {string} [bundleDir]
 */
export function validatePluginBundle(bundleDir = DEFAULT_BUNDLE_DIR) {
  const errors = [];
  const warnings = [];
  const summary = {
    bundleDir,
    themesChecked: 0,
    svgsChecked: 0,
    wcagSummary: {},
  };

  if (!fs.existsSync(bundleDir) || !fs.statSync(bundleDir).isDirectory()) {
    return {
      ok: false,
      errors: [`Plugin bundle directory does not exist: ${bundleDir}`],
      warnings,
      summary,
    };
  }

  // 1. Validate plugin.json
  const manifestPath = path.join(bundleDir, 'plugin.json');
  if (!fs.existsSync(manifestPath)) {
    errors.push('Missing required plugin.json');
  } else {
    try {
      const manifest = parseJsonc(fs.readFileSync(manifestPath, 'utf8'));
      for (const key of Object.keys(manifest)) {
        if (!ALLOWED_MANIFEST_SET.has(key)) {
          errors.push(`plugin.json: disallowed top-level field "${key}"`);
        }
      }
      if (typeof manifest.name !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.name)) {
        errors.push(`plugin.json: "name" must be lowercase kebab-case, got "${manifest.name}"`);
      }
      const expectedVersion = readPackageVersion();
      if (typeof manifest.version !== 'string' || manifest.version.trim().length === 0) {
        errors.push('plugin.json: "version" must be a non-empty string');
      } else if (manifest.version !== expectedVersion) {
        errors.push(
          `plugin.json: "version" (${manifest.version}) does not match package.json version (${expectedVersion})`,
        );
      }
      if (typeof manifest.description !== 'string' || manifest.description.trim().length < 10) {
        errors.push('plugin.json: "description" must be a non-empty descriptive string');
      }
      if (manifest.logo !== undefined) {
        const ext = path.extname(String(manifest.logo)).toLowerCase();
        if (!ALLOWED_LOGO_EXTS.has(ext)) {
          errors.push(`plugin.json: unsupported logo extension "${ext}"`);
        }
        const safeLogo = resolveSafePluginAsset(bundleDir, manifest.logo);
        if (!safeLogo.ok) {
          errors.push(`plugin.json: logo ${safeLogo.reason}`);
        }
      }
      if (manifest.suggestedPrompts !== undefined) {
        if (!Array.isArray(manifest.suggestedPrompts)) {
          errors.push('plugin.json: suggestedPrompts must be an array');
        } else {
          if (manifest.suggestedPrompts.length > 3) {
            errors.push(`plugin.json: suggestedPrompts allows at most 3 items (found ${manifest.suggestedPrompts.length})`);
          }
          if (manifest.suggestedPrompts.length !== 3) {
            warnings.push(`plugin.json: expected exactly 3 suggestedPrompts (found ${manifest.suggestedPrompts.length})`);
          }
          for (const prompt of manifest.suggestedPrompts) {
            if (typeof prompt !== 'string' || prompt.trim().length === 0) {
              errors.push('plugin.json: suggestedPrompts entries must be non-empty strings');
            }
          }
        }
      }
    } catch (err) {
      errors.push(`plugin.json: failed to parse JSONC: ${err.message}`);
    }
  }

  // 2. Validate hooks.json
  const hooksPath = path.join(bundleDir, 'hooks.json');
  if (!fs.existsSync(hooksPath)) {
    errors.push('Missing hooks.json');
  } else {
    try {
      const hooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
      const hookNames = Object.keys(hooks);
      if (hookNames.length === 0) {
        errors.push('hooks.json: must define at least one named hook');
      }
      let foundSessionStart = false;
      for (const hookName of hookNames) {
        const spec = hooks[hookName];
        if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
          errors.push(`hooks.json: hook "${hookName}" must be an object`);
          continue;
        }
        if (spec.SessionStart !== undefined) {
          foundSessionStart = true;
          if (!Array.isArray(spec.SessionStart) || spec.SessionStart.length === 0) {
            errors.push(`hooks.json: "${hookName}.SessionStart" must be a non-empty flat array`);
            continue;
          }
          for (const handler of spec.SessionStart) {
            if (!handler || typeof handler !== 'object') {
              errors.push(`hooks.json: invalid handler in "${hookName}.SessionStart"`);
              continue;
            }
            if ('matcher' in handler || 'hooks' in handler) {
              errors.push(`hooks.json: SessionStart is a flat handler array and must not use matcher/hooks wrapper`);
            }
            if (handler.type !== undefined && handler.type !== 'command') {
              errors.push(`hooks.json: unsupported handler type "${handler.type}"`);
            }
            if (typeof handler.command !== 'string' || handler.command.trim().length === 0) {
              errors.push(`hooks.json: handler missing valid "command" string`);
            }
            if (
              handler.timeout !== undefined &&
              (!Number.isInteger(handler.timeout) || handler.timeout <= 0 || handler.timeout > 30)
            ) {
              errors.push(`hooks.json: invalid handler timeout "${handler.timeout}"`);
            }
          }
        }
      }
      if (!foundSessionStart) {
        errors.push('hooks.json: must configure a SessionStart handler');
      }
      const syncScript = resolveSafePluginAsset(bundleDir, 'scripts/sync-season.mjs');
      if (!syncScript.ok) {
        errors.push(`hooks.json runtime script: ${syncScript.reason}`);
      } else {
        const syncText = fs.readFileSync(syncScript.fullPath, 'utf8');
        if (
          /\bfrom\s+['"]\.\.\/season\/resolver\.mjs['"]/.test(syncText) ||
          syncText.includes('BEGIN_RESOLVER_IMPORT')
        ) {
          errors.push('scripts/sync-season.mjs: must inline src/season/resolver.mjs (unresolved relative import found)');
        }
      }
    } catch (err) {
      errors.push(`hooks.json: invalid JSON: ${err.message}`);
    }
  }

  // 2b. Validate mcp_config.json, scripts/mcp-server.mjs, and assets/panel.html
  const mcpConfigPath = path.join(bundleDir, 'mcp_config.json');
  if (!fs.existsSync(mcpConfigPath)) {
    errors.push('Missing mcp_config.json');
  } else {
    try {
      const mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
      const server = mcpConfig?.mcpServers?.[MCP_SERVER_NAME];
      if (!server || typeof server !== 'object') {
        errors.push(`mcp_config.json: missing mcpServers["${MCP_SERVER_NAME}"] definition`);
      } else {
        if (server.command !== 'node') {
          errors.push(`mcp_config.json: expected command "node", got "${server.command}"`);
        }
        if (!Array.isArray(server.args) || !server.args.includes('${PLUGIN_ROOT}/scripts/mcp-server.mjs')) {
          errors.push('mcp_config.json: args must include "${PLUGIN_ROOT}/scripts/mcp-server.mjs"');
        }
      }
      const mcpScript = resolveSafePluginAsset(bundleDir, 'scripts/mcp-server.mjs');
      if (!mcpScript.ok) {
        errors.push(`mcp_config.json server script: ${mcpScript.reason}`);
      }
      const panelAsset = resolveSafePluginAsset(bundleDir, PANEL_ASSET_REL_PATH);
      if (!panelAsset.ok) {
        errors.push(`MCP App panel HTML: ${panelAsset.reason}`);
      } else {
        const panelBuf = fs.readFileSync(panelAsset.fullPath);
        if (panelBuf.length === 0 || panelBuf.length > 10 * 1024 * 1024) {
          errors.push(`${PANEL_ASSET_REL_PATH}: size must be in (0, 10 MiB] (got ${panelBuf.length} bytes)`);
        }
        const panelText = panelBuf.toString('utf8');
        if (!/^<!DOCTYPE html>/i.test(panelText.trimStart())) {
          errors.push(`${PANEL_ASSET_REL_PATH}: must start with <!DOCTYPE html>`);
        }
        if (/<script[^>]+src\s*=/i.test(panelText) || /<link[^>]+href\s*=\s*['"]https?:/i.test(panelText)) {
          errors.push(`${PANEL_ASSET_REL_PATH}: must be self-contained with zero external script/link URLs`);
        }
      }
    } catch (err) {
      errors.push(`mcp_config.json: invalid JSON: ${err.message}`);
    }
  }

  // 3. Validate skills/season-control/SKILL.md
  const skillPath = path.join(bundleDir, 'skills', 'season-control', 'SKILL.md');
  if (!fs.existsSync(skillPath)) {
    errors.push('Missing skills/season-control/SKILL.md');
  } else {
    const skillText = fs.readFileSync(skillPath, 'utf8');
    if (!/^---\r?\n[\s\S]*?\bname:\s*season-control\b[\s\S]*?\bdescription:/m.test(skillText)) {
      errors.push('skills/season-control/SKILL.md: missing required YAML frontmatter (name/description)');
    }
    if (!skillText.includes('customization://agy-seasons')) {
      errors.push('skills/season-control/SKILL.md: must link customization://agy-seasons');
    }
    if (/\bplugins?:\/\//i.test(skillText)) {
      // Allow only when explicitly saying "Never emit `plugin://` or `plugins://`"
      const badLink = /\[[^\]]+\]\(plugins?:\/\//i.test(skillText);
      if (badLink) {
        errors.push('skills/season-control/SKILL.md: must not emit markdown plugin:// links');
      }
    }
  }

  // 4. Validate themes/*.json
  const themesDir = path.join(bundleDir, 'themes');
  if (!fs.existsSync(themesDir)) {
    errors.push('Missing themes/ directory');
  } else {
    const themeFiles = fs
      .readdirSync(themesDir)
      .filter((f) => f.endsWith('.json'))
      .sort();

    if (themeFiles.length === 0) {
      errors.push('themes/: no theme JSON files found');
    }
    if (themeFiles.length > MAX_THEMES) {
      errors.push(`themes/: exceeds max ${MAX_THEMES} themes per plugin (found ${themeFiles.length})`);
    }

    const seenIds = new Set();
    for (const file of themeFiles) {
      const fullPath = path.join(themesDir, file);
      const stat = fs.statSync(fullPath);
      if (stat.size > MAX_THEME_BYTES) {
        errors.push(`themes/${file}: exceeds 64 KiB limit (${stat.size} bytes)`);
      }

      let theme;
      try {
        theme = parseJsonc(fs.readFileSync(fullPath, 'utf8'));
      } catch (err) {
        errors.push(`themes/${file}: invalid JSONC: ${err.message}`);
        continue;
      }

      summary.themesChecked++;

      const id = theme.id ?? path.basename(file, '.json');
      if (seenIds.has(id)) {
        errors.push(`themes/${file}: duplicate theme id "${id}"`);
      }
      seenIds.add(id);

      const mode = String(theme.mode ?? 'dark').toLowerCase();
      if (mode !== 'dark' && mode !== 'light') {
        errors.push(`themes/${file}: invalid mode "${theme.mode}"`);
      }

      const label = theme.label ?? id;
      if (RESERVED_LABELS_LOWER.has(String(label).toLowerCase())) {
        errors.push(`themes/${file}: label "${label}" collides with a reserved built-in preset label`);
      }

      // Core seeds: MUST be strictly opaque #rgb or #rrggbb
      const seeds = theme.seeds ?? {};
      for (const key of CORE_SEED_KEYS) {
        const parsed = parseHexColor(seeds[key]);
        if (!parsed || !parsed.isOpaqueFormat) {
          errors.push(`themes/${file}: core seed "${key}" must be opaque #rgb/#rrggbb, got "${seeds[key]}"`);
        }
      }

      // Extra seeds: #rgb, #rrggbb, or #rrggbbaa
      for (const key of EXTRA_SEED_KEYS) {
        const parsed = parseHexColor(seeds[key]);
        if (!parsed) {
          errors.push(`themes/${file}: extra seed "${key}" must be valid hex color, got "${seeds[key]}"`);
        }
      }

      // Syntax keys
      const syntax = theme.syntax ?? {};
      for (const key of SYNTAX_KEYS) {
        const parsed = parseHexColor(syntax[key]);
        if (!parsed) {
          errors.push(`themes/${file}: syntax.${key} must be valid hex color, got "${syntax[key]}"`);
        }
      }

      // Wallpapers
      const wallpapers = theme.wallpapers ?? {};
      for (const surface of Object.keys(wallpapers)) {
        if (!ALLOWED_WALLPAPER_SURFACES.has(surface)) {
          errors.push(`themes/${file}: unknown wallpaper surface "${surface}"`);
          continue;
        }
        const entry = wallpapers[surface];
        if (!entry || typeof entry !== 'object') {
          errors.push(`themes/${file}: wallpapers.${surface} must be an object`);
          continue;
        }
        const safeAsset = resolveSafePluginAsset(bundleDir, entry.src);
        if (!safeAsset.ok) {
          errors.push(`themes/${file}: wallpapers.${surface}.src ${safeAsset.reason}`);
        } else {
          const ext = path.extname(entry.src).toLowerCase();
          if (!ALLOWED_WALLPAPER_EXTS.has(ext)) {
            errors.push(`themes/${file}: wallpapers.${surface}.src unsupported extension "${ext}"`);
          }
        }
        if (entry.rendering !== undefined && entry.rendering !== 'auto' && entry.rendering !== 'pixelated') {
          errors.push(`themes/${file}: wallpapers.${surface}.rendering invalid "${entry.rendering}"`);
        }
        if (
          entry.opacity !== undefined &&
          (typeof entry.opacity !== 'number' || Number.isNaN(entry.opacity) || entry.opacity <= 0 || entry.opacity > 1)
        ) {
          errors.push(`themes/${file}: wallpapers.${surface}.opacity must be in (0, 1], got "${entry.opacity}"`);
        }
      }

      // WCAG AA audit
      const wcag = auditThemeWcag(theme, `themes/${file}`);
      summary.wcagSummary[id] = wcag.metrics;
      if (!wcag.ok) {
        errors.push(...wcag.errors);
      }
    }
  }

  // 5. Validate all assets/*.svg
  const assetsDir = path.join(bundleDir, 'assets');
  if (!fs.existsSync(assetsDir)) {
    errors.push('Missing assets/ directory');
  } else {
    const svgFiles = fs
      .readdirSync(assetsDir)
      .filter((f) => f.toLowerCase().endsWith('.svg'))
      .sort();
    for (const file of svgFiles) {
      const fullPath = path.join(assetsDir, file);
      const buf = fs.readFileSync(fullPath);
      const isLogo = file.toLowerCase() === 'logo.svg';
      const result = validateSvgContent(buf, {
        fileLabel: `assets/${file}`,
        requireAnimation: !isLogo,
      });
      summary.svgsChecked++;
      if (!result.ok) {
        errors.push(...result.errors);
      }
    }
  }

  // 6. Enforce zero CJK characters in all English plugin files and verify bilingual README mutual links
  const strictNoCjkPaths = [
    'plugin.json',
    'hooks.json',
    'mcp_config.json',
    'skills/season-control/SKILL.md',
    'scripts/sync-season.mjs',
    'scripts/mcp-server.mjs',
    PANEL_ASSET_REL_PATH,
  ];
  if (fs.existsSync(themesDir)) {
    for (const file of fs.readdirSync(themesDir).filter((f) => f.endsWith('.json')).sort()) {
      strictNoCjkPaths.push(`themes/${file}`);
    }
  }
  if (fs.existsSync(assetsDir)) {
    for (const file of fs.readdirSync(assetsDir).filter((f) => f.toLowerCase().endsWith('.svg')).sort()) {
      strictNoCjkPaths.push(`assets/${file}`);
    }
  }

  for (const rel of strictNoCjkPaths) {
    const fullPath = path.join(bundleDir, rel);
    if (!fs.existsSync(fullPath)) continue;
    const text = fs.readFileSync(fullPath, 'utf8');
    if (CJK_CHAR_REGEX.test(text)) {
      errors.push(`${rel}: contains CJK characters; all plugin files must be pure English`);
    }
  }

  const readmeEnPath = path.join(bundleDir, 'README.md');
  if (!fs.existsSync(readmeEnPath)) {
    errors.push('Missing README.md in plugin bundle');
  } else {
    const readmeEn = fs.readFileSync(readmeEnPath, 'utf8');
    if (!readmeEn.includes(README_EN_SWITCHER)) {
      errors.push('README.md: missing required language switcher linking to ./README_zh.md');
    }
    const readmeEnWithoutSwitcher = readmeEn.replace(README_EN_SWITCHER, '');
    if (CJK_CHAR_REGEX.test(readmeEnWithoutSwitcher)) {
      errors.push('README.md: contains CJK characters outside the top language switcher link');
    }
  }

  const readmeZhPath = path.join(bundleDir, 'README_zh.md');
  if (!fs.existsSync(readmeZhPath)) {
    errors.push('Missing README_zh.md in plugin bundle');
  } else {
    const readmeZh = fs.readFileSync(readmeZhPath, 'utf8');
    if (!readmeZh.includes(README_ZH_SWITCHER)) {
      errors.push('README_zh.md: missing required language switcher linking to ./README.md');
    }
    if (!CJK_CHAR_REGEX.test(readmeZh)) {
      errors.push('README_zh.md: expected Chinese content');
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary,
  };
}

function isDirectScriptExecution() {
  if (!process.argv[1]) return false;
  const currentFile = fileURLToPath(import.meta.url);
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(currentFile);
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(currentFile);
  }
}

if (isDirectScriptExecution()) {
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_BUNDLE_DIR;
  const result = validatePluginBundle(targetDir);

  if (result.warnings.length > 0) {
    for (const w of result.warnings) {
      console.warn(`WARN: ${w}`);
    }
  }

  if (!result.ok) {
    console.error(`Validation FAILED (${result.errors.length} error(s)) for ${targetDir}:`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exitCode = 1;
  } else {
    console.log(
      `Validation PASSED for ${targetDir}: ${result.summary.themesChecked} themes (WCAG AA OK), ${result.summary.svgsChecked} SVGs (XML/security/animation OK), manifest/hooks/skill OK.`,
    );
  }
}
