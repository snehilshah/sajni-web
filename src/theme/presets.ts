// Built-in theme presets. A preset is either a set of M3 seeds (the palette
// is derived by buildPalette — the same engine AI themes use) or a complete
// hand-authored hex palette where the exact colours matter (Paper, Gruvbox Material) and
// tonal derivation can't reproduce the real colors. Both resolve to the same
// `AppliedTheme`, so swatches, avatar, and painted CSS always agree.
//
// The stylesheet is compiled at build time (vite.config.ts →
// `virtual:theme-presets.css`) and shipped as a render-blocking <link>, so no
// runtime code ever paints presets and first paint is always correct.

import {
  buildPalette,
  fromHex,
  paletteCss,
  paletteSwatches,
  type AppliedTheme,
  type HexPalette,
  type ThemeSeeds,
} from './applyM3';

export type PresetId = 'paper' | 'sea' | 'powerpuff' | 'gruvbox' | 'peach' | 'mauve';

export const DEFAULT_PRESET: PresetId = 'paper';

export interface ThemePreset {
  id: PresetId;
  label: string;
  emoji: string;
  palette: AppliedTheme;
}

const seeded = (seeds: ThemeSeeds) => buildPalette(seeds);

// Paper, the default: cream pages, ink text, a clay button, sand for what's
// selected, sage for the third accent. Warm but not yellow (too warm turns
// muddy); dark is the same room at night. Text pairs clear 4.5:1, outlines 3:1.
const PAPER_LIGHT: HexPalette = {
  primary: '#a14928',
  'on-primary': '#ffffff',
  'primary-container': '#f3d0bd',
  'on-primary-container': '#431a08',
  secondary: '#79591c',
  'on-secondary': '#ffffff',
  'secondary-container': '#ead7ac',
  'on-secondary-container': '#3b2c0b',
  tertiary: '#51643b',
  'on-tertiary': '#ffffff',
  'tertiary-container': '#dce3cf',
  'on-tertiary-container': '#1e2a12',
  error: '#b3261e',
  'on-error': '#ffffff',
  'error-container': '#f9d9d2',
  'on-error-container': '#5a120b',
  surface: '#f8f4eb',
  'surface-dim': '#e3dac8',
  'surface-bright': '#f8f4eb',
  'surface-container-lowest': '#fffdf8',
  'surface-container-low': '#f3eee2',
  'surface-container': '#efe8da',
  'surface-container-high': '#ece5d6',
  'surface-container-highest': '#e8e0d0',
  'on-surface': '#2c2621',
  'on-surface-variant': '#5c5348',
  outline: '#81766a',
  'outline-variant': '#d9cfbd',
  scrim: '#000000',
  'inverse-surface': '#37302a',
  'inverse-on-surface': '#f8f4eb',
  'inverse-primary': '#e39a78',
  'color-complete': '#3d6845',
  'color-waiting': '#7a5610',
};

const PAPER_DARK: HexPalette = {
  primary: '#e39a78',
  'on-primary': '#3a1707',
  'primary-container': '#6b3219',
  'on-primary-container': '#ffdccb',
  secondary: '#d9bd7e',
  'on-secondary': '#2f240a',
  'secondary-container': '#51431f',
  'on-secondary-container': '#f5e2b4',
  tertiary: '#b7c7a0',
  'on-tertiary': '#23301a',
  'tertiary-container': '#3c4a2f',
  'on-tertiary-container': '#dde8cb',
  error: '#ffb4a9',
  'on-error': '#5f1410',
  'error-container': '#7a2a22',
  'on-error-container': '#ffdad4',
  surface: '#1c1916',
  'surface-dim': '#1c1916',
  'surface-bright': '#403931',
  'surface-container-lowest': '#15120f',
  'surface-container-low': '#221f1b',
  'surface-container': '#282420',
  'surface-container-high': '#332e28',
  'surface-container-highest': '#3e3831',
  'on-surface': '#eee6da',
  'on-surface-variant': '#c2b7a8',
  outline: '#978c7d',
  'outline-variant': '#453e35',
  scrim: '#000000',
  'inverse-surface': '#eee6da',
  'inverse-on-surface': '#332e28',
  'inverse-primary': '#a34a28',
  'color-complete': '#93c08f',
  'color-waiting': '#d9b067',
};

// Gruvbox Material (sainnhe/gruvbox-material, "hard" background, "material"
// foreground). Surfaces and foregrounds are the spec values verbatim; dark
// containers are its visual-selection tints. The spec's accents are tuned for
// code on bg0, so where one falls short of WCAG AA as a UI role it is shifted
// in lightness only (hue/saturation kept) — noted inline as `spec → tuned`.
// Every text/fill pair clears 4.5:1; outlines clear 3:1 on surfaces they sit on.
const GRUVBOX_LIGHT: HexPalette = {
  primary: '#436d77', //                 blue   #45707a → AA
  'on-primary': '#f9f5d7',
  'primary-container': '#d6e0cf',
  'on-primary-container': '#2a454b',
  secondary: '#925c07', //               yellow #b47109 → AA
  'on-secondary': '#f9f5d7',
  'secondary-container': '#f5dca6',
  'on-secondary-container': '#5a3a05',
  tertiary: '#8b5878', //                purple #945e80 → AA
  'on-tertiary': '#f9f5d7',
  'tertiary-container': '#f0d4d9',
  'on-tertiary-container': '#4f2c42',
  error: '#b63e3e', //                   red    #c14a4a → AA
  'on-error': '#f9f5d7',
  'error-container': '#f6d0bd',
  'on-error-container': '#6a1f1f',
  surface: '#f9f5d7', //                 bg0
  'surface-dim': '#f3eac7', //           bg_dim
  'surface-bright': '#f9f5d7', //        bg0
  'surface-container-lowest': '#f9f5d7', // bg0
  'surface-container-low': '#f5edca', // bg1
  'surface-container': '#f3eac7', //     bg2
  'surface-container-high': '#f2e5bc', // bg3
  'surface-container-highest': '#eee0b7', // bg5
  'on-surface': '#654735', //            fg0
  'on-surface-variant': '#6b6056', //    grey2  #7c6f64 → AA
  outline: '#8f7f70', //                 grey1  #928374 → 3:1
  'outline-variant': '#a89984', //       grey0
  scrim: '#000000',
  'inverse-surface': '#3c3836',
  'inverse-on-surface': '#f9f5d7',
  'inverse-primary': '#7daea3',
  'color-complete': '#626d2a', //        green  #6c782e → AA
  'color-waiting': '#a65009', //         orange #c35e0a → AA
};

const GRUVBOX_DARK: HexPalette = {
  primary: '#7daea3', //                 blue
  'on-primary': '#141617',
  'primary-container': '#374141', //     bg_visual_blue
  'on-primary-container': '#b8d4cc',
  secondary: '#d8a657', //               yellow
  'on-secondary': '#141617',
  'secondary-container': '#4f422e', //   bg_visual_yellow
  'on-secondary-container': '#ecd3a6',
  tertiary: '#d3869b', //                purple
  'on-tertiary': '#141617',
  'tertiary-container': '#4a3540',
  'on-tertiary-container': '#efc9d3',
  error: '#ec766f', //                   red    #ea6962 → AA on cards
  'on-error': '#141617',
  'error-container': '#4c3432', //       bg_visual_red
  'on-error-container': '#f5c2bd',
  surface: '#1d2021', //                 bg0
  'surface-dim': '#141617', //           bg_dim
  'surface-bright': '#3c3836', //        bg3
  'surface-container-lowest': '#141617', // bg_dim
  'surface-container-low': '#282828', // bg1
  'surface-container': '#32302f', //     bg_statusline2
  'surface-container-high': '#3c3836', // bg3
  'surface-container-highest': '#504945', // bg5
  'on-surface': '#d4be98', //            fg0
  'on-surface-variant': '#c5baac', //    grey2  #a89984 → AA on dialogs
  outline: '#928374', //                 grey1
  'outline-variant': '#504945', //       bg5
  scrim: '#000000',
  'inverse-surface': '#d4be98',
  'inverse-on-surface': '#1d2021',
  'inverse-primary': '#45707a',
  'color-complete': '#a9b665', //        green
  'color-waiting': '#e78a4e', //         orange
};

export const PRESETS: ThemePreset[] = [
  {
    id: 'paper',
    label: 'Paper',
    emoji: '📜',
    palette: fromHex({ light: PAPER_LIGHT, dark: PAPER_DARK }),
  },
  {
    // Not 'marine': that id was stored for everyone on the old default, so it
    // now falls through to Paper. Picking Marine stores this one.
    id: 'sea',
    label: 'Marine',
    emoji: '🌊',
    palette: seeded({ primary: '#1F7A8C', secondary: '#3E6B99', tertiary: '#2E8B6B' }),
  },
  {
    id: 'powerpuff',
    label: 'PowerPuff',
    emoji: '🎀',
    palette: seeded({ primary: '#eb6f92', secondary: '#C693EC', tertiary: '#ebbcba' }),
  },
  {
    id: 'gruvbox',
    label: 'Gruvbox',
    emoji: '🍂',
    palette: fromHex({ light: GRUVBOX_LIGHT, dark: GRUVBOX_DARK }),
  },
  {
    id: 'peach',
    label: 'Peach',
    emoji: '🍑',
    palette: seeded({ primary: '#D7897F', secondary: '#F9B95C', tertiary: '#96C7B3' }),
  },
  {
    id: 'mauve',
    label: 'Mauve',
    emoji: '🔮',
    palette: seeded({ primary: '#191724', secondary: '#e0def4', tertiary: '#eb6f92' }),
  },
];

// Picker metadata for the Settings theme row.
export const THEMES: { id: PresetId; label: string; emoji: string }[] = PRESETS.map((p) => ({
  id: p.id,
  label: p.label,
  emoji: p.emoji,
}));

const VALID = new Set<string>(PRESETS.map((p) => p.id));

// A stored id is used only if it's a current preset; anything else snaps to
// the default. No alias table — themes are final.
export function normalizePreset(id: string | null | undefined): PresetId {
  if (id && VALID.has(id)) return id as PresetId;
  return DEFAULT_PRESET;
}

export function getPreset(id: string | null | undefined): ThemePreset {
  const norm = normalizePreset(id);
  return PRESETS.find((p) => p.id === norm) ?? PRESETS[0];
}

export function presetSwatches(id: PresetId, mode: 'light' | 'dark' = 'light'): string[] {
  return paletteSwatches(getPreset(id).palette, mode);
}

// presetStylesheet compiles every preset (build time only). The default is
// also emitted under `:where(:root)` (0-0-0 specificity) so an unknown or
// missing data-theme still paints a complete palette without competing with
// any real preset selector. Only M3 base tokens are written; shadcn aliases
// in index.css are var() references and re-resolve automatically.
export function presetStylesheet(): string {
  const fallback = getPreset(DEFAULT_PRESET).palette;
  const block = (m: AppliedTheme['light']) =>
    Object.entries(m)
      .map(([k, v]) => `--${k}:${v}`)
      .join(';');
  return [
    `:where(:root){${block(fallback.light)}}`,
    `:where(:root[data-mode="dark"]){${block(fallback.dark)}}`,
    ...PRESETS.map((p) => paletteCss(`[data-theme="${p.id}"]`, p.palette)),
  ].join('\n');
}
