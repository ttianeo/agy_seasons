#!/usr/bin/env node
/**
 * Safe plugin installer for `agy-seasons` ("Four Seasons Composer").
 *
 * 1. Builds the plugin bundle cleanly in a temporary staging directory
 *    (so `npx` and read-only global installs never mutate the package directory).
 * 2. Runs strict offline validation; aborts if any check fails.
 * 3. Syncs the bundle into `%USERPROFILE%\.gemini\config\plugins\agy-seasons\`
 *    (or `~/.gemini/config/plugins/agy-seasons/` on POSIX), preserving `.state/` if present.
 * 4. NEVER reads, opens, or touches `~/.gemini/config/config.json`.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { buildPlugin } from './build.mjs';
import { validatePluginBundle } from './validate.mjs';

export const PLUGIN_DIR_NAME = 'agy-seasons';

export function getInstallTargetDir() {
  return path.join(os.homedir(), '.gemini', 'config', 'plugins', PLUGIN_DIR_NAME);
}

function copyDirectoryRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirectoryRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function syncBundlePreservingState(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });

  // Remove stale top-level entries in target directory while preserving `.state/`
  for (const entry of fs.readdirSync(destDir, { withFileTypes: true })) {
    if (entry.name === '.state') continue;
    fs.rmSync(path.join(destDir, entry.name), { recursive: true, force: true });
  }

  copyDirectoryRecursive(srcDir, destDir);
}

export function installPlugin({ targetDir = getInstallTargetDir(), stagingDir, quiet = false } = {}) {
  const ownsStagingDir = !stagingDir;
  const buildDir = stagingDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-build-'));

  try {
    // Step 1: Build cleanly in a staging directory (safe for read-only npx/global caches)
    const { resolved } = buildPlugin({ outDir: buildDir, quiet: true });

    // Step 2: Validate strictly before touching user plugin folder
    const validation = validatePluginBundle(buildDir);
    if (!validation.ok) {
      const details = validation.errors.map((e) => `  - ${e}`).join('\n');
      throw new Error(`Refusing to install: validation failed:\n${details}`);
    }

    // Step 3: Clean sync to ~/.gemini/config/plugins/agy-seasons (preserving .state/)
    syncBundlePreservingState(buildDir, targetDir);

    if (!quiet) {
      console.log('');
      console.log(`Prepared agy-seasons bundle (initial season: ${resolved.season}, ${resolved.dateIso})`);
      console.log(`Installed agy-seasons -> ${targetDir}`);
      console.log('Preserved .state/ configuration (if present) and did NOT touch config.json.');
      console.log('');
      console.log('Next steps in Antigravity Desktop:');
      console.log('  1. Open [Four Seasons Composer](customization://agy-seasons)');
      console.log('     (If the newly created folder shows "No plugin found", refresh the UI or restart Antigravity Desktop once.)');
      console.log('  2. Under Themes, click Apply on "Four Seasons (Auto)" or any single season card.');
      console.log('  3. You can switch themes or revert to Default anytime under Settings > Appearance > Preset.');
    }

    return { targetDir, validation };
  } finally {
    if (ownsStagingDir) {
      fs.rmSync(buildDir, { recursive: true, force: true });
    }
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
  try {
    installPlugin();
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
