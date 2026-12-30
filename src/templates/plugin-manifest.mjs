/**
 * Generates `plugin.json` using strictly allowed top-level manifest fields
 * per the Antigravity Plugin specification.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_JSON_PATH = path.resolve(__dirname, '..', '..', 'package.json');

export function readPackageVersion() {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  if (typeof pkg.version !== 'string' || pkg.version.trim().length === 0) {
    throw new Error(`Invalid or missing "version" field in ${PACKAGE_JSON_PATH}`);
  }
  return pkg.version.trim();
}

export const ALLOWED_PLUGIN_MANIFEST_FIELDS = Object.freeze([
  'name',
  'description',
  'logo',
  'suggestedPrompts',
  'displayName',
  'version',
  'author',
  'homepage',
  'repository',
  'disabled',
]);

export function buildPluginManifest() {
  return {
    name: 'agy-seasons',
    displayName: 'Four Seasons Composer',
    description:
      'Adds seasonal colors and gentle animations around the Antigravity Desktop input box for Spring, Summer, Autumn, and Winter, with Dark and Light modes and automatic date-based switching.',
    logo: 'assets/logo.svg',
    version: readPackageVersion(),
    author: {
      name: 'tianeo',
      url: 'https://github.com/ttianeo',
    },
    homepage: 'https://github.com/ttianeo/agy_seasons',
    repository: 'https://github.com/ttianeo/agy_seasons',
    suggestedPrompts: [
      'Switch the input box theme to winter',
      'Use the 24 solar terms calendar for automatic seasons',
      'Show my current season theme status',
    ],
  };
}
