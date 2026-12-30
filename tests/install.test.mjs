import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { installPlugin } from '../scripts/install.mjs';
import { validatePluginBundle } from '../scripts/validate.mjs';

test('installPlugin builds in staging, installs valid bundle, cleans stale files, and preserves .state/', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-install-test-'));
  const targetDir = path.join(tmpRoot, 'agy-seasons');
  try {
    // Seed existing user state and a stale file before installation
    const stateDir = path.join(targetDir, '.state');
    const stateFile = path.join(stateDir, 'season-config.json');
    const staleFile = path.join(targetDir, 'obsolete-file.txt');
    fs.mkdirSync(stateDir, { recursive: true });
    const savedState = JSON.stringify({
      override: 'winter',
      calendar: 'solar-terms',
      hemisphere: 'south',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    fs.writeFileSync(stateFile, savedState, 'utf8');
    fs.writeFileSync(staleFile, 'stale', 'utf8');

    const { validation } = installPlugin({ targetDir, quiet: true });
    assert.equal(validation.ok, true);
    assert.equal(validatePluginBundle(targetDir).ok, true);

    // Stale file removed; .state/ preserved verbatim
    assert.equal(fs.existsSync(staleFile), false, 'Stale top-level files should be removed on reinstall');
    assert.equal(fs.existsSync(stateFile), true, '.state/season-config.json must be preserved');
    assert.equal(fs.readFileSync(stateFile, 'utf8'), savedState);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
