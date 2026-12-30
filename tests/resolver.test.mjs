import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { getSolarLongitude, getSolarTerm, resolveSeason } from '../src/season/resolver.mjs';
import { resolveSeasonInline } from '../src/runtime/sync-season.mjs';
import { buildPlugin } from '../scripts/build.mjs';

test('meteorological seasons (northern hemisphere) across all 12 months', () => {
  const cases = [
    ['2026-01-15', 'winter'],
    ['2026-02-28', 'winter'],
    ['2024-02-29', 'winter'], // Leap year
    ['2026-03-01', 'spring'],
    ['2026-04-15', 'spring'],
    ['2026-05-31', 'spring'],
    ['2026-06-01', 'summer'],
    ['2026-07-15', 'summer'],
    ['2026-08-31', 'summer'],
    ['2026-09-01', 'autumn'],
    ['2026-10-15', 'autumn'],
    ['2026-11-30', 'autumn'],
    ['2026-12-01', 'winter'],
    ['2026-12-31', 'winter'],
  ];

  for (const [date, expected] of cases) {
    const res = resolveSeason({ date, calendar: 'meteorological', hemisphere: 'north' });
    assert.equal(res.season, expected, `meteorological north ${date}`);
    assert.equal(res.source, 'meteorological');

    // Verify self-contained runtime parity
    const runtimeRes = resolveSeasonInline({ date, calendar: 'meteorological', hemisphere: 'north' });
    assert.equal(runtimeRes.season, expected, `runtime parity ${date}`);
  }
});

test('southern hemisphere flips seasons by 6 months', () => {
  assert.equal(resolveSeason({ date: '2026-01-15', hemisphere: 'south' }).season, 'summer');
  assert.equal(resolveSeason({ date: '2026-04-15', hemisphere: 'south' }).season, 'autumn');
  assert.equal(resolveSeason({ date: '2026-07-15', hemisphere: 'south' }).season, 'winter');
  assert.equal(resolveSeason({ date: '2026-10-15', hemisphere: 'south' }).season, 'spring');
});

test('24 solar terms (Start of Spring / Start of Summer / Start of Autumn / Start of Winter) boundary dates for 2026', () => {
  // 2026 boundary dates (CST):
  // Start of Spring: Feb 4 -> Feb 3 is winter, Feb 4 is spring
  // Start of Summer: May 5 -> May 4 is spring, May 5 is summer
  // Start of Autumn: Aug 7 -> Aug 6 is summer, Aug 7 is autumn
  // Start of Winter: Nov 7 -> Nov 6 is autumn, Nov 7 is winter
  const cases = [
    ['2026-02-03', 'winter'],
    ['2026-02-04', 'spring'],
    ['2026-05-04', 'spring'],
    ['2026-05-05', 'summer'],
    ['2026-08-06', 'summer'],
    ['2026-08-07', 'autumn'],
    ['2026-11-06', 'autumn'],
    ['2026-11-07', 'winter'],
  ];

  for (const [date, expected] of cases) {
    const res = resolveSeason({ date, calendar: 'solar-terms', hemisphere: 'north' });
    assert.equal(
      res.season,
      expected,
      `solar-terms ${date} (lon=${res.solarLongitudeDeg}°, term=${res.solarTerm.name})`,
    );
    const runtimeRes = resolveSeasonInline({ date, calendar: 'solar-terms', hemisphere: 'north' });
    assert.equal(runtimeRes.season, expected, `runtime solar-terms parity ${date}`);
  }
});

test('astronomical equinoxes & solstices boundaries', () => {
  assert.equal(resolveSeason({ date: '2026-03-19', calendar: 'astronomical' }).season, 'winter');
  assert.equal(resolveSeason({ date: '2026-03-21', calendar: 'astronomical' }).season, 'spring');
  assert.equal(resolveSeason({ date: '2026-06-20', calendar: 'astronomical' }).season, 'spring');
  assert.equal(resolveSeason({ date: '2026-06-22', calendar: 'astronomical' }).season, 'summer');
  assert.equal(resolveSeason({ date: '2026-09-22', calendar: 'astronomical' }).season, 'summer');
  assert.equal(resolveSeason({ date: '2026-09-24', calendar: 'astronomical' }).season, 'autumn');
  assert.equal(resolveSeason({ date: '2026-12-20', calendar: 'astronomical' }).season, 'autumn');
  assert.equal(resolveSeason({ date: '2026-12-22', calendar: 'astronomical' }).season, 'winter');
});

test('manual override takes precedence over calendar and hemisphere', () => {
  const res = resolveSeason({
    date: '2026-07-15',
    calendar: 'meteorological',
    hemisphere: 'south',
    override: 'spring',
  });
  assert.equal(res.season, 'spring');
  assert.equal(res.source, 'override');
});

test('solar longitude accuracy and solar term lookup', () => {
  const vernal = getSolarLongitude(new Date('2026-03-20T14:46:00Z'));
  assert.ok(vernal < 0.5 || vernal > 359.5, `Expected ~0° at vernal equinox, got ${vernal}`);
  assert.equal(getSolarTerm(315.1).name, 'Start of Spring');
  assert.equal(getSolarTerm(45.1).name, 'Start of Summer');
  assert.equal(getSolarTerm(135.1).name, 'Start of Autumn');
  assert.equal(getSolarTerm(225.1).name, 'Start of Winter');
});

test('invalid dates and invalid enum arguments throw clear errors', () => {
  assert.throws(() => resolveSeason({ date: '2026-02-30' }), /Invalid calendar date/);
  assert.throws(() => resolveSeason({ date: 'not-a-date' }), /Invalid date string/);
  assert.throws(() => resolveSeason({ calendar: 'lunar' }), /Invalid calendar/);
  assert.throws(() => resolveSeason({ hemisphere: 'east' }), /Invalid hemisphere/);
  assert.throws(() => resolveSeason({ override: 'monsoon' }), /Invalid override/);
});

test('bundled scripts/sync-season.mjs is self-contained and matches src/season/resolver.mjs', async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-parity-'));
  const bundleDir = path.join(tmpRoot, 'agy-seasons');
  try {
    buildPlugin({ outDir: bundleDir, date: '2026-04-15', quiet: true });
    const builtScriptPath = path.join(bundleDir, 'scripts', 'sync-season.mjs');
    const builtSource = fs.readFileSync(builtScriptPath, 'utf8');

    assert.equal(/\bfrom\s+['"]\.\.\/season\/resolver\.mjs['"]/.test(builtSource), false);
    assert.equal(builtSource.includes('BEGIN_RESOLVER_IMPORT'), false);
    assert.equal(builtSource.includes('BEGIN_INLINED_RESOLVER'), true);

    const builtMod = await import(pathToFileURL(builtScriptPath).href);
    assert.equal(typeof builtMod.resolveSeason, 'function');
    assert.equal(typeof builtMod.resolveSeasonInline, 'function');
    assert.equal(typeof builtMod.getSeasonStatus, 'function');
    assert.equal(typeof builtMod.applySeasonSettings, 'function');

    const cases = [
      { date: '2026-02-04', calendar: 'solar-terms', hemisphere: 'north' },
      { date: '2026-02-04', calendar: 'solar-terms', hemisphere: 'south' },
      { date: '2026-06-22', calendar: 'astronomical', hemisphere: 'north' },
      { date: new Date('2026-10-15T12:00:00Z'), calendar: 'meteorological', hemisphere: 'south' },
      { date: '2026-07-15', calendar: 'meteorological', hemisphere: 'north', override: 'winter' },
    ];
    for (const opts of cases) {
      assert.deepEqual(builtMod.resolveSeason(opts), resolveSeason(opts));
      assert.deepEqual(builtMod.resolveSeasonInline(opts), resolveSeason(opts));
    }

    assert.throws(() => builtMod.resolveSeason({ date: '2026-02-30' }), /Invalid calendar date/);
    assert.throws(() => builtMod.resolveSeason({ calendar: 'lunar' }), /Invalid calendar/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
