#!/usr/bin/env node
/**
 * Self-contained runtime seasonal sync script for the `agy-seasons` Antigravity Desktop plugin.
 *
 * Deployed directly to `dist/agy-seasons/scripts/sync-season.mjs` with zero external dependencies.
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

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const CALENDARS = ['meteorological', 'solar-terms', 'astronomical'];
const HEMISPHERES = ['north', 'south'];
const OVERRIDES = ['auto', ...SEASONS];
const MODES = ['dark', 'light'];
const AUTO_LABEL = 'Four Seasons (Auto)';

const OPPOSITE_SEASON = {
  spring: 'autumn',
  summer: 'winter',
  autumn: 'spring',
  winter: 'summer',
};

const SOLAR_TERMS_24 = [
  { deg: 0, name: 'Vernal Equinox' },
  { deg: 15, name: 'Pure Brightness' },
  { deg: 30, name: 'Grain Rain' },
  { deg: 45, name: 'Start of Summer' },
  { deg: 60, name: 'Grain Buds' },
  { deg: 75, name: 'Grain in Ear' },
  { deg: 90, name: 'Summer Solstice' },
  { deg: 105, name: 'Minor Heat' },
  { deg: 120, name: 'Major Heat' },
  { deg: 135, name: 'Start of Autumn' },
  { deg: 150, name: 'End of Heat' },
  { deg: 165, name: 'White Dew' },
  { deg: 180, name: 'Autumnal Equinox' },
  { deg: 195, name: 'Cold Dew' },
  { deg: 210, name: 'Frost Descent' },
  { deg: 225, name: 'Start of Winter' },
  { deg: 240, name: 'Minor Snow' },
  { deg: 255, name: 'Major Snow' },
  { deg: 270, name: 'Winter Solstice' },
  { deg: 285, name: 'Minor Cold' },
  { deg: 300, name: 'Major Cold' },
  { deg: 315, name: 'Start of Spring' },
  { deg: 330, name: 'Rain Water' },
  { deg: 345, name: 'Awakening of Insects' },
];

const DEFAULT_CONFIG = Object.freeze({
  override: 'auto',
  calendar: 'meteorological',
  hemisphere: 'north',
});

function normDeg(deg) {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function getSolarLongitude(date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = normDeg(280.460 + 0.9856474 * n);
  const g = normDeg(357.528 + 0.9856003 * n);
  const gRad = (g * Math.PI) / 180;
  return normDeg(L + 1.915 * Math.sin(gRad) + 0.020 * Math.sin(2 * gRad));
}

function getSolarTerm(lon) {
  const idx = Math.floor(normDeg(lon) / 15) % 24;
  return SOLAR_TERMS_24[idx];
}

function parseDateInput(input, calendar) {
  if (!input) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    return {
      instant: now,
      month: m,
      dateIso: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    };
  }
  const trimmed = String(input).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const check = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month ||
      check.getUTCDate() !== day
    ) {
      throw new Error(`Invalid date: "${trimmed}"`);
    }
    const instant =
      calendar === 'solar-terms'
        ? new Date(Date.UTC(year, month - 1, day, 15, 59, 59))
        : new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
    return { instant, month, dateIso: trimmed };
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date: "${trimmed}"`);
  }
  const y = parsed.getUTCFullYear();
  const m = parsed.getUTCMonth() + 1;
  const d = parsed.getUTCDate();
  return {
    instant: parsed,
    month: m,
    dateIso: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
}

export function resolveSeasonInline({ date, calendar = 'meteorological', hemisphere = 'north', override = 'auto' } = {}) {
  const parsed = parseDateInput(date, calendar);
  const solarLongitudeDeg = Number(getSolarLongitude(parsed.instant).toFixed(4));
  const solarTerm = getSolarTerm(solarLongitudeDeg);

  if (override !== 'auto' && SEASONS.includes(override)) {
    return {
      season: override,
      source: 'override',
      calendar,
      hemisphere,
      override,
      dateIso: parsed.dateIso,
      solarLongitudeDeg,
      solarTerm,
    };
  }

  let northSeason;
  if (calendar === 'solar-terms') {
    if (solarLongitudeDeg >= 315 || solarLongitudeDeg < 45) northSeason = 'spring';
    else if (solarLongitudeDeg >= 45 && solarLongitudeDeg < 135) northSeason = 'summer';
    else if (solarLongitudeDeg >= 135 && solarLongitudeDeg < 225) northSeason = 'autumn';
    else northSeason = 'winter';
  } else if (calendar === 'astronomical') {
    if (solarLongitudeDeg < 90) northSeason = 'spring';
    else if (solarLongitudeDeg < 180) northSeason = 'summer';
    else if (solarLongitudeDeg < 270) northSeason = 'autumn';
    else northSeason = 'winter';
  } else {
    const m = parsed.month;
    if (m >= 3 && m <= 5) northSeason = 'spring';
    else if (m >= 6 && m <= 8) northSeason = 'summer';
    else if (m >= 9 && m <= 11) northSeason = 'autumn';
    else northSeason = 'winter';
  }

  const season = hemisphere === 'south' ? OPPOSITE_SEASON[northSeason] : northSeason;
  return {
    season,
    source: calendar,
    calendar,
    hemisphere,
    override,
    dateIso: parsed.dateIso,
    solarLongitudeDeg,
    solarTerm,
  };
}

function getDefaultPluginRoot() {
  const envRoot = process.env.PLUGIN_ROOT;
  if (envRoot && fs.existsSync(path.join(envRoot, 'themes'))) {
    return path.resolve(envRoot);
  }
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
}

function getStateConfigPath(pluginRoot) {
  return path.join(pluginRoot, '.state', 'season-config.json');
}

function getPluginDataConfigPath() {
  const pluginData = process.env.PLUGIN_DATA;
  if (pluginData && pluginData.trim().length > 0) {
    return path.join(path.resolve(pluginData), 'season-config.json');
  }
  return null;
}

function getPrimaryConfigPath(pluginRoot) {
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

function readEffectiveConfig(pluginRoot, explicitConfigPath) {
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

function writeConfig(configPath, config) {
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

function detectAutoThemeSeason(themePath, mode) {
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
      const resolved = resolveSeasonInline({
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

  const pluginRoot = args.pluginRoot ? path.resolve(args.pluginRoot) : getDefaultPluginRoot();
  const configPath = args.configPath ? path.resolve(args.configPath) : getPrimaryConfigPath(pluginRoot);
  const { config, effectiveConfigPath } = readEffectiveConfig(pluginRoot, args.configPath);
  let configMutated = false;

  if (args.setSeason !== undefined) {
    if (!OVERRIDES.includes(args.setSeason)) {
      process.stderr.write(`Invalid --set-season "${args.setSeason}". Expected: ${OVERRIDES.join(', ')}\n`);
      process.exitCode = 1;
      return;
    }
    config.override = args.setSeason;
    configMutated = true;
  }

  if (args.calendar !== undefined) {
    if (!CALENDARS.includes(args.calendar)) {
      process.stderr.write(`Invalid --calendar "${args.calendar}". Expected: ${CALENDARS.join(', ')}\n`);
      process.exitCode = 1;
      return;
    }
    config.calendar = args.calendar;
    configMutated = true;
  }

  if (args.hemisphere !== undefined) {
    if (!HEMISPHERES.includes(args.hemisphere)) {
      process.stderr.write(`Invalid --hemisphere "${args.hemisphere}". Expected: ${HEMISPHERES.join(', ')}\n`);
      process.exitCode = 1;
      return;
    }
    config.hemisphere = args.hemisphere;
    configMutated = true;
  }

  let resolved;
  try {
    resolved = resolveSeasonInline({
      date: args.date,
      calendar: config.calendar,
      hemisphere: config.hemisphere,
      override: config.override,
    });
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exitCode = 1;
    return;
  }

  if (args.status && !configMutated) {
    const darkOnDisk = detectAutoThemeSeason(path.join(pluginRoot, 'themes', 'season-auto-dark.json'), 'dark');
    const lightOnDisk = detectAutoThemeSeason(path.join(pluginRoot, 'themes', 'season-auto-light.json'), 'light');
    process.stdout.write(
      JSON.stringify(
        {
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
        },
        null,
        2,
      ) + '\n',
    );
    return;
  }

  if (configMutated && !args.dryRun) {
    writeConfig(configPath, config);
    // Keep `.state/season-config.json` in sync when writing under PLUGIN_DATA so subsequent
    // non-hook CLI runs (without PLUGIN_DATA) also observe the latest config.
    if (!args.configPath) {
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

  const syncResult = syncAutoThemes(pluginRoot, resolved.season, { dryRun: args.dryRun });
  process.stdout.write(
    JSON.stringify(
      {
        pluginRoot,
        configPath,
        config,
        configSaved: configMutated && !args.dryRun,
        resolved,
        sync: syncResult,
      },
      null,
      2,
    ) + '\n',
  );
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
