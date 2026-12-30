#!/usr/bin/env node
/**
 * Builds the self-contained interactive visual verification harness at `preview/index.html`.
 *
 * Faithfully simulates Antigravity Desktop's rendering pipeline:
 * - Renders all SVGs via `<img src="data:image/svg+xml;charset=utf-8,...">` (matching secure image mode).
 * - Home view: `wallpapers.home` (`object-fit: cover`) with exact vertical fade mask
 *   (0-12%: 100%, 35%: 60%, 55%: 25%, 72%: 7%, 85-100%: 0%), `homeGlow`, frosted greeting pill, and Home composer.
 * - Chat view: `wallpapers.chat` (`object-fit: cover`, opacity 0.4) + `wallpapers.chatColumn` (`object-fit: fill`)
 *   anchored to reading column + 3rem gutters, Strong Contrast 55% background veil + `*Strong` tokens,
 *   unboxed assistant prose, translucent fenced code block with Prism syntax tokens, user bubble, and bottom composer.
 * - Theme card thumbnail preview (`logo.svg`, Home & ChatColumn thumbnails).
 * - Live diagnostics panel reporting every `<img>`'s `complete`, `naturalWidth`, `naturalHeight`, and rendered size.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { DIST_DIR, REPO_ROOT, buildPlugin } from './build.mjs';
import { SEASON_IDS, SEASON_META, THEME_MODES } from '../src/palettes/seasons.mjs';

export const PREVIEW_DIR = path.join(REPO_ROOT, 'preview');
export const PREVIEW_HTML_PATH = path.join(PREVIEW_DIR, 'index.html');

function safeJsonForHtmlScript(obj) {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function collectBundlePayload(bundleDir) {
  if (!fs.existsSync(path.join(bundleDir, 'plugin.json'))) {
    buildPlugin({ outDir: bundleDir, quiet: true });
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(bundleDir, 'plugin.json'), 'utf8'));
  const themes = {};
  const assets = {};

  const themesDir = path.join(bundleDir, 'themes');
  for (const file of fs.readdirSync(themesDir).filter((f) => f.endsWith('.json')).sort()) {
    const parsed = JSON.parse(fs.readFileSync(path.join(themesDir, file), 'utf8'));
    themes[parsed.id] = parsed;
  }

  const assetsDir = path.join(bundleDir, 'assets');
  for (const file of fs.readdirSync(assetsDir).filter((f) => f.endsWith('.svg')).sort()) {
    const svgText = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    assets[`assets/${file}`] = {
      svg: svgText,
      bytes: Buffer.byteLength(svgText, 'utf8'),
    };
  }

  return {
    manifest,
    seasonMeta: SEASON_META,
    seasonIds: SEASON_IDS,
    modes: THEME_MODES,
    themes,
    assets,
  };
}

function renderPreviewHtml(payload) {
  const embeddedJson = safeJsonForHtmlScript(payload);
  const manifestName = escapeHtml(payload.manifest?.name ?? 'agy-seasons');
  const manifestVersion = escapeHtml(payload.manifest?.version ?? '0.0.0');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Four Seasons Composer — Antigravity Desktop Preview Harness</title>
  <style>
    :root {
      --bg: #161219;
      --fg: #f5eaf0;
      --primary: #f08bb2;
      --primary-fg: #1b0d14;
      --code-fg: #f6a8c6;
      --sidebar: #1c1620e8;
      --card: #211a25d9;
      --home-glow: #f48fb140;
      --border: #f4a7c62e;
      --card-border: #f4a7c65c;
      --link: #f7a5c8;
      --success: #7ee0a8;
      --warning: #f7ca76;
      --error: #ff8da1;
      --col-width: 780px;
      --veil-opacity: 0;
      --code-bg: rgba(128, 128, 128, 0.08);
      --syn-comment: #b399a8;
      --syn-keyword: #f08bb2;
      --syn-function: #9cc8ff;
      --syn-string: #9ae6b4;
      --syn-number: #f9c784;
      --syn-property: #f5a9cb;
      --syn-operator: #e8b4cb;
      --syn-punctuation: #ccb6c3;
      --syn-className: #fbd38d;
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0c0d11;
      color: #e6e8ef;
      min-height: 100vh;
    }

    /* Top Control Toolbar */
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 100;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 14px;
      padding: 10px 16px;
      background: rgba(16, 18, 24, 0.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 12px;
    }

    .toolbar-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 13px;
      color: #ffffff;
      margin-right: 6px;
    }

    .toolbar-brand img {
      width: 24px;
      height: 24px;
      display: block;
    }

    .ctrl-group {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 8px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.09);
    }

    .ctrl-group label {
      color: #a6aec2;
      font-weight: 600;
      white-space: nowrap;
    }

    .toolbar select,
    .toolbar input[type="date"] {
      background: #1a1e28;
      color: #eef2fa;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 12px;
      outline: none;
    }

    .btn-seg {
      display: inline-flex;
      border-radius: 6px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.14);
    }

    .btn-seg button {
      background: #1a1e28;
      color: #c7cee0;
      border: none;
      padding: 4px 9px;
      font-size: 12px;
      cursor: pointer;
    }

    .btn-seg button + button {
      border-left: 1px solid rgba(255, 255, 255, 0.12);
    }

    .btn-seg button.active {
      background: #3b82f6;
      color: #ffffff;
      font-weight: 600;
    }

    .toggle-label {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      color: #dfe5f2;
      user-select: none;
    }

    .auto-badge {
      padding: 3px 8px;
      border-radius: 999px;
      background: rgba(59, 130, 246, 0.18);
      border: 1px solid rgba(96, 165, 250, 0.4);
      color: #bfdbfe;
      font-size: 11px;
      font-weight: 600;
    }

    /* Main Stage */
    .stage {
      padding: 16px;
      display: grid;
      gap: 16px;
    }

    .views-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
    }

    .views-grid.view-split {
      grid-template-columns: minmax(0, 1fr);
    }

    .views-grid.view-home .surface-chat-wrap {
      display: none;
    }

    .views-grid.view-chat .surface-home-wrap {
      display: none;
    }

    .surface-frame {
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
      background: var(--bg);
      color: var(--fg);
    }

    .surface-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 14px;
      background: rgba(0, 0, 0, 0.32);
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      color: var(--fg);
    }

    .surface-header code {
      color: var(--code-fg);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
    }

    /* ================= HOME SURFACE ================= */
    .home-viewport {
      position: relative;
      width: 100%;
      height: 620px;
      background: var(--bg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 36px 24px;
    }

    .home-wallpaper {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      pointer-events: none;
      -webkit-mask-image: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 1) 0%,
        rgba(0, 0, 0, 1) 12%,
        rgba(0, 0, 0, 0.6) 35%,
        rgba(0, 0, 0, 0.25) 55%,
        rgba(0, 0, 0, 0.07) 72%,
        rgba(0, 0, 0, 0) 85%,
        rgba(0, 0, 0, 0) 100%
      );
      mask-image: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 1) 0%,
        rgba(0, 0, 0, 1) 12%,
        rgba(0, 0, 0, 0.6) 35%,
        rgba(0, 0, 0, 0.25) 55%,
        rgba(0, 0, 0, 0.07) 72%,
        rgba(0, 0, 0, 0) 85%,
        rgba(0, 0, 0, 0) 100%
      );
    }

    .home-glow {
      position: absolute;
      width: min(860px, 90%);
      height: 360px;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -46%);
      border-radius: 50%;
      background: radial-gradient(ellipse at center, var(--home-glow) 0%, transparent 72%);
      filter: blur(18px);
      pointer-events: none;
    }

    .home-content {
      position: relative;
      z-index: 2;
      width: min(740px, 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
    }

    .greeting-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 10px 22px;
      border-radius: 999px;
      background: var(--card);
      border: 1px solid var(--card-border);
      backdrop-filter: blur(16px);
      color: var(--fg);
      font-size: 19px;
      font-weight: 600;
      letter-spacing: -0.01em;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
    }

    .greeting-pill .season-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--primary);
      box-shadow: 0 0 12px var(--primary);
    }

    /* Shared Composer Card */
    .composer-card {
      width: 100%;
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 18px;
      padding: 14px 16px 12px;
      backdrop-filter: blur(14px);
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.22);
      color: var(--fg);
    }

    .composer-input-mock {
      min-height: 54px;
      font-size: 14px;
      line-height: 1.55;
      color: var(--fg);
      opacity: 0.92;
      margin-bottom: 10px;
    }

    .composer-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .composer-chips {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .chip {
      font-size: 11.5px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      color: var(--fg);
      opacity: 0.85;
    }

    .send-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--primary);
      color: var(--primary-fg);
      border: none;
      border-radius: 10px;
      padding: 7px 14px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }

    .home-prompts {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: center;
    }

    .home-prompt-chip {
      padding: 7px 13px;
      border-radius: 12px;
      background: var(--card);
      border: 1px solid var(--border);
      color: var(--fg);
      font-size: 12px;
      backdrop-filter: blur(10px);
    }

    /* ================= CHAT SURFACE ================= */
    .chat-shell {
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      height: 760px;
      background: var(--bg);
      color: var(--fg);
    }

    @media (max-width: 900px) {
      .chat-shell {
        grid-template-columns: 1fr;
      }
      .chat-sidebar {
        display: none !important;
      }
    }

    .chat-sidebar {
      background: var(--sidebar);
      border-right: 1px solid var(--border);
      padding: 14px 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      font-size: 12.5px;
    }

    .sidebar-title {
      font-weight: 700;
      font-size: 13px;
      color: var(--fg);
      padding: 4px 6px;
    }

    .sidebar-item {
      padding: 8px 10px;
      border-radius: 9px;
      color: var(--fg);
      opacity: 0.84;
      border: 1px solid transparent;
    }

    .sidebar-item.active {
      background: var(--card);
      border-color: var(--card-border);
      opacity: 1;
      font-weight: 600;
    }

    .chat-pane {
      position: relative;
      overflow: hidden;
      background: var(--bg);
      display: flex;
      justify-content: center;
    }

    /* Layer 1: wallpapers.chat (object-cover, opacity 0.4) */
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

    /* Layer 2: Reading Column + 3rem gutters on each side; chatColumn SVG uses object-fill! */
    .chat-column-shell {
      position: relative;
      width: calc(var(--col-width) + 6rem);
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

    /* Layer 3: Strong contrast 55% background veil over chat wallpaper stack */
    .strong-contrast-veil {
      position: absolute;
      inset: 0;
      background: var(--bg);
      opacity: var(--veil-opacity);
      pointer-events: none;
      z-index: 3;
      transition: opacity 0.15s ease;
    }

    /* Layer 4: Unboxed assistant prose + user card + bottom composer inside 3rem gutters */
    .chat-column-content {
      position: relative;
      z-index: 4;
      height: 100%;
      padding: 20px 3rem 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      overflow: hidden;
    }

    .chat-messages {
      display: flex;
      flex-direction: column;
      gap: 16px;
      overflow-y: auto;
      padding-right: 4px;
    }

    .user-bubble {
      align-self: flex-end;
      max-width: 84%;
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 14px;
      padding: 11px 14px;
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--fg);
      backdrop-filter: blur(10px);
    }

    .assistant-prose {
      font-size: 13.5px;
      line-height: 1.65;
      color: var(--fg);
    }

    .assistant-prose p {
      margin: 0 0 10px;
    }

    .assistant-prose a {
      color: var(--link);
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    .assistant-prose code.inline-code {
      color: var(--code-fg);
      background: var(--code-bg);
      padding: 1px 6px;
      border-radius: 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
    }

    .status-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin: 8px 0 12px;
      font-size: 12px;
      font-weight: 600;
    }

    .badge-success { color: var(--success); }
    .badge-warning { color: var(--warning); }
    .badge-error { color: var(--error); }

    .code-block {
      margin: 6px 0 0;
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--code-bg);
      border: 1px solid var(--border);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.55;
      overflow-x: auto;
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

    .chat-composer-dock {
      flex-shrink: 0;
      padding-top: 6px;
    }

    /* ================= LOWER DECK: THEME CARD + DIAGNOSTICS ================= */
    .lower-deck {
      display: grid;
      grid-template-columns: 360px minmax(0, 1fr);
      gap: 16px;
    }

    @media (max-width: 1000px) {
      .lower-deck {
        grid-template-columns: 1fr;
      }
    }

    .panel-box {
      background: #141720;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 14px;
    }

    .panel-box h3 {
      margin: 0 0 10px;
      font-size: 13px;
      font-weight: 700;
      color: #f3f5fa;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    /* Theme Card Mockup */
    .theme-card {
      background: var(--bg);
      color: var(--fg);
      border: 1px solid var(--card-border);
      border-radius: 12px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .theme-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .theme-card-id {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .theme-card-logo {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: block;
      background: rgba(128, 128, 128, 0.08);
    }

    .theme-card-title {
      font-size: 13px;
      font-weight: 700;
    }

    .theme-card-sub {
      font-size: 11px;
      opacity: 0.78;
    }

    .thumb-pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .thumb-box {
      position: relative;
      height: 92px;
      border-radius: 8px;
      overflow: hidden;
      background: var(--bg);
      border: 1px solid var(--border);
    }

    .thumb-box img.thumb-home {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .thumb-box img.thumb-col {
      width: 100%;
      height: 100%;
      object-fit: fill;
      display: block;
    }

    .thumb-caption {
      position: absolute;
      left: 6px;
      top: 5px;
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--card);
      color: var(--fg);
      border: 1px solid var(--border);
    }

    .swatch-strip {
      display: flex;
      gap: 6px;
      align-items: center;
    }

    .swatch {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    /* Diagnostics Table */
    .diag-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .diag-table th,
    .diag-table td {
      padding: 6px 8px;
      text-align: left;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .diag-table th {
      color: #9ba5bc;
      font-weight: 600;
    }

    .diag-ok {
      color: #6ee7b7;
      font-weight: 700;
    }

    .diag-warn {
      color: #fcd34d;
      font-weight: 700;
    }

    .diag-bad {
      color: #fca5a5;
      font-weight: 700;
    }

    .wcag-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
      font-size: 11.5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .wcag-pill {
      padding: 4px 8px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="toolbar-brand">
      <img id="img-toolbar-logo" alt="agy-seasons logo" />
      <span>Four Seasons Composer</span>
    </div>

    <div class="ctrl-group">
      <label for="sel-season">Season</label>
      <select id="sel-season">
        <option value="spring">Spring</option>
        <option value="summer">Summer</option>
        <option value="autumn">Autumn</option>
        <option value="winter">Winter</option>
        <option value="auto">Auto (Follow Date)</option>
      </select>
    </div>

    <div class="ctrl-group" id="auto-controls">
      <label for="inp-date">Date</label>
      <input id="inp-date" type="date" value="2026-04-12" />
      <select id="sel-calendar" title="Seasonal calendar">
        <option value="meteorological">Meteorological</option>
        <option value="solar-terms">24 Solar Terms</option>
        <option value="astronomical">Astronomical</option>
      </select>
      <select id="sel-hemisphere" title="Hemisphere">
        <option value="north">Northern Hemisphere</option>
        <option value="south">Southern Hemisphere</option>
      </select>
    </div>

    <div class="ctrl-group">
      <label>Mode</label>
      <div class="btn-seg" id="seg-mode">
        <button type="button" data-mode="dark" class="active">Dark</button>
        <button type="button" data-mode="light">Light</button>
      </div>
    </div>

    <div class="ctrl-group">
      <label>View</label>
      <div class="btn-seg" id="seg-view">
        <button type="button" data-view="split" class="active">Split</button>
        <button type="button" data-view="chat">Chat</button>
        <button type="button" data-view="home">Home</button>
      </div>
    </div>

    <div class="ctrl-group">
      <label>Col Width</label>
      <div class="btn-seg" id="seg-width">
        <button type="button" data-width="420">420px</button>
        <button type="button" data-width="780" class="active">780px</button>
        <button type="button" data-width="1180">1180px</button>
      </div>
    </div>

    <div class="ctrl-group">
      <label class="toggle-label">
        <input id="chk-strong" type="checkbox" />
        Strong Contrast (55% veil)
      </label>
    </div>

    <div class="ctrl-group">
      <label class="toggle-label">
        <input id="chk-reduced-motion" type="checkbox" />
        Reduced Motion
      </label>
    </div>

    <span class="auto-badge" id="resolved-badge">Resolved: spring (dark)</span>
  </header>

  <main class="stage">
    <section class="views-grid view-split" id="views-grid">
      <!-- HOME VIEW SIMULATION -->
      <article class="surface-frame surface-home-wrap">
        <div class="surface-header">
          <span><strong>Antigravity Home View</strong> — vertical fade mask (0–12%:100%, 35%:60%, 55%:25%, 72%:7%, 85–100%:0%) + <code>homeGlow</code></span>
          <code id="home-asset-label">assets/spring-home-dark.svg</code>
        </div>
        <div class="home-viewport">
          <img id="img-home" class="home-wallpaper" alt="Home wallpaper" />
          <div class="home-glow"></div>
          <div class="home-content">
            <div class="greeting-pill">
              <span class="season-dot"></span>
              <span id="home-greeting-text">Good afternoon</span>
            </div>
            <div class="composer-card">
              <div class="composer-input-mock" id="home-composer-placeholder">
                Send a message in Antigravity Desktop to preview the seasonal colors and gentle animations around the input box...
              </div>
              <div class="composer-footer">
                <div class="composer-chips">
                  <span class="chip">+ Attach</span>
                  <span class="chip">Planning</span>
                  <span class="chip" id="home-season-chip">Four Seasons: Spring</span>
                </div>
                <button type="button" class="send-btn">Send ↵</button>
              </div>
            </div>
            <div class="home-prompts">
              <span class="home-prompt-chip">Switch the input box theme to winter</span>
              <span class="home-prompt-chip">Use the 24 solar terms calendar for automatic seasons</span>
              <span class="home-prompt-chip">Show my current season theme status</span>
            </div>
          </div>
        </div>
      </article>

      <!-- CHAT VIEW SIMULATION -->
      <article class="surface-frame surface-chat-wrap">
        <div class="surface-header">
          <span><strong>Antigravity Chat View</strong> — <code>wallpapers.chat</code> (<code>object-cover</code>, 0.4) + <code>wallpapers.chatColumn</code> (<code>object-fill</code>, reading col + <code>3rem</code> gutters)</span>
          <code id="chat-asset-label">assets/spring-composer-dark.svg</code>
        </div>
        <div class="chat-shell">
          <aside class="chat-sidebar">
            <div class="sidebar-title">Conversations</div>
            <div class="sidebar-item active" id="sidebar-active-item">Seasonal theme preview</div>
            <div class="sidebar-item">24 solar terms calendar</div>
            <div class="sidebar-item">Contrast &amp; readability check</div>
            <div class="sidebar-item">Auto season sync check</div>
          </aside>
          <div class="chat-pane">
            <img id="img-chat" class="chat-bg-wallpaper" alt="Chat background wallpaper" />
            <div class="chat-column-shell" id="chat-column-shell">
              <img id="img-chat-column" class="chat-column-wallpaper" alt="Chat column composer wallpaper" />
              <div class="strong-contrast-veil"></div>
              <div class="chat-column-content">
                <div class="chat-messages">
                  <div class="user-bubble">
                    Can you check how the <strong id="user-season-mention">Spring</strong> theme looks at this column width, including the input box edges and code block readability?
                  </div>
                  <div class="assistant-prose">
                    <p>
                      Loaded <code class="inline-code" id="prose-theme-id">season-spring-dark</code>. Assistant text renders directly on the background with clean <code class="inline-code">3rem</code> side margins. You can switch themes anytime from <a href="#theme-card-panel">Four Seasons Composer</a>.
                    </p>
                    <div class="status-row">
                      <span class="badge-success">✓ WCAG AA 4.5:1+</span>
                      <span class="badge-warning">⚠ Reduced-Motion Ready</span>
                      <span class="badge-error">✕ Zero &lt;script&gt; / External URLs</span>
                    </div>
                    <pre class="code-block"><span class="tok-comment">// Zero-dep solar longitude season resolver</span>
<span class="tok-keyword">export</span> <span class="tok-keyword">function</span> <span class="tok-function">resolveSeason</span><span class="tok-punctuation">(</span>date<span class="tok-punctuation">,</span> calendar <span class="tok-operator">=</span> <span class="tok-string">'solar-terms'</span><span class="tok-punctuation">)</span> <span class="tok-punctuation">{</span>
  <span class="tok-keyword">const</span> lon <span class="tok-operator">=</span> <span class="tok-className">SolarMath</span><span class="tok-punctuation">.</span><span class="tok-property">longitude</span><span class="tok-punctuation">(</span>date<span class="tok-punctuation">)</span><span class="tok-punctuation">;</span>
  <span class="tok-keyword">return</span> lon <span class="tok-operator">&gt;=</span> <span class="tok-number">315</span> <span class="tok-operator">||</span> lon <span class="tok-operator">&lt;</span> <span class="tok-number">45</span> <span class="tok-operator">?</span> <span class="tok-string">'spring'</span> <span class="tok-operator">:</span> <span class="tok-string">'other'</span><span class="tok-punctuation">;</span>
<span class="tok-punctuation">}</span></pre>
                  </div>
                </div>

                <!-- BOTTOM-DOCKED COMPOSER -->
                <div class="chat-composer-dock">
                  <div class="composer-card">
                    <div class="composer-input-mock">
                      Type your next message here to check the seasonal edges, soft glow, and gentle movement around the input box...
                    </div>
                    <div class="composer-footer">
                      <div class="composer-chips">
                        <span class="chip">+ Files</span>
                        <span class="chip">Fast</span>
                        <span class="chip" id="chat-col-chip">Column: 780px (+3rem gutters)</span>
                      </div>
                      <button type="button" class="send-btn">Send ↵</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>

    <!-- THEME CARD PREVIEW + LIVE DIAGNOSTICS -->
    <section class="lower-deck">
      <div class="panel-box" id="theme-card-panel">
        <h3>
          <span>Theme Card Thumbnail Preview</span>
          <span id="card-mode-tag" style="font-size:11px;color:#9ba5bc;">dark</span>
        </h3>
        <div class="theme-card">
          <div class="theme-card-top">
            <div class="theme-card-id">
              <img id="img-logo" class="theme-card-logo" alt="Plugin logo" />
              <div>
                <div class="theme-card-title" id="card-label">Four Seasons: Spring</div>
                <div class="theme-card-sub" id="card-sub">${manifestName} · v${manifestVersion}</div>
              </div>
            </div>
            <button type="button" class="send-btn" style="padding:5px 11px;font-size:11.5px;">Apply</button>
          </div>
          <div class="thumb-pair">
            <div class="thumb-box">
              <img id="img-thumb-home" class="thumb-home" alt="Home thumbnail" />
              <span class="thumb-caption">Home</span>
            </div>
            <div class="thumb-box">
              <img id="img-thumb-chat-col" class="thumb-col" alt="ChatColumn thumbnail" />
              <span class="thumb-caption">ChatColumn</span>
            </div>
          </div>
          <div class="swatch-strip" id="swatch-strip"></div>
        </div>
      </div>

      <div class="panel-box">
        <h3>
          <span>Live &lt;img&gt; &amp; WCAG Diagnostics</span>
          <span id="diag-status-summary" class="diag-ok">Checking…</span>
        </h3>
        <table class="diag-table" id="diagnostics-table">
          <thead>
            <tr>
              <th>Element</th>
              <th>Asset</th>
              <th>Size</th>
              <th>complete</th>
              <th>naturalW × naturalH</th>
              <th>renderedW × renderedH</th>
            </tr>
          </thead>
          <tbody id="diagnostics-tbody"></tbody>
        </table>
        <div class="wcag-grid" id="wcag-grid"></div>
      </div>
    </section>
  </main>

  <script type="application/json" id="bundle-data">${embeddedJson}</script>
  <script>
    (function () {
      const DATA = JSON.parse(document.getElementById('bundle-data').textContent);
      const OPPOSITE = { spring: 'autumn', summer: 'winter', autumn: 'spring', winter: 'summer' };
      const GREETINGS = {
        spring: 'Good afternoon',
        summer: 'Good evening',
        autumn: 'Good afternoon',
        winter: 'Good evening',
      };

      const state = {
        seasonSelection: 'spring',
        mode: 'dark',
        view: 'split',
        colWidth: 780,
        strongContrast: false,
        reducedMotion: false,
        date: '2026-04-12',
        calendar: 'meteorological',
        hemisphere: 'north',
      };

      function normDeg(d) {
        const m = d % 360;
        return m < 0 ? m + 360 : m;
      }

      function solarLongitude(dateObj) {
        const jd = dateObj.getTime() / 86400000 + 2440587.5;
        const n = jd - 2451545.0;
        const L = normDeg(280.460 + 0.9856474 * n);
        const g = normDeg(357.528 + 0.9856003 * n);
        const gr = (g * Math.PI) / 180;
        return normDeg(L + 1.915 * Math.sin(gr) + 0.020 * Math.sin(2 * gr));
      }

      function resolveAutoSeason() {
        const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(state.date || '');
        const now = new Date();
        const year = match ? Number(match[1]) : now.getFullYear();
        const month = match ? Number(match[2]) : now.getMonth() + 1;
        const day = match ? Number(match[3]) : now.getDate();
        const instant =
          state.calendar === 'solar-terms'
            ? new Date(Date.UTC(year, month - 1, day, 15, 59, 59))
            : new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
        const lon = Number(solarLongitude(instant).toFixed(2));
        let north;
        if (state.calendar === 'solar-terms') {
          if (lon >= 315 || lon < 45) north = 'spring';
          else if (lon >= 45 && lon < 135) north = 'summer';
          else if (lon >= 135 && lon < 225) north = 'autumn';
          else north = 'winter';
        } else if (state.calendar === 'astronomical') {
          if (lon < 90) north = 'spring';
          else if (lon < 180) north = 'summer';
          else if (lon < 270) north = 'autumn';
          else north = 'winter';
        } else {
          if (month >= 3 && month <= 5) north = 'spring';
          else if (month >= 6 && month <= 8) north = 'summer';
          else if (month >= 9 && month <= 11) north = 'autumn';
          else north = 'winter';
        }
        const season = state.hemisphere === 'south' ? OPPOSITE[north] : north;
        return { season, lon };
      }

      function svgToDataUri(svgText, freezeMotion) {
        let content = svgText;
        if (freezeMotion) {
          const freezeCss = '<style>*, *::before, *::after { animation: none !important; transition: none !important; }</style>';
          const idx = content.lastIndexOf('</svg>');
          if (idx !== -1) {
            content = content.slice(0, idx) + freezeCss + content.slice(idx);
          }
        }
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(content);
      }

      function parseHex(hex) {
        if (!hex || typeof hex !== 'string') return { r: 0, g: 0, b: 0, a: 1 };
        const raw = hex.replace('#', '');
        if (raw.length === 6) {
          return {
            r: parseInt(raw.slice(0, 2), 16),
            g: parseInt(raw.slice(2, 4), 16),
            b: parseInt(raw.slice(4, 6), 16),
            a: 1,
          };
        }
        if (raw.length === 8) {
          return {
            r: parseInt(raw.slice(0, 2), 16),
            g: parseInt(raw.slice(2, 4), 16),
            b: parseInt(raw.slice(4, 6), 16),
            a: parseInt(raw.slice(6, 8), 16) / 255,
          };
        }
        return { r: 0, g: 0, b: 0, a: 1 };
      }

      function compOver(fg, bg) {
        const a = fg.a;
        return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
      }

      function lum(c) {
        const lin = (v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      }

      function ratio(c1, c2) {
        const l1 = lum(c1);
        const l2 = lum(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }

      const trackedImages = [
        { id: 'img-home', label: 'Home wallpaper' },
        { id: 'img-chat', label: 'Chat bg' },
        { id: 'img-chat-column', label: 'ChatColumn' },
        { id: 'img-logo', label: 'Plugin logo' },
        { id: 'img-thumb-home', label: 'Thumb Home' },
        { id: 'img-thumb-chat-col', label: 'Thumb ChatCol' },
      ];

      function updateDiagnostics(assetMap) {
        const tbody = document.getElementById('diagnostics-tbody');
        tbody.innerHTML = '';
        const rows = [];
        let allComplete = true;
        let zeroNaturalCount = 0;

        for (const item of trackedImages) {
          const el = document.getElementById(item.id);
          const rect = el.getBoundingClientRect();
          const assetKey = assetMap[item.id] || 'assets/logo.svg';
          const bytes = DATA.assets[assetKey]?.bytes ?? 0;
          const okComplete = el.complete;
          const nw = el.naturalWidth;
          const nh = el.naturalHeight;
          const rw = Math.round(rect.width);
          const rh = Math.round(rect.height);

          if (!okComplete) allComplete = false;
          if (nw === 0 || nh === 0) zeroNaturalCount++;

          rows.push({
            id: item.id,
            assetKey,
            bytes,
            complete: okComplete,
            naturalWidth: nw,
            naturalHeight: nh,
            renderedWidth: rw,
            renderedHeight: rh,
          });

          const tr = document.createElement('tr');
          const isHidden = el.offsetParent === null && rw === 0 && rh === 0;
          const natClass = nw > 0 && nh > 0 ? 'diag-ok' : 'diag-warn';
          tr.innerHTML =
            '<td>' + item.label + '</td>' +
            '<td>' + assetKey + '</td>' +
            '<td>' + (bytes / 1024).toFixed(1) + ' KiB</td>' +
            '<td class="' + (okComplete ? 'diag-ok' : 'diag-bad') + '">' + okComplete + '</td>' +
            '<td class="' + natClass + '">' + nw + ' × ' + nh + '</td>' +
            '<td>' + rw + ' × ' + rh + (isHidden ? ' (hidden)' : '') + '</td>';
          tbody.appendChild(tr);
        }

        const summaryEl = document.getElementById('diag-status-summary');
        if (!allComplete) {
          summaryEl.textContent = 'Images loading…';
          summaryEl.className = 'diag-warn';
        } else if (zeroNaturalCount > 0) {
          summaryEl.textContent = 'Loaded (note: ' + zeroNaturalCount + ' image(s) report naturalWidth/Height = 0)';
          summaryEl.className = 'diag-warn';
        } else {
          summaryEl.textContent = 'All ' + rows.length + ' <img> loaded (naturalWidth > 0)';
          summaryEl.className = 'diag-ok';
        }

        window.__AGY_PREVIEW_STATE__ = {
          ...state,
          resolvedSeason: window.__ACTIVE_SEASON__,
          themeId: window.__ACTIVE_THEME_ID__,
          images: rows,
        };
      }

      let currentAssetMap = {};

      function applyState() {
        const autoInfo = resolveAutoSeason();
        const activeSeason = state.seasonSelection === 'auto' ? autoInfo.season : state.seasonSelection;
        const themeId = 'season-' + activeSeason + '-' + state.mode;
        const theme = DATA.themes[themeId];
        if (!theme) return;

        window.__ACTIVE_SEASON__ = activeSeason;
        window.__ACTIVE_THEME_ID__ = themeId;

        const seeds = theme.seeds;
        const syn = theme.syntax;
        const root = document.documentElement;
        const strong = state.strongContrast;

        root.style.setProperty('--bg', seeds.background);
        root.style.setProperty('--fg', seeds.foreground);
        root.style.setProperty('--primary', seeds.primary);
        root.style.setProperty('--primary-fg', seeds.primaryForeground);
        root.style.setProperty('--code-fg', seeds.codeForeground);
        root.style.setProperty('--sidebar', strong ? seeds.sidebarStrong : seeds.sidebar);
        root.style.setProperty('--card', strong ? seeds.cardStrong : seeds.card);
        root.style.setProperty('--home-glow', seeds.homeGlow);
        root.style.setProperty('--border', strong ? seeds.borderStrong : seeds.border);
        root.style.setProperty('--card-border', strong ? seeds.cardBorderStrong : seeds.cardBorder);
        root.style.setProperty('--link', seeds.link);
        root.style.setProperty('--success', seeds.success);
        root.style.setProperty('--warning', seeds.warning);
        root.style.setProperty('--error', seeds.error);
        root.style.setProperty('--col-width', state.colWidth + 'px');
        root.style.setProperty('--veil-opacity', strong ? '0.55' : '0');
        root.style.setProperty(
          '--code-bg',
          state.mode === 'dark' ? 'rgba(255, 255, 255, 0.045)' : 'rgba(0, 0, 0, 0.04)',
        );
        root.style.setProperty('--syn-comment', syn.comment);
        root.style.setProperty('--syn-keyword', syn.keyword);
        root.style.setProperty('--syn-function', syn.function);
        root.style.setProperty('--syn-string', syn.string);
        root.style.setProperty('--syn-number', syn.number);
        root.style.setProperty('--syn-property', syn.property);
        root.style.setProperty('--syn-operator', syn.operator);
        root.style.setProperty('--syn-punctuation', syn.punctuation);
        root.style.setProperty('--syn-className', syn.className);

        const homeKey = theme.wallpapers.home.src;
        const chatKey = theme.wallpapers.chat.src;
        const colKey = theme.wallpapers.chatColumn.src;
        const logoKey = DATA.manifest.logo;

        currentAssetMap = {
          'img-home': homeKey,
          'img-chat': chatKey,
          'img-chat-column': colKey,
          'img-logo': logoKey,
          'img-thumb-home': homeKey,
          'img-thumb-chat-col': colKey,
        };

        const homeUri = svgToDataUri(DATA.assets[homeKey].svg, state.reducedMotion);
        const chatUri = svgToDataUri(DATA.assets[chatKey].svg, state.reducedMotion);
        const colUri = svgToDataUri(DATA.assets[colKey].svg, state.reducedMotion);
        const logoUri = svgToDataUri(DATA.assets[logoKey].svg, false);

        document.getElementById('img-toolbar-logo').src = logoUri;
        document.getElementById('img-logo').src = logoUri;
        document.getElementById('img-home').src = homeUri;
        document.getElementById('img-thumb-home').src = homeUri;
        document.getElementById('img-chat').src = chatUri;
        document.getElementById('img-chat-column').src = colUri;
        document.getElementById('img-thumb-chat-col').src = colUri;

        // Labels & UI copy
        const meta = DATA.seasonMeta[activeSeason];
        const presetLabel = state.seasonSelection === 'auto' ? 'Four Seasons (Auto) - ' + meta.shortName : meta.label;
        document.getElementById('home-greeting-text').textContent = GREETINGS[activeSeason];
        document.getElementById('home-season-chip').textContent = presetLabel;
        document.getElementById('home-asset-label').textContent = homeKey;
        document.getElementById('chat-asset-label').textContent = colKey;
        document.getElementById('prose-theme-id').textContent = themeId;
        document.getElementById('user-season-mention').textContent = meta.shortName;
        document.getElementById('chat-col-chip').textContent = 'Column: ' + state.colWidth + 'px (+3rem gutters)';
        document.getElementById('card-label').textContent = presetLabel;
        document.getElementById('card-mode-tag').textContent = state.mode + (strong ? ' · strong' : '');
        document.getElementById('resolved-badge').textContent =
          state.seasonSelection === 'auto'
            ? 'Auto → ' + activeSeason + ' (' + state.mode + ', ' + state.calendar + ', ' + autoInfo.lon + '°)'
            : 'Preset: ' + activeSeason + ' (' + state.mode + ')';

        // View class
        const viewsGrid = document.getElementById('views-grid');
        viewsGrid.className = 'views-grid view-' + state.view;

        // Swatches
        const swatches = [seeds.background, seeds.foreground, seeds.primary, seeds.card, seeds.cardBorder, seeds.homeGlow];
        const swatchStrip = document.getElementById('swatch-strip');
        swatchStrip.innerHTML = swatches
          .map((hex) => '<span class="swatch" title="' + hex + '" style="background:' + hex + '"></span>')
          .join('');

        // WCAG live ratios
        const bgC = parseHex(seeds.background);
        const fgC = parseHex(seeds.foreground);
        const priC = parseHex(seeds.primary);
        const priFgC = parseHex(seeds.primaryForeground);
        const cardC = compOver(parseHex(strong ? seeds.cardStrong : seeds.card), bgC);
        const codeC = parseHex(seeds.codeForeground);
        const wcagPairs = [
          ['fg/bg', ratio(fgC, bgC)],
          ['fg/card', ratio(fgC, cardC)],
          ['priFg/pri', ratio(priFgC, priC)],
          ['code/card', ratio(codeC, cardC)],
        ];
        document.getElementById('wcag-grid').innerHTML = wcagPairs
          .map(([k, v]) => '<span class="wcag-pill">' + k + ': <strong>' + v.toFixed(2) + ':1</strong></span>')
          .join('');

        requestAnimationFrame(() => updateDiagnostics(currentAssetMap));
      }

      // Attach image load listeners
      for (const item of trackedImages) {
        const el = document.getElementById(item.id);
        el.addEventListener('load', () => updateDiagnostics(currentAssetMap));
        el.addEventListener('error', () => updateDiagnostics(currentAssetMap));
      }

      // Wire controls
      document.getElementById('sel-season').addEventListener('change', (e) => {
        state.seasonSelection = e.target.value;
        applyState();
      });
      document.getElementById('inp-date').addEventListener('change', (e) => {
        state.date = e.target.value;
        state.seasonSelection = 'auto';
        document.getElementById('sel-season').value = 'auto';
        applyState();
      });
      document.getElementById('sel-calendar').addEventListener('change', (e) => {
        state.calendar = e.target.value;
        state.seasonSelection = 'auto';
        document.getElementById('sel-season').value = 'auto';
        applyState();
      });
      document.getElementById('sel-hemisphere').addEventListener('change', (e) => {
        state.hemisphere = e.target.value;
        state.seasonSelection = 'auto';
        document.getElementById('sel-season').value = 'auto';
        applyState();
      });
      document.getElementById('chk-strong').addEventListener('change', (e) => {
        state.strongContrast = e.target.checked;
        applyState();
      });
      document.getElementById('chk-reduced-motion').addEventListener('change', (e) => {
        state.reducedMotion = e.target.checked;
        applyState();
      });

      function wireSegmented(containerId, attr, onSelect) {
        const container = document.getElementById(containerId);
        container.addEventListener('click', (e) => {
          const btn = e.target.closest('button');
          if (!btn) return;
          for (const b of container.querySelectorAll('button')) b.classList.remove('active');
          btn.classList.add('active');
          onSelect(btn.getAttribute(attr));
          applyState();
        });
      }

      wireSegmented('seg-mode', 'data-mode', (v) => { state.mode = v; });
      wireSegmented('seg-view', 'data-view', (v) => { state.view = v; });
      wireSegmented('seg-width', 'data-width', (v) => { state.colWidth = Number(v); });

      window.addEventListener('resize', () => updateDiagnostics(currentAssetMap));

      // Programmatic API for automated browser verification
      window.__AGY_PREVIEW_API__ = {
        setState(partial) {
          Object.assign(state, partial);
          document.getElementById('sel-season').value = state.seasonSelection;
          document.getElementById('inp-date').value = state.date;
          document.getElementById('sel-calendar').value = state.calendar;
          document.getElementById('sel-hemisphere').value = state.hemisphere;
          document.getElementById('chk-strong').checked = state.strongContrast;
          document.getElementById('chk-reduced-motion').checked = state.reducedMotion;
          for (const b of document.querySelectorAll('#seg-mode button')) {
            b.classList.toggle('active', b.getAttribute('data-mode') === state.mode);
          }
          for (const b of document.querySelectorAll('#seg-view button')) {
            b.classList.toggle('active', b.getAttribute('data-view') === state.view);
          }
          for (const b of document.querySelectorAll('#seg-width button')) {
            b.classList.toggle('active', Number(b.getAttribute('data-width')) === state.colWidth);
          }
          applyState();
          return window.__AGY_PREVIEW_STATE__;
        },
        getState() {
          updateDiagnostics(currentAssetMap);
          return window.__AGY_PREVIEW_STATE__;
        },
      };

      // Optional query params (?season=winter&mode=light&view=chat&width=420&strong=1&reduced=1&date=2026-02-04&calendar=solar-terms&hemisphere=south)
      const params = new URLSearchParams(window.location.search);
      const initialOverrides = {};
      if (['spring', 'summer', 'autumn', 'winter', 'auto'].includes(params.get('season'))) {
        initialOverrides.seasonSelection = params.get('season');
      }
      if (['dark', 'light'].includes(params.get('mode'))) initialOverrides.mode = params.get('mode');
      if (['split', 'chat', 'home'].includes(params.get('view'))) initialOverrides.view = params.get('view');
      if ([420, 780, 1180].includes(Number(params.get('width')))) initialOverrides.colWidth = Number(params.get('width'));
      if (params.get('strong') === '1' || params.get('strong') === 'true') initialOverrides.strongContrast = true;
      if (params.get('reduced') === '1' || params.get('reduced') === 'true') initialOverrides.reducedMotion = true;
      if (params.get('date')) initialOverrides.date = params.get('date');
      if (['meteorological', 'solar-terms', 'astronomical'].includes(params.get('calendar'))) {
        initialOverrides.calendar = params.get('calendar');
      }
      if (['north', 'south'].includes(params.get('hemisphere'))) initialOverrides.hemisphere = params.get('hemisphere');

      window.__AGY_PREVIEW_API__.setState(initialOverrides);
    })();
  </script>
</body>
</html>
`;
}

export function buildPreview({ bundleDir = DIST_DIR, outPath = PREVIEW_HTML_PATH, quiet = false } = {}) {
  const payload = collectBundlePayload(bundleDir);
  const html = renderPreviewHtml(payload);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
  const sizeKiB = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  if (!quiet) {
    console.log(`Built self-contained preview harness -> ${outPath} (${sizeKiB} KiB)`);
  }
  return { outPath, bytes: Buffer.byteLength(html, 'utf8') };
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
  buildPreview();
}
