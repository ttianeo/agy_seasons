/**
 * Generates `hooks.json` following the exact Antigravity Lifecycle Hooks schema
 * (`agy-customizations/docs/hooks.md`):
 * - Top-level keys are hook names.
 * - `SessionStart` is a flat array of command handler objects (no `matcher` wrapper).
 * - Working directory is the plugin root containing `hooks.json`.
 */

export function buildHooksConfig() {
  return {
    'agy-seasons-sync': {
      SessionStart: [
        {
          type: 'command',
          command: 'node scripts/sync-season.mjs --hook',
          timeout: 5,
        },
      ],
    },
  };
}
