#!/usr/bin/env node
/**
 * Build script for `agy-seasons` ("Four Seasons Composer").
 * Generates the complete Antigravity Desktop plugin bundle into `dist/agy-seasons/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  AUTO_THEME_LABEL,
  SEASON_IDS,
  THEME_MODES,
  buildThemeDefinition,
} from '../src/palettes/seasons.mjs';
import { resolveSeason } from '../src/season/resolver.mjs';
import { buildPluginManifest } from '../src/templates/plugin-manifest.mjs';
import { buildHooksConfig } from '../src/templates/hooks-config.mjs';
import { buildMcpConfig } from '../src/templates/mcp-config.mjs';
import { buildSkillMarkdown } from '../src/templates/skill-template.mjs';
import { buildPanelHtml } from '../src/panel/panel-html.mjs';

import {
  generateSpringHomeSvg,
  generateSpringComposerSvg,
  generateSpringChatSvg,
} from '../src/generators/spring-svg.mjs';
import {
  generateSummerHomeSvg,
  generateSummerComposerSvg,
  generateSummerChatSvg,
} from '../src/generators/summer-svg.mjs';
import {
  generateAutumnHomeSvg,
  generateAutumnComposerSvg,
  generateAutumnChatSvg,
} from '../src/generators/autumn-svg.mjs';
import {
  generateWinterHomeSvg,
  generateWinterComposerSvg,
  generateWinterChatSvg,
} from '../src/generators/winter-svg.mjs';
import { generateLogoSvg } from '../src/generators/logo-svg.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..');
export const DIST_DIR = path.join(REPO_ROOT, 'dist', 'agy-seasons');

const SVG_GENERATORS = {
  spring: {
    home: generateSpringHomeSvg,
    composer: generateSpringComposerSvg,
    chat: generateSpringChatSvg,
  },
  summer: {
    home: generateSummerHomeSvg,
    composer: generateSummerComposerSvg,
    chat: generateSummerChatSvg,
  },
  autumn: {
    home: generateAutumnHomeSvg,
    composer: generateAutumnComposerSvg,
    chat: generateAutumnChatSvg,
  },
  winter: {
    home: generateWinterHomeSvg,
    composer: generateWinterComposerSvg,
    chat: generateWinterChatSvg,
  },
};

function writeUtf8(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeJson(filePath, obj) {
  writeUtf8(filePath, JSON.stringify(obj, null, 2) + '\n');
}

const RESOLVER_IMPORT_BLOCK_RE =
  /\/\/ BEGIN_RESOLVER_IMPORT[\r\n][\s\S]*?\/\/ END_RESOLVER_IMPORT/;

/**
 * Produce a self-contained `sync-season.mjs` by inlining `src/season/resolver.mjs`
 * in place of the source relative import block.
 *
 * @param {string} [resolverSrcPath]
 * @param {string} [runtimeSrcPath]
 * @returns {string}
 */
export function bundleRuntimeSyncScript(
  resolverSrcPath = path.join(REPO_ROOT, 'src', 'season', 'resolver.mjs'),
  runtimeSrcPath = path.join(REPO_ROOT, 'src', 'runtime', 'sync-season.mjs'),
) {
  const resolverSource = fs.readFileSync(resolverSrcPath, 'utf8').replace(/\r\n/g, '\n').trim();
  const runtimeSource = fs.readFileSync(runtimeSrcPath, 'utf8').replace(/\r\n/g, '\n');

  if (!RESOLVER_IMPORT_BLOCK_RE.test(runtimeSource)) {
    throw new Error(
      `Missing // BEGIN_RESOLVER_IMPORT ... // END_RESOLVER_IMPORT block in ${runtimeSrcPath}`,
    );
  }

  const inlined = [
    '// BEGIN_INLINED_RESOLVER (bundled from src/season/resolver.mjs)',
    resolverSource,
    '// END_INLINED_RESOLVER',
  ].join('\n');

  const bundled = runtimeSource.replace(RESOLVER_IMPORT_BLOCK_RE, () => inlined);
  return bundled.endsWith('\n') ? bundled : bundled + '\n';
}

/**
 * Build the complete `agy-seasons` plugin bundle into `outDir`.
 * @param {{ outDir?: string, date?: Date|string, calendar?: 'meteorological'|'solar-terms'|'astronomical', hemisphere?: 'north'|'south', quiet?: boolean }} [options]
 */
export function buildPlugin(options = {}) {
  const outDir = options.outDir ?? DIST_DIR;
  const resolved = resolveSeason({
    date: options.date,
    calendar: options.calendar ?? 'meteorological',
    hemisphere: options.hemisphere ?? 'north',
    override: 'auto',
  });

  // Clean previous build output
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const assetsDir = path.join(outDir, 'assets');
  const themesDir = path.join(outDir, 'themes');
  const skillsDir = path.join(outDir, 'skills', 'season-control');
  const scriptsDir = path.join(outDir, 'scripts');

  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(themesDir, { recursive: true });
  fs.mkdirSync(skillsDir, { recursive: true });
  fs.mkdirSync(scriptsDir, { recursive: true });

  // 1. Generate 24 animated seasonal SVGs + logo.svg
  const svgStats = [];
  for (const season of SEASON_IDS) {
    const gens = SVG_GENERATORS[season];
    for (const mode of THEME_MODES) {
      for (const surface of ['home', 'composer', 'chat']) {
        const svg = gens[surface](mode);
        if (typeof svg !== 'string' || svg.trim().length === 0) {
          throw new Error(`SVG generator returned empty output for ${season}-${surface}-${mode}`);
        }
        const filename = `${season}-${surface}-${mode}.svg`;
        const fullPath = path.join(assetsDir, filename);
        const normalized = svg.endsWith('\n') ? svg : svg + '\n';
        writeUtf8(fullPath, normalized);
        svgStats.push({
          file: `assets/${filename}`,
          bytes: Buffer.byteLength(normalized, 'utf8'),
        });
      }
    }
  }

  const logoSvg = generateLogoSvg();
  if (typeof logoSvg !== 'string' || logoSvg.trim().length === 0) {
    throw new Error('Logo SVG generator returned empty output');
  }
  const normalizedLogo = logoSvg.endsWith('\n') ? logoSvg : logoSvg + '\n';
  writeUtf8(path.join(assetsDir, 'logo.svg'), normalizedLogo);
  svgStats.push({
    file: 'assets/logo.svg',
    bytes: Buffer.byteLength(normalizedLogo, 'utf8'),
  });

  // 2. Generate 8 static seasonal themes + 2 auto-rotating themes initialized to resolved season
  const themeFiles = [];
  for (const mode of THEME_MODES) {
    const autoTheme = buildThemeDefinition(resolved.season, mode, {
      id: `season-auto-${mode}`,
      label: AUTO_THEME_LABEL,
    });
    const autoName = `season-auto-${mode}.json`;
    writeJson(path.join(themesDir, autoName), autoTheme);
    themeFiles.push(`themes/${autoName}`);
  }

  for (const season of SEASON_IDS) {
    for (const mode of THEME_MODES) {
      const theme = buildThemeDefinition(season, mode);
      const fileName = `season-${season}-${mode}.json`;
      writeJson(path.join(themesDir, fileName), theme);
      themeFiles.push(`themes/${fileName}`);
    }
  }

  // 3. Write plugin.json, hooks.json, mcp_config.json, skills/season-control/SKILL.md
  writeJson(path.join(outDir, 'plugin.json'), buildPluginManifest());
  writeJson(path.join(outDir, 'hooks.json'), buildHooksConfig());
  writeJson(path.join(outDir, 'mcp_config.json'), buildMcpConfig());
  writeUtf8(path.join(skillsDir, 'SKILL.md'), buildSkillMarkdown());

  // 4. Bundle self-contained runtime sync script, MCP App server, and panel HTML
  const runtimeDest = path.join(scriptsDir, 'sync-season.mjs');
  writeUtf8(runtimeDest, bundleRuntimeSyncScript());

  const mcpServerSrc = path.join(REPO_ROOT, 'src', 'runtime', 'mcp-server.mjs');
  const mcpServerDest = path.join(scriptsDir, 'mcp-server.mjs');
  fs.copyFileSync(mcpServerSrc, mcpServerDest);

  const panelHtml = buildPanelHtml();
  writeUtf8(path.join(assetsDir, 'panel.html'), panelHtml);

  // 5. Copy LICENSE, README.md, README_zh.md, and docs/assets/ into the plugin bundle
  for (const docName of ['LICENSE', 'README.md', 'README_zh.md']) {
    const docSrc = path.join(REPO_ROOT, docName);
    if (fs.existsSync(docSrc)) {
      fs.copyFileSync(docSrc, path.join(outDir, docName));
    }
  }
  const docsAssetsSrc = path.join(REPO_ROOT, 'docs', 'assets');
  if (fs.existsSync(docsAssetsSrc)) {
    const docsAssetsDest = path.join(outDir, 'docs', 'assets');
    fs.mkdirSync(docsAssetsDest, { recursive: true });
    for (const entry of fs.readdirSync(docsAssetsSrc, { withFileTypes: true })) {
      if (entry.isFile()) {
        fs.copyFileSync(path.join(docsAssetsSrc, entry.name), path.join(docsAssetsDest, entry.name));
      }
    }
  }

  const totalSvgBytes = svgStats.reduce((sum, item) => sum + item.bytes, 0);
  const maxSvg = svgStats.reduce((a, b) => (b.bytes > a.bytes ? b : a), svgStats[0]);

  if (!options.quiet) {
    console.log(`Built agy-seasons plugin bundle -> ${outDir}`);
    console.log(
      `  Initial auto season : ${resolved.season} (${resolved.dateIso}, ${resolved.calendar}/${resolved.hemisphere}, solar ${resolved.solarLongitudeDeg} deg)`,
    );
    console.log(`  Themes generated    : ${themeFiles.length} (2 auto + 8 seasonal)`);
    console.log(
      `  SVG assets generated: ${svgStats.length} (total ${(totalSvgBytes / 1024).toFixed(1)} KiB, largest ${maxSvg.file} = ${(maxSvg.bytes / 1024).toFixed(1)} KiB)`,
    );
  }

  return {
    outDir,
    resolved,
    themeFiles,
    svgStats,
    totalSvgBytes,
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
  const dateIdx = process.argv.indexOf('--date');
  const dateArg = dateIdx !== -1 ? process.argv[dateIdx + 1] : undefined;
  buildPlugin({ date: dateArg });
}
