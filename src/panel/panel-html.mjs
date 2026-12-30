/**
 * Generates the self-contained HTML document (`assets/panel.html`) for the
 * lightweight Four Seasons Composer MCP App control panel.
 *
 * Uses the vendored official `@modelcontextprotocol/ext-apps` browser bundle
 * (`src/panel/vendor/ext-apps.mjs`, MIT license) inline so the panel works
 * strictly under Antigravity's default CSP (`default-src 'none'`) with zero
 * runtime dependencies or network requests.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readPackageVersion } from '../templates/plugin-manifest.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXT_APPS_BUNDLE_PATH = path.join(__dirname, 'vendor', 'ext-apps.mjs');

const REQUIRED_SDK_EXPORTS = [
  'App',
  'applyDocumentTheme',
  'applyHostFonts',
  'applyHostStyleVariables',
];

/**
 * Wrap the vendored ESM `@modelcontextprotocol/ext-apps` bundle into an inline
 * IIFE returning `{ App, applyDocumentTheme, applyHostStyleVariables }`.
 *
 * @param {string} [bundlePath]
 * @returns {string}
 */
export function buildInlineExtAppsRuntime(bundlePath = EXT_APPS_BUNDLE_PATH) {
  const raw = fs.readFileSync(bundlePath, 'utf8').replace(/\r\n/g, '\n').trim();
  const exportMatch = /export\s*\{([^}]+)\}\s*;?\s*$/.exec(raw);
  if (!exportMatch) {
    throw new Error(`Expected trailing export block in ${bundlePath}`);
  }

  const exportMap = new Map();
  for (const part of exportMatch[1].split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const aliasMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(trimmed);
    if (aliasMatch) {
      exportMap.set(aliasMatch[2], aliasMatch[1]);
    } else {
      exportMap.set(trimmed, trimmed);
    }
  }

  for (const name of REQUIRED_SDK_EXPORTS) {
    if (!exportMap.has(name)) {
      throw new Error(`Missing required export "${name}" in ${bundlePath}`);
    }
  }

  const body = raw.slice(0, exportMatch.index).trimEnd();
  const returnEntries = REQUIRED_SDK_EXPORTS.map((name) => `${name}:${exportMap.get(name)}`).join(',');
  const wrapped = `const {${REQUIRED_SDK_EXPORTS.join(',')}}=(()=>{${body}\nreturn {${returnEntries}};})();`;
  return wrapped.replace(/<\/script/gi, '<\\/script');
}

/**
 * Build the self-contained `assets/panel.html` string.
 *
 * @param {{ version?: string }} [options]
 * @returns {string}
 */
export function buildPanelHtml(options = {}) {
  const version = options.version ?? readPackageVersion();
  const sdkRuntime = buildInlineExtAppsRuntime();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Four Seasons Composer</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: var(--color-background-primary, #ffffff);
      --card-bg: var(--color-background-secondary, #f7f8fa);
      --control-bg: var(--color-background-primary, #ffffff);
      --control-hover: var(--color-background-tertiary, #eceef2);
      --fg: var(--color-text-primary, #1b1f24);
      --fg-muted: var(--color-text-secondary, #59636e);
      --fg-faint: var(--color-text-tertiary, #7a828c);
      --border: var(--color-border-primary, rgba(31, 35, 40, 0.14));
      --border-soft: var(--color-border-secondary, rgba(31, 35, 40, 0.08));
      --card-shadow: 0 8px 28px rgba(15, 23, 42, 0.07), 0 1px 3px rgba(15, 23, 42, 0.05);
      --ring: var(--color-ring-primary, #6366f1);
      --font: var(--font-sans, "Inter", "Segoe UI Variable Text", "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif);
      --font-code: var(--font-mono, ui-monospace, "Cascadia Code", "SFMono-Regular", Consolas, monospace);
      --season-accent: #79c0f8;
    }

    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        --bg: var(--color-background-primary, #14161a);
        --card-bg: var(--color-background-secondary, #1b1e25);
        --control-bg: var(--color-background-primary, #14161a);
        --control-hover: var(--color-background-tertiary, #252932);
        --fg: var(--color-text-primary, #eef1f6);
        --fg-muted: var(--color-text-secondary, #9aa4b2);
        --fg-faint: var(--color-text-tertiary, #758091);
        --border: var(--color-border-primary, rgba(255, 255, 255, 0.13));
        --border-soft: var(--color-border-secondary, rgba(255, 255, 255, 0.08));
        --card-shadow: 0 12px 32px rgba(0, 0, 0, 0.34), 0 1px 3px rgba(0, 0, 0, 0.22);
      }
    }

    [data-theme="dark"] {
      --bg: var(--color-background-primary, #14161a);
      --card-bg: var(--color-background-secondary, #1b1e25);
      --control-bg: var(--color-background-primary, #14161a);
      --control-hover: var(--color-background-tertiary, #252932);
      --fg: var(--color-text-primary, #eef1f6);
      --fg-muted: var(--color-text-secondary, #9aa4b2);
      --fg-faint: var(--color-text-tertiary, #758091);
      --border: var(--color-border-primary, rgba(255, 255, 255, 0.13));
      --border-soft: var(--color-border-secondary, rgba(255, 255, 255, 0.08));
      --card-shadow: 0 12px 32px rgba(0, 0, 0, 0.34), 0 1px 3px rgba(0, 0, 0, 0.22);
    }

    [data-season="spring"] { --season-accent: #ec78a6; }
    [data-season="summer"] { --season-accent: #36bda3; }
    [data-season="autumn"] { --season-accent: #e5873c; }
    [data-season="winter"] { --season-accent: #63b0f5; }

    * { box-sizing: border-box; }

    html {
      margin: 0;
      padding: 0;
      height: 100%;
    }

    body {
      margin: 0;
      padding: clamp(12px, 3.5vw, 28px);
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--font);
      font-size: 13.5px;
      font-weight: 400;
      line-height: 1.5;
      letter-spacing: -0.006em;
      font-optical-sizing: auto;
      font-feature-settings: "cv02", "cv03", "cv04", "cv11";
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    .panel {
      margin: auto;
      width: 100%;
      max-width: 480px;
      container-type: inline-size;
      container-name: panel;
      padding: clamp(16px, 4vw, 22px);
      border-radius: 14px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      box-shadow: var(--card-shadow);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 10px;
    }

    .title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .accent-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: var(--season-accent);
      flex: 0 0 auto;
    }

    .title {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.3;
      letter-spacing: -0.018em;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 500;
      line-height: 1.25;
      letter-spacing: 0.005em;
      font-variant-numeric: tabular-nums;
      background: var(--control-bg);
      border: 1px solid var(--border);
      color: var(--fg);
      white-space: nowrap;
    }

    .meta {
      margin: -10px 0 0;
      font-size: 12px;
      line-height: 1.45;
      font-variant-numeric: tabular-nums;
      color: var(--fg-muted);
    }

    .group {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .group.dimmed {
      opacity: 0.56;
    }

    .group-label {
      font-size: 11px;
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: 0.055em;
      text-transform: uppercase;
      color: var(--fg-muted);
    }

    .seg {
      display: grid;
      gap: 6px;
    }

    /* Season: Auto spans top + 2x2 seasons on narrow panes; Auto + 4x1 on medium; 5x1 on wide */
    .seg-season {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .seg-season .btn-auto {
      grid-column: 1 / -1;
    }

    @container panel (min-width: 330px) {
      .seg-season {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    @container panel (min-width: 420px) {
      .seg-season {
        grid-template-columns: repeat(5, minmax(0, 1fr));
      }
      .seg-season .btn-auto {
        grid-column: auto;
      }
    }

    /* Calendar: stacked on narrow panes, 3 equal columns on medium/wide */
    .seg-calendar {
      grid-template-columns: minmax(0, 1fr);
    }

    @container panel (min-width: 340px) {
      .seg-calendar {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    /* Hemisphere: always 2 equal columns */
    .seg-hemisphere {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--control-bg);
      color: var(--fg);
      border-radius: 9px;
      padding: 7px 8px;
      min-height: 34px;
      width: 100%;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 500;
      line-height: 1.25;
      letter-spacing: -0.005em;
      white-space: nowrap;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: background 120ms ease, border-color 120ms ease, transform 80ms ease;
    }

    .btn:hover:not(:disabled) {
      background: var(--control-hover);
    }

    .btn:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 1px;
    }

    .btn:disabled {
      cursor: progress;
      opacity: 0.65;
    }

    .btn[aria-pressed="true"] {
      border-color: var(--season-accent);
      background: color-mix(in srgb, var(--season-accent) 16%, var(--control-bg));
      font-weight: 600;
    }

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex: 0 0 auto;
    }

    .dot-spring { background: #ec78a6; }
    .dot-summer { background: #36bda3; }
    .dot-autumn { background: #e5873c; }
    .dot-winter { background: #63b0f5; }

    .footer {
      padding-top: 10px;
      border-top: 1px solid var(--border-soft);
      font-size: 12px;
      line-height: 1.5;
      color: var(--fg-muted);
      text-wrap: pretty;
      min-height: 24px;
    }

    .footer.error {
      color: var(--color-text-danger, #e5484d);
    }

    @media (prefers-reduced-motion: reduce) {
      .btn { transition: none; }
    }
  </style>
</head>
<body data-season="winter">
  <main class="panel" aria-label="Four Seasons Composer Control Panel">
    <header class="header">
      <div class="title-wrap">
        <span class="accent-dot" aria-hidden="true"></span>
        <h1 class="title">Four Seasons</h1>
      </div>
      <span id="status-badge" class="badge">Loading...</span>
    </header>
    <p id="meta-line" class="meta">Reading current season state...</p>

    <section class="group" aria-label="Season">
      <span class="group-label">Season</span>
      <div class="seg seg-season" role="group" aria-label="Season selection">
        <button type="button" class="btn btn-auto" data-key="override" data-val="auto" aria-pressed="false">Auto</button>
        <button type="button" class="btn" data-key="override" data-val="spring" aria-pressed="false"><span class="dot dot-spring" aria-hidden="true"></span>Spring</button>
        <button type="button" class="btn" data-key="override" data-val="summer" aria-pressed="false"><span class="dot dot-summer" aria-hidden="true"></span>Summer</button>
        <button type="button" class="btn" data-key="override" data-val="autumn" aria-pressed="false"><span class="dot dot-autumn" aria-hidden="true"></span>Autumn</button>
        <button type="button" class="btn" data-key="override" data-val="winter" aria-pressed="false"><span class="dot dot-winter" aria-hidden="true"></span>Winter</button>
      </div>
    </section>

    <section id="calendar-group" class="group" aria-label="Auto Calendar">
      <span class="group-label">Calendar</span>
      <div class="seg seg-calendar" role="group" aria-label="Calendar rule">
        <button type="button" class="btn" data-key="calendar" data-val="meteorological" aria-pressed="false">Meteorological</button>
        <button type="button" class="btn" data-key="calendar" data-val="solar-terms" aria-pressed="false">24 Solar Terms</button>
        <button type="button" class="btn" data-key="calendar" data-val="astronomical" aria-pressed="false">Astronomical</button>
      </div>
    </section>

    <section id="hemisphere-group" class="group" aria-label="Hemisphere">
      <span class="group-label">Hemisphere</span>
      <div class="seg seg-hemisphere" role="group" aria-label="Hemisphere">
        <button type="button" class="btn" data-key="hemisphere" data-val="north" aria-pressed="false">North</button>
        <button type="button" class="btn" data-key="hemisphere" data-val="south" aria-pressed="false">South</button>
      </div>
    </section>

    <footer id="feedback" class="footer" role="status" aria-live="polite">
      Click any option to update Four Seasons (Auto).
    </footer>
  </main>

  <script type="module">
    ${sdkRuntime}

    const SEASON_TITLES = {
      spring: 'Spring',
      summer: 'Summer',
      autumn: 'Autumn',
      winter: 'Winter',
    };

    const badgeEl = document.getElementById('status-badge');
    const metaEl = document.getElementById('meta-line');
    const feedbackEl = document.getElementById('feedback');
    const calendarGroupEl = document.getElementById('calendar-group');
    const hemisphereGroupEl = document.getElementById('hemisphere-group');
    const buttons = Array.from(document.querySelectorAll('button[data-key]'));

    let currentState = null;
    let busy = false;
    let connected = false;

    function setFeedback(text, isError = false) {
      feedbackEl.textContent = text;
      feedbackEl.classList.toggle('error', Boolean(isError));
    }

    function setBusy(nextBusy) {
      busy = nextBusy;
      for (const btn of buttons) {
        btn.disabled = nextBusy;
      }
    }

    function render(data, note) {
      if (!data || !data.config || !data.resolved) return;
      currentState = data;

      const season = data.resolved.season;
      const seasonTitle = SEASON_TITLES[season] || season;
      const isAuto = data.config.override === 'auto';

      document.body.dataset.season = season;
      badgeEl.textContent = isAuto ? seasonTitle + ' (Auto)' : seasonTitle + ' (Pinned)';

      const term = data.resolved.solarTerm?.name ? ' · ' + data.resolved.solarTerm.name : '';
      metaEl.textContent = (data.resolved.dateIso || '') + term;

      calendarGroupEl.classList.toggle('dimmed', !isAuto);
      hemisphereGroupEl.classList.toggle('dimmed', !isAuto);

      for (const btn of buttons) {
        const key = btn.dataset.key;
        const val = btn.dataset.val;
        const active = data.config[key] === val;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }

      if (note) {
        setFeedback(note, false);
      } else {
        setFeedback('Applies to Four Seasons (Auto). Re-click Apply in Themes if colors do not refresh.');
      }
    }

    function applyHostContext(ctx) {
      if (!ctx) return;
      if (ctx.theme) applyDocumentTheme(ctx.theme);
      if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
      if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    }

    const app = new App({ name: 'Four Seasons', version: ${JSON.stringify(version)} }, {});

    app.ontoolinput = () => {
      if (!currentState) {
        badgeEl.textContent = 'Syncing...';
      }
    };

    app.ontoolresult = (result) => {
      if (result?.isError) {
        const msg = result.content?.[0]?.text || 'Failed to load season status.';
        setFeedback(msg, true);
        return;
      }
      if (result?.structuredContent) {
        render(result.structuredContent);
      }
    };

    app.onhostcontextchanged = (ctx) => {
      applyHostContext(ctx);
    };

    async function updateSetting(key, val) {
      if (busy) return;
      if (currentState?.config?.[key] === val) return;
      if (!connected) {
        setFeedback('Not connected to Antigravity host.', true);
        return;
      }

      setBusy(true);
      setFeedback('Updating...');
      try {
        const result = await app.callServerTool({
          name: 'update_season_settings',
          arguments: { [key]: val },
        });
        if (result?.isError) {
          const errText = result.content?.[0]?.text || 'Failed to update settings.';
          setFeedback(errText, true);
          return;
        }
        if (result?.structuredContent) {
          const nextSeason = SEASON_TITLES[result.structuredContent.resolved?.season] || '';
          const note = result.structuredContent.changed
            ? 'Updated Four Seasons (Auto) to ' + nextSeason + '. Re-click Apply in Themes if needed.'
            : 'Saved. Active season: ' + nextSeason + '.';
          render(result.structuredContent, note);
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Update failed.', true);
      } finally {
        setBusy(false);
      }
    }

    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        updateSetting(btn.dataset.key, btn.dataset.val);
      });
    }

    try {
      await app.connect();
      connected = true;
      applyHostContext(app.getHostContext());
    } catch {
      badgeEl.textContent = 'Standalone';
      metaEl.textContent = 'Open inside Antigravity Desktop to control seasons.';
      setFeedback('Waiting for Antigravity host connection.');
    }
  </script>
</body>
</html>
`;
}
