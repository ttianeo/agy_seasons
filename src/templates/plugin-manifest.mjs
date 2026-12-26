/**
 * Generates `plugin.json` using strictly allowed top-level manifest fields
 * per the Antigravity Plugin specification.
 */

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
    version: '0.1.0',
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
