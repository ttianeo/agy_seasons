import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AUTO_THEME_LABEL,
  CORE_SEED_KEYS,
  EXTRA_SEED_KEYS,
  SEASON_IDS,
  SYNTAX_KEYS,
  THEME_MODES,
  buildThemeDefinition,
} from '../src/palettes/seasons.mjs';
import {
  RESERVED_THEME_LABELS,
  auditThemeWcag,
  parseHexColor,
} from '../scripts/validate.mjs';

test('all 8 seasonal palettes have strictly opaque core seeds and valid extra/syntax tokens', () => {
  assert.ok(
    !RESERVED_THEME_LABELS.has(AUTO_THEME_LABEL),
    `Auto label "${AUTO_THEME_LABEL}" must not collide with built-in labels`,
  );
  for (const season of SEASON_IDS) {
    for (const mode of THEME_MODES) {
      const theme = buildThemeDefinition(season, mode);

      assert.ok(
        !RESERVED_THEME_LABELS.has(theme.label),
        `Label "${theme.label}" must not collide with built-in labels`,
      );

      for (const key of CORE_SEED_KEYS) {
        const parsed = parseHexColor(theme.seeds[key]);
        assert.ok(parsed, `${theme.id} core seed ${key} must be valid hex`);
        assert.equal(
          parsed.isOpaqueFormat,
          true,
          `${theme.id} core seed ${key} ("${theme.seeds[key]}") must be strictly opaque #rgb/#rrggbb`,
        );
      }

      for (const key of EXTRA_SEED_KEYS) {
        const parsed = parseHexColor(theme.seeds[key]);
        assert.ok(parsed, `${theme.id} extra seed ${key} ("${theme.seeds[key]}") must be valid hex`);
      }

      for (const key of SYNTAX_KEYS) {
        const parsed = parseHexColor(theme.syntax[key]);
        assert.ok(parsed, `${theme.id} syntax.${key} ("${theme.syntax[key]}") must be valid hex`);
      }
    }
  }
});

test('all 8 seasonal palettes pass WCAG AA contrast thresholds including worst-case card backing', () => {
  for (const season of SEASON_IDS) {
    for (const mode of THEME_MODES) {
      const theme = buildThemeDefinition(season, mode);
      const audit = auditThemeWcag(theme, theme.id);
      assert.equal(
        audit.ok,
        true,
        `${theme.id} WCAG failures:\n${audit.errors.join('\n')}`,
      );
      assert.ok(audit.metrics['foreground/background'] >= 4.5);
      assert.ok(audit.metrics['foreground/card(bg)'] >= 4.5);
      assert.ok(audit.metrics['foreground/cardStrong(bg)'] >= 4.5);
      assert.ok(audit.metrics['foreground/card(worst-case)'] >= 4.5);
      assert.ok(audit.metrics['primaryForeground/primary'] >= 4.5);
      assert.ok(audit.metrics['codeForeground/card(worst-case)'] >= 3.0);
      assert.ok(audit.metrics['link/card(worst-case)'] >= 3.0);
      assert.ok(audit.metrics['syntax.comment/card(worst-case)'] >= 3.0);
    }
  }
});

test('auditThemeWcag rejects low-contrast theme palettes', () => {
  const bad = buildThemeDefinition('spring', 'dark');
  bad.seeds.foreground = '#241d26';
  const result = auditThemeWcag(bad, 'bad-theme');
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('foreground/background')));
});
