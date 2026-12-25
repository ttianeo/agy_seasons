import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { buildPlugin } from '../scripts/build.mjs';

function makeTempBundle(initialDate = '2026-01-15') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-test-'));
  const bundleDir = path.join(root, 'agy-seasons');
  const pluginDataDir = path.join(root, 'plugin-data');
  fs.mkdirSync(pluginDataDir, { recursive: true });
  buildPlugin({ outDir: bundleDir, date: initialDate, quiet: true });
  return { root, bundleDir, pluginDataDir };
}

function runSync(bundleDir, args, { env = {}, stdin = '' } = {}) {
  const scriptPath = path.join(bundleDir, 'scripts', 'sync-season.mjs');
  const start = performance.now();
  const proc = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: bundleDir,
    input: stdin,
    encoding: 'utf8',
    env: {
      ...process.env,
      PLUGIN_ROOT: bundleDir,
      ...env,
    },
    timeout: 5000,
  });
  const elapsedMs = performance.now() - start;
  return { ...proc, elapsedMs };
}

test('SessionStart --hook updates season-auto-{dark,light}.json atomically and prints strict {}', () => {
  const { root, bundleDir, pluginDataDir } = makeTempBundle('2026-01-15'); // Built as winter
  try {
    const hookPayload = JSON.stringify({
      conversationId: 'conv-test-001',
      workspacePaths: ['d:/VAI/PanTY/Systems/agy_season'],
      hookEventName: 'SessionStart',
      modelName: 'auto',
    });

    // Simulate summer date via --hook --date 2026-07-15
    const res = runSync(bundleDir, ['--hook', '--date', '2026-07-15'], {
      env: { PLUGIN_DATA: pluginDataDir },
      stdin: hookPayload,
    });

    assert.equal(res.status, 0, `Hook must exit 0, stderr=${res.stderr}`);
    assert.equal(res.stderr, '', 'Hook must emit zero stderr on success');
    assert.equal(res.stdout.trim(), '{}', 'Hook stdout must be strict protojson {}');
    assert.ok(res.elapsedMs < 1500, `Hook should be fast, took ${res.elapsedMs.toFixed(0)}ms`);

    const autoDark = JSON.parse(
      fs.readFileSync(path.join(bundleDir, 'themes', 'season-auto-dark.json'), 'utf8'),
    );
    const autoLight = JSON.parse(
      fs.readFileSync(path.join(bundleDir, 'themes', 'season-auto-light.json'), 'utf8'),
    );

    assert.equal(autoDark.id, 'season-auto-dark');
    assert.equal(autoDark.label, 'Four Seasons (Auto)');
    assert.equal(autoDark.wallpapers.home.src, 'assets/summer-home-dark.svg');
    assert.equal(autoDark.wallpapers.chatColumn.src, 'assets/summer-composer-dark.svg');

    assert.equal(autoLight.id, 'season-auto-light');
    assert.equal(autoLight.label, 'Four Seasons (Auto)');
    assert.equal(autoLight.wallpapers.home.src, 'assets/summer-home-light.svg');
    assert.equal(autoLight.wallpapers.chatColumn.src, 'assets/summer-composer-light.svg');

    // Second invocation for same season must be idempotent (does not rewrite mtime)
    const mtimeBefore = fs.statSync(path.join(bundleDir, 'themes', 'season-auto-dark.json')).mtimeMs;
    const res2 = runSync(bundleDir, ['--hook', '--date', '2026-07-16'], {
      env: { PLUGIN_DATA: pluginDataDir },
      stdin: hookPayload,
    });
    const mtimeAfter = fs.statSync(path.join(bundleDir, 'themes', 'season-auto-dark.json')).mtimeMs;

    assert.equal(res2.status, 0);
    assert.equal(res2.stdout.trim(), '{}');
    assert.equal(mtimeAfter, mtimeBefore, 'Idempotent hook run should skip rewriting unchanged auto theme');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('SessionStart --hook fails open with {} and exit 0 even when themes dir is missing or config is corrupt', () => {
  const { root, bundleDir, pluginDataDir } = makeTempBundle('2026-04-10');
  try {
    // Write corrupt config JSON
    fs.writeFileSync(path.join(pluginDataDir, 'season-config.json'), '{broken json', 'utf8');
    // Remove themes dir to force an internal error
    fs.rmSync(path.join(bundleDir, 'themes'), { recursive: true, force: true });

    const res = runSync(bundleDir, ['--hook'], {
      env: { PLUGIN_DATA: pluginDataDir },
      stdin: '{not-json',
    });

    assert.equal(res.status, 0);
    assert.equal(res.stdout.trim(), '{}');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('CLI supports --set-season, --calendar, --hemisphere, --status, --dry-run, and .state fallback', () => {
  const { root, bundleDir } = makeTempBundle('2026-04-10'); // Built as spring
  try {
    // Without PLUGIN_DATA, falls back to <pluginDir>/.state/season-config.json
    const envNoPluginData = { PLUGIN_DATA: '' };

    // Dry-run should not mutate files
    const dry = runSync(bundleDir, ['--set-season', 'autumn', '--dry-run'], { env: envNoPluginData });
    assert.equal(dry.status, 0);
    const dryOut = JSON.parse(dry.stdout);
    assert.equal(dryOut.configSaved, false);
    assert.equal(dryOut.sync.dryRun, true);
    assert.equal(dryOut.sync.targetSeason, 'autumn');
    assert.equal(fs.existsSync(path.join(bundleDir, '.state', 'season-config.json')), false);

    // Real --set-season winter persists config & updates auto theme
    const setWinter = runSync(bundleDir, ['--set-season', 'winter'], { env: envNoPluginData });
    assert.equal(setWinter.status, 0);
    const winterOut = JSON.parse(setWinter.stdout);
    assert.equal(winterOut.configSaved, true);
    assert.equal(winterOut.resolved.season, 'winter');
    assert.equal(fs.existsSync(path.join(bundleDir, '.state', 'season-config.json')), true);

    // Switch back to auto + solar-terms + south hemisphere on 2026-02-04 (Start of Spring -> north spring -> south autumn)
    const setSolar = runSync(
      bundleDir,
      ['--set-season', 'auto', '--calendar', 'solar-terms', '--hemisphere', 'south', '--date', '2026-02-04'],
      { env: envNoPluginData },
    );
    assert.equal(setSolar.status, 0);
    const solarOut = JSON.parse(setSolar.stdout);
    assert.equal(solarOut.resolved.season, 'autumn');

    // --status reports in-sync state in pure English (zero CJK)
    const status = runSync(bundleDir, ['--status', '--date', '2026-02-04'], { env: envNoPluginData });
    assert.equal(status.status, 0);
    assert.equal(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(status.stdout), false, '--status must contain zero CJK');
    const statusOut = JSON.parse(status.stdout);
    assert.equal(statusOut.config.calendar, 'solar-terms');
    assert.equal(statusOut.config.hemisphere, 'south');
    assert.equal(statusOut.resolved.solarTerm.name, 'Start of Spring');
    assert.equal(statusOut.autoPresetOnDisk.dark, 'autumn');
    assert.equal(statusOut.autoPresetOnDisk.light, 'autumn');
    assert.equal(statusOut.autoPresetOnDisk.inSync, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('SessionStart --hook with PLUGIN_DATA honors CLI settings saved in .state/ and prefers newer config', () => {
  const { root, bundleDir, pluginDataDir } = makeTempBundle('2026-07-15'); // Built as summer
  try {
    // 1. User runs CLI from normal shell (no PLUGIN_DATA) to set winter + solar-terms
    const cliRes = runSync(
      bundleDir,
      ['--set-season', 'winter', '--calendar', 'solar-terms'],
      { env: { PLUGIN_DATA: '' } },
    );
    assert.equal(cliRes.status, 0);
    assert.equal(fs.existsSync(path.join(bundleDir, '.state', 'season-config.json')), true);
    assert.equal(fs.existsSync(path.join(pluginDataDir, 'season-config.json')), false);

    // 2. Subsequent SessionStart --hook runs with PLUGIN_DATA set on a summer date (2026-07-15).
    // Must honor `.state/season-config.json` (override: winter) instead of overwriting with summer!
    const hookRes1 = runSync(bundleDir, ['--hook', '--date', '2026-07-15'], {
      env: { PLUGIN_DATA: pluginDataDir },
      stdin: JSON.stringify({ conversationId: 'conv-split-1', hookEventName: 'SessionStart' }),
    });
    assert.equal(hookRes1.status, 0);
    assert.equal(hookRes1.stdout.trim(), '{}');

    const autoDark1 = JSON.parse(
      fs.readFileSync(path.join(bundleDir, 'themes', 'season-auto-dark.json'), 'utf8'),
    );
    assert.equal(
      autoDark1.wallpapers.home.src,
      'assets/winter-home-dark.svg',
      'Hook must preserve winter override written to .state/ by CLI',
    );

    // 3. When BOTH files exist, newer one wins: write an older config in PLUGIN_DATA (spring)
    // while `.state/` has a newer timestamp (winter).
    const olderTime = new Date('2025-01-01T00:00:00Z');
    const pluginDataCfg = path.join(pluginDataDir, 'season-config.json');
    fs.writeFileSync(
      pluginDataCfg,
      JSON.stringify({
        override: 'spring',
        calendar: 'meteorological',
        hemisphere: 'north',
        updatedAt: olderTime.toISOString(),
      }),
      'utf8',
    );
    fs.utimesSync(pluginDataCfg, olderTime, olderTime);

    const hookRes2 = runSync(bundleDir, ['--hook', '--date', '2026-07-15'], {
      env: { PLUGIN_DATA: pluginDataDir },
      stdin: '{}',
    });
    assert.equal(hookRes2.status, 0);
    const autoDark2 = JSON.parse(
      fs.readFileSync(path.join(bundleDir, 'themes', 'season-auto-dark.json'), 'utf8'),
    );
    assert.equal(
      autoDark2.wallpapers.home.src,
      'assets/winter-home-dark.svg',
      'Newer .state/ config must win over older PLUGIN_DATA config',
    );

    // 4. Conversely, if PLUGIN_DATA is newer (autumn), PLUGIN_DATA wins!
    const futureTime = new Date(Date.now() + 60_000);
    fs.writeFileSync(
      pluginDataCfg,
      JSON.stringify({
        override: 'autumn',
        calendar: 'meteorological',
        hemisphere: 'north',
        updatedAt: futureTime.toISOString(),
      }),
      'utf8',
    );
    fs.utimesSync(pluginDataCfg, futureTime, futureTime);

    const hookRes3 = runSync(bundleDir, ['--hook', '--date', '2026-07-15'], {
      env: { PLUGIN_DATA: pluginDataDir },
      stdin: '{}',
    });
    assert.equal(hookRes3.status, 0);
    const autoDark3 = JSON.parse(
      fs.readFileSync(path.join(bundleDir, 'themes', 'season-auto-dark.json'), 'utf8'),
    );
    assert.equal(
      autoDark3.wallpapers.home.src,
      'assets/autumn-home-dark.svg',
      'Newer PLUGIN_DATA config must win over older .state/ config',
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
