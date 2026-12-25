#!/usr/bin/env node
/**
 * Generates documentation showcase assets under `docs/assets/`:
 * - `docs/assets/logo.svg` (exact minimalist 4-season mark from `generateLogoSvg()`)
 * - `docs/assets/preview-dark.png` (2x2 grid: Spring, Summer, Autumn, Winter in Dark mode)
 * - `docs/assets/preview-light.png` (2x2 grid: Spring, Summer, Autumn, Winter in Light mode)
 *
 * Uses headless Chrome or Edge to render clean Antigravity Desktop Chat views
 * (no debug banners or preview toolbars) and stitches each mode into a 2x2 collage.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { DIST_DIR, REPO_ROOT, buildPlugin } from './build.mjs';
import { generateLogoSvg } from '../src/generators/logo-svg.mjs';
import { SEASON_PALETTES, THEME_MODES } from '../src/palettes/seasons.mjs';

export const DOCS_ASSETS_DIR = path.join(REPO_ROOT, 'docs', 'assets');

const TILE_ORDER = [
  { id: 'spring', label: 'Spring' },
  { id: 'summer', label: 'Summer' },
  { id: 'autumn', label: 'Autumn' },
  { id: 'winter', label: 'Winter' },
];

const TILE_VIEWPORT = { width: 1040, height: 644, dpr: 2 };
const COLLAGE_VIEWPORT = { width: 1800, height: 1140, dpr: 1 };

function findBrowserExecutable() {
  const envCandidate = process.env.CHROME_PATH || process.env.EDGE_PATH;
  const candidates = [
    envCandidate,
    // Windows Chrome & Edge
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
      : null,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    // Linux
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'Could not find Chrome or Edge executable. Set CHROME_PATH environment variable to a Chromium browser binary.',
  );
}

function svgToDataUri(svgText) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
}

function renderSingleSeasonHtml({ season, label, mode, theme, assets }) {
  const { seeds, syntax } = theme;
  const chatUri = svgToDataUri(assets[theme.wallpapers.chat.src]);
  const colUri = svgToDataUri(assets[theme.wallpapers.chatColumn.src]);
  const logoUri = svgToDataUri(assets['assets/logo.svg']);
  const codeBg = mode === 'dark' ? 'rgba(255, 255, 255, 0.048)' : 'rgba(15, 23, 42, 0.042)';
  const trafficOpacity = mode === 'dark' ? '0.82' : '0.88';
  const composerShadow =
    mode === 'dark'
      ? '0 10px 30px rgba(0, 0, 0, 0.34), 0 1px 0 rgba(255, 255, 255, 0.04) inset'
      : '0 8px 24px rgba(15, 23, 42, 0.08), 0 1px 0 rgba(255, 255, 255, 0.7) inset';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${label} (${mode})</title>
  <style>
    :root {
      --bg: ${seeds.background};
      --fg: ${seeds.foreground};
      --primary: ${seeds.primary};
      --primary-fg: ${seeds.primaryForeground};
      --code-fg: ${seeds.codeForeground};
      --sidebar: ${seeds.sidebar};
      --card: ${seeds.card};
      --border: ${seeds.border};
      --card-border: ${seeds.cardBorder};
      --link: ${seeds.link};
      --code-bg: ${codeBg};
      --syn-comment: ${syntax.comment};
      --syn-keyword: ${syntax.keyword};
      --syn-function: ${syntax.function};
      --syn-string: ${syntax.string};
      --syn-number: ${syntax.number};
      --syn-property: ${syntax.property};
      --syn-operator: ${syntax.operator};
      --syn-punctuation: ${syntax.punctuation};
      --syn-className: ${syntax.className};
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: ${TILE_VIEWPORT.width}px;
      height: ${TILE_VIEWPORT.height}px;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
      background: var(--bg);
      color: var(--fg);
    }

    .chat-shell {
      display: grid;
      grid-template-columns: 204px minmax(0, 1fr);
      width: 100%;
      height: 100%;
      background: var(--bg);
    }

    /* Sidebar */
    .chat-sidebar {
      background: var(--sidebar);
      border-right: 1px solid var(--border);
      padding: 14px 12px 13px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 5;
    }

    .win-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 2px 4px 6px;
    }

    .traffic-lights {
      display: inline-flex;
      gap: 6px;
      opacity: ${trafficOpacity};
    }

    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }

    .dot-r { background: #ff5f57; }
    .dot-y { background: #febc2e; }
    .dot-g { background: #28c840; }

    .brand-mini {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--fg);
      opacity: 0.78;
    }

    .brand-mini img {
      width: 15px;
      height: 15px;
      display: block;
    }

    .new-chat-btn {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 8px 10px;
      border-radius: 9px;
      background: var(--card);
      border: 1px solid var(--border);
      color: var(--fg);
      font-size: 12px;
      font-weight: 600;
    }

    .new-chat-plus {
      color: var(--primary);
      font-size: 14px;
      line-height: 1;
      font-weight: 700;
    }

    .sidebar-section {
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--fg);
      opacity: 0.48;
      padding: 6px 8px 0;
    }

    .sidebar-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }

    .sidebar-item {
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12.2px;
      color: var(--fg);
      opacity: 0.74;
      border: 1px solid transparent;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-item.active {
      background: var(--card);
      border-color: var(--card-border);
      opacity: 1;
      font-weight: 600;
    }

    .sidebar-footer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      font-size: 11.5px;
      color: var(--fg);
      opacity: 0.86;
    }

    .sidebar-footer-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--primary);
      flex-shrink: 0;
    }

    /* Main Chat Pane */
    .chat-pane {
      position: relative;
      overflow: hidden;
      background: var(--bg);
      display: flex;
      justify-content: center;
    }

    .chat-bg-wallpaper {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      opacity: 0.4;
      pointer-events: none;
      z-index: 1;
    }

    .chat-column-shell {
      position: relative;
      width: 780px;
      max-width: 100%;
      height: 100%;
      z-index: 2;
      display: flex;
      flex-direction: column;
    }

    .chat-column-wallpaper {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: fill;
      opacity: 1;
      pointer-events: none;
      z-index: 1;
    }

    .chat-column-content {
      position: relative;
      z-index: 4;
      height: 100%;
      padding: 64px 3rem 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
    }

    .chat-messages {
      display: flex;
      flex-direction: column;
      gap: 13px;
    }

    .user-bubble {
      align-self: flex-end;
      max-width: 84%;
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 14px;
      padding: 10px 15px;
      font-size: 13.2px;
      line-height: 1.48;
      color: var(--fg);
      backdrop-filter: blur(10px);
    }

    .assistant-prose {
      font-size: 13.2px;
      line-height: 1.56;
      color: var(--fg);
    }

    .assistant-prose p {
      margin: 0 0 9px;
    }

    .inline-code {
      color: var(--code-fg);
      background: var(--code-bg);
      padding: 1px 6px;
      border-radius: 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
    }

    .code-block {
      margin: 0;
      padding: 11px 14px;
      border-radius: 10px;
      background: var(--code-bg);
      border: 1px solid var(--border);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.7px;
      line-height: 1.48;
      overflow: hidden;
    }

    .tok-comment { color: var(--syn-comment); }
    .tok-keyword { color: var(--syn-keyword); }
    .tok-function { color: var(--syn-function); }
    .tok-string { color: var(--syn-string); }
    .tok-number { color: var(--syn-number); }
    .tok-property { color: var(--syn-property); }
    .tok-operator { color: var(--syn-operator); }
    .tok-punctuation { color: var(--syn-punctuation); }
    .tok-className { color: var(--syn-className); }

    /* Bottom Composer Card */
    .chat-composer-dock {
      flex-shrink: 0;
    }

    .composer-card {
      width: 100%;
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 16px;
      padding: 13px 15px 11px;
      backdrop-filter: blur(14px);
      box-shadow: ${composerShadow};
      color: var(--fg);
    }

    .composer-input-mock {
      min-height: 36px;
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--fg);
      opacity: 0.72;
      margin-bottom: 8px;
    }

    .composer-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }

    .composer-chips {
      display: flex;
      gap: 7px;
    }

    .chip {
      font-size: 11.5px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      color: var(--fg);
      opacity: 0.84;
    }

    .send-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: var(--primary);
      color: var(--primary-fg);
      border: none;
      border-radius: 9px;
      padding: 6px 14px;
      font-size: 12.2px;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="chat-shell">
    <aside class="chat-sidebar">
      <div class="win-header">
        <span class="traffic-lights">
          <span class="dot dot-r"></span>
          <span class="dot dot-y"></span>
          <span class="dot dot-g"></span>
        </span>
        <span class="brand-mini">
          <img src="${logoUri}" alt="" />
          <span>Antigravity</span>
        </span>
      </div>
      <div class="new-chat-btn">
        <span class="new-chat-plus">+</span>
        <span>New chat</span>
      </div>
      <div class="sidebar-section">Recent</div>
      <div class="sidebar-list">
        <div class="sidebar-item active">Format relative timestamps</div>
        <div class="sidebar-item">Add CSV export helper</div>
        <div class="sidebar-item">Review API retry logic</div>
        <div class="sidebar-item">Update onboarding copy</div>
      </div>
      <div class="sidebar-footer">
        <span class="sidebar-footer-dot"></span>
        <span>Four Seasons: ${label}</span>
      </div>
    </aside>

    <div class="chat-pane">
      <img class="chat-bg-wallpaper" src="${chatUri}" alt="" />
      <div class="chat-column-shell">
        <img class="chat-column-wallpaper" src="${colUri}" alt="" />
        <div class="chat-column-content">
          <div class="chat-messages">
            <div class="user-bubble">
              Write a helper to format dates like &ldquo;3 hours ago&rdquo; with built-in JS APIs.
            </div>
            <div class="assistant-prose">
              <p>
                Here is a compact helper using <code class="inline-code">Intl.RelativeTimeFormat</code>. It picks the largest matching unit automatically:
              </p>
              <pre class="code-block"><span class="tok-comment">// Format a Date or timestamp relative to now</span>
<span class="tok-keyword">const</span> UNITS <span class="tok-operator">=</span> <span class="tok-punctuation">[[</span><span class="tok-string">'day'</span><span class="tok-punctuation">,</span> <span class="tok-number">86400</span><span class="tok-punctuation">],</span> <span class="tok-punctuation">[</span><span class="tok-string">'hour'</span><span class="tok-punctuation">,</span> <span class="tok-number">3600</span><span class="tok-punctuation">],</span> <span class="tok-punctuation">[</span><span class="tok-string">'minute'</span><span class="tok-punctuation">,</span> <span class="tok-number">60</span><span class="tok-punctuation">]]</span><span class="tok-punctuation">;</span>

<span class="tok-keyword">export</span> <span class="tok-keyword">function</span> <span class="tok-function">timeAgo</span><span class="tok-punctuation">(</span>date<span class="tok-punctuation">,</span> now <span class="tok-operator">=</span> <span class="tok-className">Date</span><span class="tok-punctuation">.</span><span class="tok-function">now</span><span class="tok-punctuation">())</span> <span class="tok-punctuation">{</span>
  <span class="tok-keyword">const</span> diff <span class="tok-operator">=</span> <span class="tok-className">Math</span><span class="tok-punctuation">.</span><span class="tok-function">round</span><span class="tok-punctuation">((</span>date <span class="tok-operator">-</span> now<span class="tok-punctuation">)</span> <span class="tok-operator">/</span> <span class="tok-number">1000</span><span class="tok-punctuation">)</span><span class="tok-punctuation">;</span>
  <span class="tok-keyword">const</span> rtf <span class="tok-operator">=</span> <span class="tok-keyword">new</span> <span class="tok-className">Intl</span><span class="tok-punctuation">.</span><span class="tok-className">RelativeTimeFormat</span><span class="tok-punctuation">(</span><span class="tok-string">'en'</span><span class="tok-punctuation">,</span> <span class="tok-punctuation">{</span> <span class="tok-property">numeric</span><span class="tok-punctuation">:</span> <span class="tok-string">'auto'</span> <span class="tok-punctuation">}</span><span class="tok-punctuation">)</span><span class="tok-punctuation">;</span>
  <span class="tok-keyword">for</span> <span class="tok-punctuation">(</span><span class="tok-keyword">const</span> <span class="tok-punctuation">[</span>unit<span class="tok-punctuation">,</span> sec<span class="tok-punctuation">]</span> <span class="tok-keyword">of</span> UNITS<span class="tok-punctuation">)</span> <span class="tok-punctuation">{</span>
    <span class="tok-keyword">if</span> <span class="tok-punctuation">(</span><span class="tok-className">Math</span><span class="tok-punctuation">.</span><span class="tok-function">abs</span><span class="tok-punctuation">(</span>diff<span class="tok-punctuation">)</span> <span class="tok-operator">&gt;=</span> sec<span class="tok-punctuation">)</span> <span class="tok-keyword">return</span> rtf<span class="tok-punctuation">.</span><span class="tok-function">format</span><span class="tok-punctuation">(</span><span class="tok-className">Math</span><span class="tok-punctuation">.</span><span class="tok-function">trunc</span><span class="tok-punctuation">(</span>diff <span class="tok-operator">/</span> sec<span class="tok-punctuation">)</span><span class="tok-punctuation">,</span> unit<span class="tok-punctuation">)</span><span class="tok-punctuation">;</span>
  <span class="tok-punctuation">}</span>
  <span class="tok-keyword">return</span> <span class="tok-string">'just now'</span><span class="tok-punctuation">;</span>
<span class="tok-punctuation">}</span></pre>
            </div>
          </div>

          <div class="chat-composer-dock">
            <div class="composer-card">
              <div class="composer-input-mock">
                Ask a follow-up question or paste code to refactor...
              </div>
              <div class="composer-footer">
                <div class="composer-chips">
                  <span class="chip">+ Attach</span>
                  <span class="chip">Planning</span>
                  <span class="chip">Fast</span>
                </div>
                <button type="button" class="send-btn">Send ↵</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
`;
}

function renderCollageHtml({ mode, tiles }) {
  const isDark = mode === 'dark';
  const canvasBg = isDark ? '#0b0e14' : '#edf1f7';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.11)';
  const cardShadow = isDark
    ? '0 14px 36px rgba(0, 0, 0, 0.52), 0 1px 0 rgba(255, 255, 255, 0.06) inset'
    : '0 12px 30px rgba(15, 23, 42, 0.09), 0 2px 6px rgba(15, 23, 42, 0.05)';
  const badgeBg = isDark ? 'rgba(11, 14, 20, 0.82)' : 'rgba(255, 255, 255, 0.90)';
  const badgeBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.13)';
  const badgeText = isDark ? '#f3f6fc' : '#18212f';
  const badgeShadow = isDark ? '0 4px 12px rgba(0, 0, 0, 0.35)' : '0 2px 10px rgba(15, 23, 42, 0.08)';

  const tileMarkup = tiles
    .map(({ id, label, pngDataUri }) => {
      const dotColor = SEASON_PALETTES[id][mode].seeds.primary;
      const dotGlow = isDark ? `0 0 8px ${dotColor}` : 'none';
      return `
      <div class="tile">
        <img src="${pngDataUri}" alt="${label} (${mode})" />
        <div class="badge">
          <span class="badge-dot" style="background:${dotColor};box-shadow:${dotGlow};"></span>
          <span>${label}</span>
        </div>
      </div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Four Seasons Composer — ${mode} 2x2 Showcase</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${COLLAGE_VIEWPORT.width}px;
      height: ${COLLAGE_VIEWPORT.height}px;
      overflow: hidden;
      background: ${canvasBg};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .grid {
      width: 100%;
      height: 100%;
      padding: 22px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }

    .tile {
      position: relative;
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid ${cardBorder};
      box-shadow: ${cardShadow};
      background: ${isDark ? '#12151e' : '#ffffff'};
    }

    .tile img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .badge {
      position: absolute;
      top: 12px;
      right: 14px;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 13px 5px 10px;
      border-radius: 999px;
      background: ${badgeBg};
      border: 1px solid ${badgeBorder};
      box-shadow: ${badgeShadow};
      backdrop-filter: blur(10px);
      color: ${badgeText};
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.01em;
      line-height: 1.2;
    }

    .badge-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="grid">
    ${tileMarkup}
  </div>
</body>
</html>
`;
}

function captureHtmlToPng({ browserPath, htmlPath, outPngPath, width, height, dpr, virtualTimeMs = 1800 }) {
  const fileUrl = pathToFileURL(htmlPath).href;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-showcase-prof-'));
  try {
    const args = [
      '--headless=new',
      '--run-all-compositor-stages-before-draw',
      '--disable-extensions',
      '--disable-background-networking',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      `--user-data-dir=${userDataDir}`,
      `--window-size=${width},${height}`,
      `--force-device-scale-factor=${dpr}`,
      `--virtual-time-budget=${virtualTimeMs}`,
      `--screenshot=${outPngPath}`,
      fileUrl,
    ];
    execFileSync(browserPath, args, {
      stdio: 'pipe',
      timeout: 30000,
    });
  } finally {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

function readPngDimensions(pngPath) {
  const buf = fs.readFileSync(pngPath);
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error(`Invalid PNG generated at ${pngPath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

export function buildShowcase({ bundleDir = DIST_DIR, outDir = DOCS_ASSETS_DIR, quiet = false } = {}) {
  if (!fs.existsSync(path.join(bundleDir, 'plugin.json'))) {
    buildPlugin({ outDir: bundleDir, quiet: true });
  }

  fs.mkdirSync(outDir, { recursive: true });

  // 1. Write exact plugin logo SVG
  const rawLogo = generateLogoSvg();
  const normalizedLogo = rawLogo.endsWith('\n') ? rawLogo : rawLogo + '\n';
  const logoOutPath = path.join(outDir, 'logo.svg');
  fs.writeFileSync(logoOutPath, normalizedLogo, 'utf8');

  // Load built themes & SVG assets
  const themes = {};
  const themesDir = path.join(bundleDir, 'themes');
  for (const file of fs.readdirSync(themesDir).filter((f) => f.endsWith('.json'))) {
    const parsed = JSON.parse(fs.readFileSync(path.join(themesDir, file), 'utf8'));
    themes[parsed.id] = parsed;
  }

  const assets = {};
  const assetsDir = path.join(bundleDir, 'assets');
  for (const file of fs.readdirSync(assetsDir).filter((f) => f.endsWith('.svg'))) {
    assets[`assets/${file}`] = fs.readFileSync(path.join(assetsDir, file), 'utf8');
  }

  const browserPath = findBrowserExecutable();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-showcase-work-'));
  const results = {
    logo: {
      path: logoOutPath,
      bytes: Buffer.byteLength(normalizedLogo, 'utf8'),
    },
    collages: {},
  };

  try {
    for (const mode of THEME_MODES) {
      const tiles = [];

      for (const { id, label } of TILE_ORDER) {
        const themeId = `season-${id}-${mode}`;
        const theme = themes[themeId];
        if (!theme) throw new Error(`Missing built theme: ${themeId}`);

        const tileHtmlPath = path.join(workDir, `tile-${id}-${mode}.html`);
        const tilePngPath = path.join(workDir, `tile-${id}-${mode}.png`);
        const html = renderSingleSeasonHtml({ season: id, label, mode, theme, assets });
        fs.writeFileSync(tileHtmlPath, html, 'utf8');

        captureHtmlToPng({
          browserPath,
          htmlPath: tileHtmlPath,
          outPngPath: tilePngPath,
          width: TILE_VIEWPORT.width,
          height: TILE_VIEWPORT.height,
          dpr: TILE_VIEWPORT.dpr,
          virtualTimeMs: 3600,
        });

        const pngBase64 = fs.readFileSync(tilePngPath).toString('base64');
        tiles.push({
          id,
          label,
          pngDataUri: `data:image/png;base64,${pngBase64}`,
        });
      }

      const collageHtmlPath = path.join(workDir, `collage-${mode}.html`);
      const collageOutPath = path.join(outDir, `preview-${mode}.png`);
      const collageHtml = renderCollageHtml({ mode, tiles });
      fs.writeFileSync(collageHtmlPath, collageHtml, 'utf8');

      captureHtmlToPng({
        browserPath,
        htmlPath: collageHtmlPath,
        outPngPath: collageOutPath,
        width: COLLAGE_VIEWPORT.width,
        height: COLLAGE_VIEWPORT.height,
        dpr: COLLAGE_VIEWPORT.dpr,
        virtualTimeMs: 600,
      });

      const info = readPngDimensions(collageOutPath);
      results.collages[mode] = {
        path: collageOutPath,
        ...info,
      };
    }
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }

  if (!quiet) {
    console.log(`Generated showcase assets in ${outDir}:`);
    console.log(`  logo.svg          : ${(results.logo.bytes / 1024).toFixed(2)} KiB`);
    for (const mode of THEME_MODES) {
      const c = results.collages[mode];
      console.log(
        `  preview-${mode.padEnd(5)}.png : ${c.width}x${c.height} (${(c.bytes / 1024).toFixed(1)} KiB)`,
      );
    }
  }

  return results;
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  buildShowcase();
}
