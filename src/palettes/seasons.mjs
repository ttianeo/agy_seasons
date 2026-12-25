/**
 * WCAG AA-verified seasonal theme palettes for Antigravity Desktop (`agy-seasons`).
 *
 * Schema rules (per Antigravity Theme Plugin spec):
 * - Core seeds (`background`, `foreground`, `primary`, `primaryForeground`, `codeForeground`)
 *   MUST be opaque `#rrggbb` hex values (no alpha channel).
 * - Extra seeds (`sidebar`, `card`, `homeGlow`, `border`, `cardBorder`, `link`, `success`,
 *   `warning`, `error`, `sidebarStrong`, `cardStrong`, `borderStrong`, `cardBorderStrong`)
 *   accept `#rrggbb` or `#rrggbbaa`.
 * - `syntax` provides all 18 Prism token color overrides.
 */

export const SEASON_IDS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
export const THEME_MODES = Object.freeze(['dark', 'light']);

export const AUTO_THEME_LABEL = 'Four Seasons (Auto)';

export const SEASON_META = Object.freeze({
  spring: Object.freeze({
    id: 'spring',
    label: 'Four Seasons: Spring',
    shortName: 'Spring',
    motif: 'Pink cherry blossoms, floating petals, and soft pink glow',
  }),
  summer: Object.freeze({
    id: 'summer',
    label: 'Four Seasons: Summer',
    shortName: 'Summer',
    motif: 'Glowing night fireflies and water ripples (Dark) / Soft sunbeams and light spots (Light)',
  }),
  autumn: Object.freeze({
    id: 'autumn',
    label: 'Four Seasons: Autumn',
    shortName: 'Autumn',
    motif: 'Falling maple and autumn leaves with a warm sunset glow',
  }),
  winter: Object.freeze({
    id: 'winter',
    label: 'Four Seasons: Winter',
    shortName: 'Winter',
    motif: 'Falling snowflakes, frost shimmer, and gentle winter light',
  }),
});

export const CORE_SEED_KEYS = Object.freeze([
  'background',
  'foreground',
  'primary',
  'primaryForeground',
  'codeForeground',
]);

export const EXTRA_SEED_KEYS = Object.freeze([
  'sidebar',
  'card',
  'homeGlow',
  'border',
  'cardBorder',
  'link',
  'success',
  'warning',
  'error',
  'sidebarStrong',
  'cardStrong',
  'borderStrong',
  'cardBorderStrong',
]);

export const SYNTAX_KEYS = Object.freeze([
  'comment',
  'punctuation',
  'property',
  'deleted',
  'inserted',
  'tag',
  'constant',
  'number',
  'string',
  'attrName',
  'builtin',
  'operator',
  'variable',
  'attrValue',
  'keyword',
  'function',
  'className',
  'regex',
]);

export const SEASON_PALETTES = Object.freeze({
  spring: Object.freeze({
    dark: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#161219',
        foreground: '#f5eaf0',
        primary: '#f08bb2',
        primaryForeground: '#1b0d14',
        codeForeground: '#f6a8c6',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#1c1620e8',
        card: '#211a25d9',
        homeGlow: '#f48fb140',
        border: '#f4a7c62e',
        cardBorder: '#f4a7c65c',
        link: '#f7a5c8',
        success: '#7ee0a8',
        warning: '#f7ca76',
        error: '#ff8da1',
        sidebarStrong: '#1c1620f5',
        cardStrong: '#241c29f2',
        borderStrong: '#f4a7c659',
        cardBorderStrong: '#f4a7c68f',
      }),
      syntax: Object.freeze({
        comment: '#b399a8',
        punctuation: '#ccb6c3',
        property: '#f5a9cb',
        deleted: '#ff8da1',
        inserted: '#7ee0a8',
        tag: '#f79ab8',
        constant: '#e2b6ff',
        number: '#f9c784',
        string: '#9ae6b4',
        attrName: '#f4b8e4',
        builtin: '#8fd9f2',
        operator: '#e8b4cb',
        variable: '#f5eaf0',
        attrValue: '#9ae6b4',
        keyword: '#f08bb2',
        function: '#9cc8ff',
        className: '#fbd38d',
        regex: '#7dd3c8',
      }),
    }),
    light: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#fdf7f9',
        foreground: '#2b1e26',
        primary: '#b83268',
        primaryForeground: '#ffffff',
        codeForeground: '#9e2658',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#f9eef2eb',
        card: '#ffffffe0',
        homeGlow: '#f08bb238',
        border: '#b8326829',
        cardBorder: '#c85a8752',
        link: '#a1255a',
        success: '#187046',
        warning: '#8c5308',
        error: '#b8253f',
        sidebarStrong: '#f8ebf0f7',
        cardStrong: '#fffffff5',
        borderStrong: '#b8326852',
        cardBorderStrong: '#b8326885',
      }),
      syntax: Object.freeze({
        comment: '#6e5664',
        punctuation: '#5c4654',
        property: '#9c2758',
        deleted: '#b8253f',
        inserted: '#187046',
        tag: '#b0285e',
        constant: '#6f329c',
        number: '#9a4f0a',
        string: '#1c6d45',
        attrName: '#8f2d68',
        builtin: '#156082',
        operator: '#703d58',
        variable: '#2b1e26',
        attrValue: '#1c6d45',
        keyword: '#b83268',
        function: '#235399',
        className: '#854c0c',
        regex: '#126863',
      }),
    }),
  }),

  summer: Object.freeze({
    dark: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#0d171a',
        foreground: '#eaf6f4',
        primary: '#46c9b0',
        primaryForeground: '#081c18',
        codeForeground: '#70e0cb',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#101d21e8',
        card: '#132328d9',
        homeGlow: '#46c9b03d',
        border: '#68dec62b',
        cardBorder: '#68dec65c',
        link: '#6ce2cc',
        success: '#7ee69f',
        warning: '#f5d471',
        error: '#ff8f8f',
        sidebarStrong: '#101d21f5',
        cardStrong: '#15272df2',
        borderStrong: '#68dec659',
        cardBorderStrong: '#68dec68f',
      }),
      syntax: Object.freeze({
        comment: '#8eaeb0',
        punctuation: '#aac7c6',
        property: '#6ce2cc',
        deleted: '#ff8f8f',
        inserted: '#7ee69f',
        tag: '#5ed6bf',
        constant: '#b8c4ff',
        number: '#f5d471',
        string: '#9ae8a9',
        attrName: '#7cd9eb',
        builtin: '#7cc7ff',
        operator: '#8cd6cb',
        variable: '#eaf6f4',
        attrValue: '#9ae8a9',
        keyword: '#46c9b0',
        function: '#82c8ff',
        className: '#f5d471',
        regex: '#89f0d8',
      }),
    }),
    light: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#f4fbf9',
        foreground: '#132a2e',
        primary: '#0d7a69',
        primaryForeground: '#ffffff',
        codeForeground: '#0b6b5c',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#eaf5f2eb',
        card: '#ffffffe0',
        homeGlow: '#38bfa638',
        border: '#0d7a6929',
        cardBorder: '#1a8f7c52',
        link: '#0b695b',
        success: '#167042',
        warning: '#875309',
        error: '#b82936',
        sidebarStrong: '#e6f3eff7',
        cardStrong: '#fffffff5',
        borderStrong: '#0d7a6952',
        cardBorderStrong: '#0d7a6985',
      }),
      syntax: Object.freeze({
        comment: '#4a686c',
        punctuation: '#3c585c',
        property: '#0a695a',
        deleted: '#b82936',
        inserted: '#167042',
        tag: '#0d7262',
        constant: '#4a43a3',
        number: '#8d4f0a',
        string: '#196b3f',
        attrName: '#0e6478',
        builtin: '#145b8c',
        operator: '#285e63',
        variable: '#132a2e',
        attrValue: '#196b3f',
        keyword: '#0d7a69',
        function: '#18548c',
        className: '#804d0a',
        regex: '#0d6868',
      }),
    }),
  }),

  autumn: Object.freeze({
    dark: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#191310',
        foreground: '#f6ece4',
        primary: '#eb944d',
        primaryForeground: '#1f1006',
        codeForeground: '#f5b076',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#201814e8',
        card: '#261c17d9',
        homeGlow: '#eb8c3d40',
        border: '#f0a5642e',
        cardBorder: '#f0a5645c',
        link: '#f7ad6d',
        success: '#94db8a',
        warning: '#f7cf6a',
        error: '#ff8a80',
        sidebarStrong: '#201814f5',
        cardStrong: '#2a1f19f2',
        borderStrong: '#f0a56459',
        cardBorderStrong: '#f0a5648f',
      }),
      syntax: Object.freeze({
        comment: '#b59d90',
        punctuation: '#cdb8ac',
        property: '#f5ad73',
        deleted: '#ff8a80',
        inserted: '#94db8a',
        tag: '#f29563',
        constant: '#e3b3ff',
        number: '#f7cf6a',
        string: '#b4e08b',
        attrName: '#f5be7f',
        builtin: '#85d1e8',
        operator: '#e6b092',
        variable: '#f6ece4',
        attrValue: '#b4e08b',
        keyword: '#eb944d',
        function: '#f2c179',
        className: '#ffba75',
        regex: '#85d9be',
      }),
    }),
    light: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#fdf8f3',
        foreground: '#2c1e15',
        primary: '#b54b14',
        primaryForeground: '#ffffff',
        codeForeground: '#993d0e',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#f7efe6eb',
        card: '#ffffffe0',
        homeGlow: '#e5873c38',
        border: '#b54b1429',
        cardBorder: '#c4642a52',
        link: '#9e3e0c',
        success: '#266c2d',
        warning: '#875008',
        error: '#b52626',
        sidebarStrong: '#f5ebe0f7',
        cardStrong: '#fffffff5',
        borderStrong: '#b54b1452',
        cardBorderStrong: '#b54b1485',
      }),
      syntax: Object.freeze({
        comment: '#6e584a',
        punctuation: '#5c473b',
        property: '#9c3d10',
        deleted: '#b52626',
        inserted: '#266c2d',
        tag: '#ad4214',
        constant: '#6c3899',
        number: '#8a4c09',
        string: '#2c6b29',
        attrName: '#944812',
        builtin: '#175e80',
        operator: '#704328',
        variable: '#2c1e15',
        attrValue: '#2c6b29',
        keyword: '#b54b14',
        function: '#8c3d16',
        className: '#804a0b',
        regex: '#16665b',
      }),
    }),
  }),

  winter: Object.freeze({
    dark: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#0f1520',
        foreground: '#ecf3fc',
        primary: '#79c0f8',
        primaryForeground: '#081524',
        codeForeground: '#9bd2ff',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#131b29e8',
        card: '#172132d9',
        homeGlow: '#79c0f840',
        border: '#8bcbfa2e',
        cardBorder: '#8bcbfa5c',
        link: '#8ccdfb',
        success: '#79e0b5',
        warning: '#f7d079',
        error: '#ff8ea3',
        sidebarStrong: '#131b29f5',
        cardStrong: '#1a2538f2',
        borderStrong: '#8bcbfa59',
        cardBorderStrong: '#8bcbfa8f',
      }),
      syntax: Object.freeze({
        comment: '#91a5bf',
        punctuation: '#afc1d9',
        property: '#8ccdfb',
        deleted: '#ff8ea3',
        inserted: '#79e0b5',
        tag: '#79c0f8',
        constant: '#c8b6ff',
        number: '#f7d079',
        string: '#8ee3c8',
        attrName: '#9ed9f7',
        builtin: '#8be0e8',
        operator: '#a3c6e8',
        variable: '#ecf3fc',
        attrValue: '#8ee3c8',
        keyword: '#79c0f8',
        function: '#a3c4ff',
        className: '#c6d8ff',
        regex: '#7ee6da',
      }),
    }),
    light: Object.freeze({
      seeds: Object.freeze({
        // Core opaque seeds (#rrggbb)
        background: '#f5f9fe',
        foreground: '#182436',
        primary: '#1e66b0',
        primaryForeground: '#ffffff',
        codeForeground: '#185799',
        // Extra surface & status seeds (#rrggbb or #rrggbbaa)
        sidebar: '#ebf2faeb',
        card: '#ffffffe0',
        homeGlow: '#63b0f538',
        border: '#1e66b029',
        cardBorder: '#3d82c752',
        link: '#18599e',
        success: '#176e4b',
        warning: '#875208',
        error: '#b82542',
        sidebarStrong: '#e6effaf7',
        cardStrong: '#fffffff5',
        borderStrong: '#1e66b052',
        cardBorderStrong: '#1e66b085',
      }),
      syntax: Object.freeze({
        comment: '#50627a',
        punctuation: '#415269',
        property: '#18589c',
        deleted: '#b82542',
        inserted: '#176e4b',
        tag: '#1d60a8',
        constant: '#5d3ca3',
        number: '#8a4e09',
        string: '#196b4e',
        attrName: '#155c82',
        builtin: '#116375',
        operator: '#365578',
        variable: '#182436',
        attrValue: '#196b4e',
        keyword: '#1e66b0',
        function: '#234c9c',
        className: '#7d4c0b',
        regex: '#106663',
      }),
    }),
  }),
});

/**
 * Build a complete theme JSON object for a given season and mode.
 *
 * @param {'spring'|'summer'|'autumn'|'winter'} season
 * @param {'dark'|'light'} mode
 * @param {{ id?: string, label?: string }} [overrides]
 */
export function buildThemeDefinition(season, mode, overrides = {}) {
  const palette = SEASON_PALETTES[season]?.[mode];
  const meta = SEASON_META[season];
  if (!palette || !meta) {
    throw new Error(`Invalid season (${season}) or mode (${mode})`);
  }

  return {
    id: overrides.id ?? `season-${season}-${mode}`,
    label: overrides.label ?? meta.label,
    mode,
    seeds: { ...palette.seeds },
    syntax: { ...palette.syntax },
    wallpapers: {
      home: {
        src: `assets/${season}-home-${mode}.svg`,
        rendering: 'auto',
        opacity: 1,
      },
      chat: {
        src: `assets/${season}-chat-${mode}.svg`,
        rendering: 'auto',
        opacity: 0.4,
      },
      chatColumn: {
        src: `assets/${season}-composer-${mode}.svg`,
        rendering: 'auto',
        opacity: 1,
      },
    },
  };
}
