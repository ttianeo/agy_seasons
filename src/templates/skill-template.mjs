/**
 * Generates `skills/season-control/SKILL.md` for the `agy-seasons` plugin.
 */

export function buildSkillMarkdown() {
  return `---
name: season-control
description: >-
  Control, preview, and configure the Four Seasons Composer Antigravity Desktop
  theme plugin. Use when the user asks to open the Four Seasons control panel,
  switch seasons (spring, summer, autumn, winter), restore automatic seasonal
  switching, change the seasonal calendar (meteorological, 24 solar terms, or
  astronomical), switch hemisphere (north or south), test a date, or check the
  current season theme status.
---

# Four Seasons Composer Control

Manage the \`agy-seasons\` seasonal theme bundle using the bundled
lightweight **Four Seasons** control panel or the \`scripts/sync-season.mjs\` utility.

## Lightweight UI Control Panel

This plugin bundles a lightweight MCP App panel (\`open_season_panel\` tool on the
\`agy-seasons-panel\` server, also available from the side pane **+** menu as
**Four Seasons**). When the user asks to open the season panel or wants a visual
switcher for season, calendar, and hemisphere, call \`open_season_panel\` with \`{}\`.

## Available Theme Presets

- **Auto-rotating preset**: \`Four Seasons (Auto)\` (\`season-auto-dark\`, \`season-auto-light\`) — automatically synced on \`SessionStart\` by \`hooks.json\` and updated on demand by \`scripts/sync-season.mjs\`.
- **Standalone seasonal presets** (instant 1-click switch on the plugin page):
  - \`Four Seasons: Spring\` (cherry blossoms, floating petals, soft pink glow)
  - \`Four Seasons: Summer\` (fireflies and water ripples in Dark mode / warm sunbeams and light spots in Light mode)
  - \`Four Seasons: Autumn\` (falling maple and autumn leaves with a warm sunset glow)
  - \`Four Seasons: Winter\` (falling snowflakes, frost shimmer, and gentle winter light)

## Operating Commands

Locate the installed plugin directory (typically \`~/.gemini/config/plugins/agy-seasons\` on macOS/Linux or \`%USERPROFILE%\\.gemini\\config\\plugins\\agy-seasons\` on Windows) and run \`scripts/sync-season.mjs\` with Node.js:

\`\`\`bash
# Inspect current configuration, resolved season, and auto-preset sync status
node scripts/sync-season.mjs --status

# Manually preview or pin a specific season on the Auto preset
node scripts/sync-season.mjs --set-season spring
node scripts/sync-season.mjs --set-season summer
node scripts/sync-season.mjs --set-season autumn
node scripts/sync-season.mjs --set-season winter

# Restore automatic date-based seasonal switching
node scripts/sync-season.mjs --set-season auto

# Switch seasonal calendar rule
node scripts/sync-season.mjs --calendar meteorological   # Mar-May / Jun-Aug / Sep-Nov / Dec-Feb (default)
node scripts/sync-season.mjs --calendar solar-terms      # 24 solar terms: Start of Spring / Start of Summer / Start of Autumn / Start of Winter
node scripts/sync-season.mjs --calendar astronomical     # Equinoxes & Solstices

# Switch hemisphere
node scripts/sync-season.mjs --hemisphere north
node scripts/sync-season.mjs --hemisphere south

# Test a date without modifying files
node scripts/sync-season.mjs --date 2026-02-04 --calendar solar-terms --dry-run
\`\`\`

On Windows PowerShell, execute the exact same \`node\` command from the plugin directory (or pass the full path to \`sync-season.mjs\`).

## Guardrails & User Guidance

1. **NEVER read or modify \`~/.gemini/config/config.json\`** and never invoke restricted mutation RPCs (\`JetboxWriteState\`, \`DeletePlugin\`, \`InstallCustomization\`).
2. **Never claim to switch the active desktop preset automatically on first install**: Antigravity Desktop requires the user to click **Apply** on their chosen preset.
3. Always link the plugin page using the exact install directory identifier:
   \`[Four Seasons Composer](customization://agy-seasons)\`
   (Never emit \`plugin://\` or \`plugins://\` links.)
4. After updating the Auto preset via \`sync-season.mjs\`, tell the user:
   - Which season and calendar rule are now active.
   - Open [Four Seasons Composer](customization://agy-seasons) and click **Apply** under **Themes** on \`Four Seasons (Auto)\` (or any standalone seasonal card) if the theme is not yet applied or needs a refresh.
   - They can also switch presets or revert to \`Default\` anytime under **Settings > Appearance > Preset**.
`;
}
