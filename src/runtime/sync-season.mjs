#!/usr/bin/env node
/**
 * Runtime seasonal sync script for the `agy-seasons` Antigravity Desktop plugin.
 *
 * Uses `src/season/resolver.mjs` as the single source of truth; during `npm run build`,
 * `scripts/build.mjs` inlines the resolver into `dist/agy-seasons/scripts/sync-season.mjs`
 * so the shipped script is 100% self-contained with zero external dependencies.
 *
 * Supports:
 *   --hook                                      SessionStart lifecycle hook (reads stdin, prints `{}`, exits 0)
 *   --status                                    Print current config, resolved season, and auto-preset status
 *   --set-season <auto|spring|summer|autumn|winter>
 *   --calendar <meteorological|solar-terms|astronomical>
 *   --hemisphere <north|south>
 *   --date <YYYY-MM-DD>                         Evaluate season for a specific date
 *   --dry-run                                   Show planned changes without writing files
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

// BEGIN_RESOLVER_IMPORT
import {
  SEASONS,
  CALENDARS,
  HEMISPHERES,
  OVERRIDES,
  getSolarLongitude,
  getSolarTerm,
  parseDateInput,
  resolveSeason,
} from '../season/resolver.mjs';
export {
  SEASONS,
  CALENDARS,
  HEMISPHERES,
  OVERRIDES,
  getSolarLongitude,
  getSolarTerm,
  parseDateInput,
  resolveSeason,
};
// END_RESOLVER_IMPORT

/** Backward-compatible alias for `resolveSeason`. */
export const resolveSeasonInline = resolveSeason;

const MODES = ['dark', 'light'];
const AUTO_LABEL = 'Four Seasons (Auto)';

const DEFAULT_CONFIG = Object.freeze({
  override: 'auto',
  calendar: 'meteorological',
  hemisphere: 'north',
});

export function getDefaultPluginRoot() {
  const envRoot = process.env.PLUGIN_ROOT;
  if (envRoot && envRoot !== '${PLUGIN_ROOT}' && fs.existsSync(path.join(envRoot, 'themes'))) {
    return path.resolve(envRoot);
  }
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
}

function getStateConfigPath(pluginRoot) {
  return path.join(pluginRoot, '.state', 'season-config.json');
}

function getPluginDataConfigPath() {
  const pluginData = process.env.PLUGIN_DATA;
  if (pluginData && pluginData.trim().length > 0 && pluginData.trim() !== '${PLUGIN_DATA}') {
    return path.join(path.resolve(pluginData), 'season-config.json');
  }
  return null;
}

export function getPrimaryConfigPath(pluginRoot) {
  return getPluginDataConfigPath() ?? getStateConfigPath(pluginRoot);
}

function getCandidateConfigPaths(pluginRoot, explicitConfigPath) {
  if (explicitConfigPath) {
    return [path.resolve(explicitConfigPath)];
  }
  const candidates = [];
  const pluginDataPath = getPluginDataConfigPath();
  const statePath = getStateConfigPath(pluginRoot);
  if (pluginDataPath) {
    candidates.push(pluginDataPath);
  }
  if (!candidates.some((p) => path.resolve(p) === path.resolve(statePath))) {
    candidates.push(statePath);
  }
  return candidates;
}

function sanitizeConfig(raw) {
  const cfg = { ...DEFAULT_CONFIG };
  if (raw && typeof raw === 'object') {
    if (OVERRIDES.includes(raw.override)) cfg.override = raw.override;
    if (CALENDARS.includes(raw.calendar)) cfg.calendar = raw.calendar;
    if (HEMISPHERES.includes(raw.hemisphere)) cfg.hemisphere = raw.hemisphere;
  }
  return cfg;
}

export function readEffectiveConfig(pluginRoot, explicitConfigPath) {
  const candidates = getCandidateConfigPaths(pluginRoot, explicitConfigPath);
  let best = null;

  for (const candidatePath of candidates) {
    try {
      if (!fs.existsSync(candidatePath)) continue;
      const stat = fs.statSync(candidatePath);
      const raw = JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
      const updatedAtMs =
        typeof raw?.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
          ? Date.parse(raw.updatedAt)
          : 0;
      const freshnessMs = Math.max(updatedAtMs, stat.mtimeMs);
      if (!best || freshnessMs > best.freshnessMs) {
        best = {
          config: sanitizeConfig(raw),
          sourcePath: candidatePath,
          freshnessMs,
        };
      }
    } catch {
      // Ignore unreadable or corrupt candidate and fall through to remaining candidates/defaults
    }
  }

  if (best) {
    return {
      config: best.config,
      effectiveConfigPath: best.sourcePath,
    };
  }

  return {
    config: { ...DEFAULT_CONFIG },
    effectiveConfigPath: explicitConfigPath ? path.resolve(explicitConfigPath) : getPrimaryConfigPath(pluginRoot),
  };
}

function atomicWriteFile(destPath, content, tmpDir) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  const base = path.basename(destPath);
  const tmpName = `${base}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
  const tmpPath = path.join(tmpDir, tmpName);
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, destPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error
    }
    throw err;
  }
  if (path.resolve(tmpDir) !== path.resolve(path.dirname(destPath))) {
    try {
      fs.rmdirSync(tmpDir);
    } catch {
      // Directory not empty or already removed
    }
  }
}

export function writeConfig(configPath, config) {
  const dir = path.dirname(configPath);
  const payload = JSON.stringify(
    {
      override: config.override,
      calendar: config.calendar,
      hemisphere: config.hemisphere,
      updatedAt: new Date().toISOString(),
    },
    null,
    2,
  ) + '\n';
  atomicWriteFile(configPath, payload, dir);
}

export function detectAutoThemeSeason(themePath, mode) {
  try {
    if (!fs.existsSync(themePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(themePath, 'utf8'));
    if (parsed.id !== `season-auto-${mode}` || parsed.label !== AUTO_LABEL || parsed.mode !== mode) {
      return null;
    }
    const homeSrc = parsed?.wallpapers?.home?.src;
    const chatSrc = parsed?.wallpapers?.chat?.src;
    const colSrc = parsed?.wallpapers?.chatColumn?.src;
    const m = /^assets\/(spring|summer|autumn|winter)-home-(dark|light)\.svg$/.exec(String(homeSrc ?? ''));
    if (!m || m[2] !== mode) return null;
    const season = m[1];
    if (chatSrc !== `assets/${season}-chat-${mode}.svg`) return null;
    if (colSrc !== `assets/${season}-composer-${mode}.svg`) return null;
    return season;
  } catch {
    return null;
  }
}

export function syncAutoThemes(pluginRoot, targetSeason, { dryRun = false } = {}) {
  const themesDir = path.join(pluginRoot, 'themes');
  const tmpDir = path.join(pluginRoot, '.tmp');
  const updated = [];
  const skipped = [];
  const current = {};

  for (const mode of MODES) {
    const autoPath = path.join(themesDir, `season-auto-${mode}.json`);
    const activeSeason = detectAutoThemeSeason(autoPath, mode);
    current[mode] = activeSeason;

    if (activeSeason === targetSeason) {
      skipped.push(`season-auto-${mode}.json`);
      continue;
    }

    const sourcePath = path.join(themesDir, `season-${targetSeason}-${mode}.json`);
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Missing source season theme: ${sourcePath}`);
    }

    const sourceTheme = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
    const nextAutoTheme = {
      ...sourceTheme,
      id: `season-auto-${mode}`,
      label: AUTO_LABEL,
      mode,
    };

    if (!dryRun) {
      atomicWriteFile(autoPath, JSON.stringify(nextAutoTheme, null, 2) + '\n', tmpDir);
    }
    updated.push(`season-auto-${mode}.json`);
  }

  return {
    targetSeason,
    previous: current,
    updated,
    skipped,
    changed: updated.length > 0,
    dryRun,
  };
}

/**
 * Inspect current seasonal configuration, resolved season, and on-disk auto theme state.
 *
 * @param {object} [options]
 * @param {string} [options.pluginRoot]
 * @param {string} [options.configPath]
 * @param {Date|string} [options.date]
 */
export function getSeasonStatus(options = {}) {
  const pluginRoot = options.pluginRoot ? path.resolve(options.pluginRoot) : getDefaultPluginRoot();
  const configPath = options.configPath ? path.resolve(options.configPath) : getPrimaryConfigPath(pluginRoot);
  const { config, effectiveConfigPath } = readEffectiveConfig(pluginRoot, options.configPath);
  const resolved = resolveSeason({
    date: options.date,
    calendar: config.calendar,
    hemisphere: config.hemisphere,
    override: config.override,
  });
  const darkOnDisk = detectAutoThemeSeason(path.join(pluginRoot, 'themes', 'season-auto-dark.json'), 'dark');
  const lightOnDisk = detectAutoThemeSeason(path.join(pluginRoot, 'themes', 'season-auto-light.json'), 'light');

  return {
    pluginRoot,
    configPath,
    effectiveConfigPath,
    config,
    resolved,
    autoPresetOnDisk: {
      dark: darkOnDisk,
      light: lightOnDisk,
      inSync: darkOnDisk === resolved.season && lightOnDisk === resolved.season,
    },
  };
}

/**
 * Update seasonal settings (if provided), persist config, and sync auto themes.
 *
 * @param {object} [options]
 * @param {string} [options.pluginRoot]
 * @param {string} [options.configPath]
 * @param {string} [options.setSeason]
 * @param {string} [options.calendar]
 * @param {string} [options.hemisphere]
 * @param {Date|string} [options.date]
 * @param {boolean} [options.dryRun=false]
 */
export function applySeasonSettings(options = {}) {
  const pluginRoot = options.pluginRoot ? path.resolve(options.pluginRoot) : getDefaultPluginRoot();
  const configPath = options.configPath ? path.resolve(options.configPath) : getPrimaryConfigPath(pluginRoot);
  const dryRun = Boolean(options.dryRun);
  const { config } = readEffectiveConfig(pluginRoot, options.configPath);
  let configMutated = false;

  if (options.setSeason !== undefined) {
    if (!OVERRIDES.includes(options.setSeason)) {
      throw new Error(`Invalid --set-season "${options.setSeason}". Expected: ${OVERRIDES.join(', ')}`);
    }
    config.override = options.setSeason;
    configMutated = true;
  }

  if (options.calendar !== undefined) {
    if (!CALENDARS.includes(options.calendar)) {
      throw new Error(`Invalid --calendar "${options.calendar}". Expected: ${CALENDARS.join(', ')}`);
    }
    config.calendar = options.calendar;
    configMutated = true;
  }

  if (options.hemisphere !== undefined) {
    if (!HEMISPHERES.includes(options.hemisphere)) {
      throw new Error(`Invalid --hemisphere "${options.hemisphere}". Expected: ${HEMISPHERES.join(', ')}`);
    }
    config.hemisphere = options.hemisphere;
    configMutated = true;
  }

  const resolved = resolveSeason({
    date: options.date,
    calendar: config.calendar,
    hemisphere: config.hemisphere,
    override: config.override,
  });

  if (configMutated && !dryRun) {
    writeConfig(configPath, config);
    // Keep `.state/season-config.json` in sync when writing under PLUGIN_DATA so subsequent
    // non-hook CLI runs (without PLUGIN_DATA) also observe the latest config.
    if (!options.configPath) {
      const statePath = getStateConfigPath(pluginRoot);
      if (path.resolve(statePath) !== path.resolve(configPath) && fs.existsSync(statePath)) {
        try {
          writeConfig(statePath, config);
        } catch {
          // Best-effort mirror
        }
      }
    }
  }

  const sync = syncAutoThemes(pluginRoot, resolved.season, { dryRun });
  return {
    pluginRoot,
    configPath,
    config,
    configSaved: configMutated && !dryRun,
    resolved,
    sync,
  };
}

function drainStdinSafely(timeoutMs = 120) {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) {
      resolve('');
      return;
    }
    let done = false;
    let buf = '';
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      process.stdin.removeListener('data', onData);
      process.stdin.removeListener('end', finish);
      process.stdin.removeListener('error', finish);
      process.stdin.removeListener('close', finish);
      try {
        process.stdin.pause();
      } catch {
        // Ignore
      }
      resolve(buf);
    };
    const onData = (chunk) => {
      buf += chunk.toString('utf8');
      if (buf.length > 262144) {
        finish();
      }
    };
    const timer = setTimeout(finish, timeoutMs);
    timer.unref?.();
    process.stdin.on('data', onData);
    process.stdin.once('end', finish);
    process.stdin.once('error', finish);
    process.stdin.once('close', finish);
    process.stdin.resume();
  });
}

function parseCliArgs(argv) {
  const args = {
    hook: false,
    status: false,
    dryRun: false,
    help: false,
    setSeason: undefined,
    calendar: undefined,
    hemisphere: undefined,
    date: undefined,
    pluginRoot: undefined,
    configPath: undefined,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--hook') {
      args.hook = true;
    } else if (token === '--status') {
      args.status = true;
    } else if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--set-season') {
      args.setSeason = argv[++i];
    } else if (token.startsWith('--set-season=')) {
      args.setSeason = token.slice('--set-season='.length);
    } else if (token === '--calendar') {
      args.calendar = argv[++i];
    } else if (token.startsWith('--calendar=')) {
      args.calendar = token.slice('--calendar='.length);
    } else if (token === '--hemisphere') {
      args.hemisphere = argv[++i];
    } else if (token.startsWith('--hemisphere=')) {
      args.hemisphere = token.slice('--hemisphere='.length);
    } else if (token === '--date') {
      args.date = argv[++i];
    } else if (token.startsWith('--date=')) {
      args.date = token.slice('--date='.length);
    } else if (token === '--plugin-root') {
      args.pluginRoot = argv[++i];
    } else if (token.startsWith('--plugin-root=')) {
      args.pluginRoot = token.slice('--plugin-root='.length);
    } else if (token === '--config') {
      args.configPath = argv[++i];
    } else if (token.startsWith('--config=')) {
      args.configPath = token.slice('--config='.length);
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }
  return args;
}

function printHelp() {
  const lines = [
    'Usage: node scripts/sync-season.mjs [options]',
    '',
    'Options:',
    '  --hook                                            Run as Antigravity SessionStart hook (always prints {} and exits 0)',
    '  --status                                          Show current seasonal configuration and active auto theme state',
    '  --set-season <auto|spring|summer|autumn|winter>   Set manual season override or restore auto',
    '  --calendar <meteorological|solar-terms|astronomical>  Set seasonal calendar system',
    '  --hemisphere <north|south>                        Set hemisphere for auto calculation',
    '  --date <YYYY-MM-DD>                               Evaluate season as of a specific date',
    '  --dry-run                                         Preview result without modifying files',
    '  -h, --help                                        Show this help message',
  ];
  process.stdout.write(lines.join('\n') + '\n');
}

async function main() {
  const rawArgv = process.argv.slice(2);
  const isHookMode = rawArgv.includes('--hook');

  if (isHookMode) {
    try {
      await drainStdinSafely(120);
      const args = parseCliArgs(rawArgv);
      const pluginRoot = args.pluginRoot ? path.resolve(args.pluginRoot) : getDefaultPluginRoot();
      const { config } = readEffectiveConfig(pluginRoot, args.configPath);
      const resolved = resolveSeason({
        date: args.date,
        calendar: config.calendar,
        hemisphere: config.hemisphere,
        override: config.override,
      });
      syncAutoThemes(pluginRoot, resolved.season, { dryRun: args.dryRun });
    } catch {
      // Fail open: never block Antigravity SessionStart
    }
    process.stdout.write('{}\n');
    process.exitCode = 0;
    return;
  }

  let args;
  try {
    args = parseCliArgs(rawArgv);
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exitCode = 1;
    return;
  }

  if (args.help) {
    printHelp();
    return;
  }

  const hasMutation =
    args.setSeason !== undefined || args.calendar !== undefined || args.hemisphere !== undefined;

  try {
    if (args.status && !hasMutation) {
      const status = getSeasonStatus({
        pluginRoot: args.pluginRoot,
        configPath: args.configPath,
        date: args.date,
      });
      process.stdout.write(JSON.stringify(status, null, 2) + '\n');
      return;
    }

    const result = applySeasonSettings({
      pluginRoot: args.pluginRoot,
      configPath: args.configPath,
      setSeason: args.setSeason,
      calendar: args.calendar,
      hemisphere: args.hemisphere,
      date: args.date,
      dryRun: args.dryRun,
    });
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exitCode = 1;
  }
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
  await main();
}
