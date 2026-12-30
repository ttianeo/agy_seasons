import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { DIST_DIR, REPO_ROOT, buildPlugin } from '../scripts/build.mjs';
import { buildPreview } from '../scripts/build-preview.mjs';
import { buildPluginManifest } from '../src/templates/plugin-manifest.mjs';
import {
  CJK_CHAR_REGEX,
  README_EN_SWITCHER,
  README_ZH_SWITCHER,
  validatePluginBundle,
  validateSvgContent,
} from '../scripts/validate.mjs';

test('validateSvgContent rejects unsafe or malformed SVG payloads', () => {
  const validStatic = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';
  assert.equal(validateSvgContent(validStatic, { requireAnimation: false }).ok, true);
  assert.equal(validateSvgContent(validStatic, { requireAnimation: true }).ok, false);

  const withScript = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
  assert.equal(validateSvgContent(withScript).ok, false);

  const withDoctype = '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" ""><svg xmlns="http://www.w3.org/2000/svg"/>';
  assert.equal(validateSvgContent(withDoctype).ok, false);

  const withEvent = '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect width="1" height="1"/></svg>';
  assert.equal(validateSvgContent(withEvent).ok, false);

  const withExternalHref = '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/a.png"/></svg>';
  assert.equal(validateSvgContent(withExternalHref).ok, false);

  const withCssImport =
    '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url("https://evil.example/x.css");</style></svg>';
  assert.equal(validateSvgContent(withCssImport).ok, false);

  const unclosedTag = '<svg xmlns="http://www.w3.org/2000/svg"><g><rect width="1" height="1"/></svg>';
  assert.equal(validateSvgContent(unclosedTag).ok, false);

  const missingXmlns = '<svg viewBox="0 0 10 10"><rect width="1" height="1"/></svg>';
  assert.equal(validateSvgContent(missingXmlns).ok, false);
});

test('built plugin bundle passes full manifest, hooks, skill, theme, WCAG, pure-English, README, and 25-SVG compliance validation', () => {
  buildPlugin({ outDir: DIST_DIR, quiet: true });

  const validation = validatePluginBundle(DIST_DIR);
  assert.equal(
    validation.ok,
    true,
    `Bundle validation failed:\n${validation.errors.join('\n')}`,
  );
  assert.equal(validation.summary.themesChecked, 10);
  assert.equal(validation.summary.svgsChecked, 25);

  const assetsDir = path.join(DIST_DIR, 'assets');
  const svgFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.svg'));
  assert.equal(svgFiles.length, 25, 'Expected 24 seasonal wallpaper SVGs + 1 logo.svg');

  // Verify exact English plugin displayName, version parity, and theme labels
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'plugin.json'), 'utf8'));
  assert.equal(manifest.displayName, 'Four Seasons Composer');
  assert.equal(manifest.version, pkg.version);
  assert.equal(buildPluginManifest().version, pkg.version);
  assert.equal(manifest.suggestedPrompts.length, 3);
  assert.equal(CJK_CHAR_REGEX.test(JSON.stringify(manifest)), false);

  const expectedLabels = {
    'season-auto-dark.json': 'Four Seasons (Auto)',
    'season-auto-light.json': 'Four Seasons (Auto)',
    'season-spring-dark.json': 'Four Seasons: Spring',
    'season-spring-light.json': 'Four Seasons: Spring',
    'season-summer-dark.json': 'Four Seasons: Summer',
    'season-summer-light.json': 'Four Seasons: Summer',
    'season-autumn-dark.json': 'Four Seasons: Autumn',
    'season-autumn-light.json': 'Four Seasons: Autumn',
    'season-winter-dark.json': 'Four Seasons: Winter',
    'season-winter-light.json': 'Four Seasons: Winter',
  };
  for (const [file, label] of Object.entries(expectedLabels)) {
    const theme = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'themes', file), 'utf8'));
    assert.equal(theme.label, label, `Unexpected label in themes/${file}`);
  }

  // Verify README.md and README_zh.md are copied verbatim and mutually linked
  const rootEn = fs.readFileSync(path.join(REPO_ROOT, 'README.md'), 'utf8');
  const distEn = fs.readFileSync(path.join(DIST_DIR, 'README.md'), 'utf8');
  const rootZh = fs.readFileSync(path.join(REPO_ROOT, 'README_zh.md'), 'utf8');
  const distZh = fs.readFileSync(path.join(DIST_DIR, 'README_zh.md'), 'utf8');

  assert.equal(distEn, rootEn, 'dist/agy-seasons/README.md must match workspace README.md verbatim');
  assert.equal(distZh, rootZh, 'dist/agy-seasons/README_zh.md must match workspace README_zh.md verbatim');
  assert.ok(distEn.includes(README_EN_SWITCHER), 'README.md must link to ./README_zh.md');
  assert.ok(distZh.includes(README_ZH_SWITCHER), 'README_zh.md must link to ./README.md');
});

test('validatePluginBundle rejects CJK characters in plugin files and missing/unlinked README files', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-cjk-test-'));
  const bundleDir = path.join(tmpRoot, 'agy-seasons');
  try {
    buildPlugin({ outDir: bundleDir, quiet: true });

    // Inject a CJK character into plugin.json
    const manifestPath = path.join(bundleDir, 'plugin.json');
    const origManifest = fs.readFileSync(manifestPath, 'utf8');
    fs.writeFileSync(manifestPath, origManifest.replace('Four Seasons Composer', 'Four Seasons \u56db\u5b63'), 'utf8');
    const cjkManifestCheck = validatePluginBundle(bundleDir);
    assert.equal(cjkManifestCheck.ok, false);
    assert.ok(cjkManifestCheck.errors.some((e) => e.includes('plugin.json') && e.includes('CJK')));
    fs.writeFileSync(manifestPath, origManifest, 'utf8');

    // Inject a CJK character into README.md body (outside top switcher)
    const readmeEnPath = path.join(bundleDir, 'README.md');
    const origEn = fs.readFileSync(readmeEnPath, 'utf8');
    fs.writeFileSync(readmeEnPath, origEn + '\n\u6d4b\u8bd5\n', 'utf8');
    const cjkReadmeCheck = validatePluginBundle(bundleDir);
    assert.equal(cjkReadmeCheck.ok, false);
    assert.ok(cjkReadmeCheck.errors.some((e) => e.includes('README.md') && e.includes('CJK')));
    fs.writeFileSync(readmeEnPath, origEn, 'utf8');

    // Remove README_zh.md
    fs.rmSync(path.join(bundleDir, 'README_zh.md'));
    const missingZhCheck = validatePluginBundle(bundleDir);
    assert.equal(missingZhCheck.ok, false);
    assert.ok(missingZhCheck.errors.some((e) => e.includes('README_zh.md')));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('version parity is enforced across plugin manifest, validator, and preview HTML', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-version-test-'));
  const bundleDir = path.join(tmpRoot, 'agy-seasons');
  const previewPath = path.join(tmpRoot, 'preview', 'index.html');
  try {
    buildPlugin({ outDir: bundleDir, quiet: true });
    buildPreview({ bundleDir, outPath: previewPath, quiet: true });

    const previewHtml = fs.readFileSync(previewPath, 'utf8');
    assert.ok(
      previewHtml.includes(`agy-seasons · v${pkg.version}`),
      `Preview HTML must display package version v${pkg.version}`,
    );

    const manifestPath = path.join(bundleDir, 'plugin.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.version = '0.0.0-mismatch';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    const mismatchCheck = validatePluginBundle(bundleDir);
    assert.equal(mismatchCheck.ok, false);
    assert.ok(
      mismatchCheck.errors.some((e) => e.includes('plugin.json') && e.includes('package.json version')),
      `Expected version mismatch error, got: ${mismatchCheck.errors.join('; ')}`,
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
