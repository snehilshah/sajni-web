// Material 3 palette engine — turn seed colors into the full token set the
// app uses (accents, surfaces, outlines, status). Every theme, seeded or
// hand-authored, resolves to the same `Palette` shape and the same CSS.

import { argbFromHex, hexFromArgb, TonalPalette, Hct } from '@material/material-color-utilities';

export interface ThemeSeeds {
  primary: string;
  secondary: string;
  tertiary: string;
  neutral?: string;
}

// One M3 tonal palette per seed, plus the palettes plan step 4 (2026-12) adds
// on top, kept calm so content reads first (owner, 2026-12-03: less colour):
// - Containers come from the seed's hue at a chroma floor (primary 40,
//   secondary/tertiary 32), so a pale or near-black seed (Mauve) still gives
//   coloured containers, and selection reads on every theme.
// - The surface family is near-neutral with a hint of the primary (chroma 4);
//   an explicit neutral seed is kept unless it's grey (chroma < 4), which then
//   takes that hint too.
// - Money in is always green: hue 145 turned up to 15° toward the primary so
//   it sits in the theme, never the tertiary (pink on PowerPuff/Mauve read as
//   a loss).
// Every pair is checked: text ≥ 4.5:1 and outlines ≥ 3:1 on every surface,
// both modes (THEME.md → Preset QA gate; `plans/palette/gen.mjs`).
const hueOf = (hex: string) => Hct.fromInt(argbFromHex(hex)).hue;
const chromaOf = (hex: string) => Hct.fromInt(argbFromHex(hex)).chroma;
const floored = (hex: string, floor: number) =>
  TonalPalette.fromHueAndChroma(hueOf(hex), Math.max(chromaOf(hex), floor));
/** Turn a fixed hue up to 15° toward `toward` (M3 custom-colour harmonising). */
function harmonise(h: number, toward: number) {
  const d = ((toward - h + 540) % 360) - 180;
  return (h + Math.max(-15, Math.min(15, d * 0.5)) + 360) % 360;
}

function palettes(seeds: ThemeSeeds) {
  const primary = TonalPalette.fromInt(argbFromHex(seeds.primary));
  const secondary = TonalPalette.fromInt(argbFromHex(seeds.secondary));
  const tertiary = TonalPalette.fromInt(argbFromHex(seeds.tertiary));
  const hp = hueOf(seeds.primary);
  const neutral =
    seeds.neutral && chromaOf(seeds.neutral) >= 4
      ? TonalPalette.fromInt(argbFromHex(seeds.neutral))
      : TonalPalette.fromHueAndChroma(hp, 4);
  // Neutral-variant: a touch more chroma, for outlines and secondary text.
  const neutralVariant = TonalPalette.fromHueAndChroma(hp, 8);
  // Error is fixed across all themes — M3 reference red.
  const error = TonalPalette.fromHueAndChroma(25, 84);
  return {
    primary,
    secondary,
    tertiary,
    primaryC: floored(seeds.primary, 40),
    secondaryC: floored(seeds.secondary, 32),
    tertiaryC: floored(seeds.tertiary, 32),
    neutral,
    neutralVariant,
    error,
    good: TonalPalette.fromHueAndChroma(harmonise(145, hp), 48),
  };
}

// hexFromTone → "h s% l%" so we can drop it straight into a CSS var
// referenced like `hsl(var(--primary))`.
function hslFromTone(p: TonalPalette, tone: number): string {
  return hexToHsl(hexFromArgb(p.tone(tone)));
}

export function hexToHsl(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0,
    s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function hslToHex(hsl: string): string {
  const [h, s, l] = hsl.split(' ').map((v) => parseFloat(v));
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// M3 token → tonal-palette + tone for light + dark modes. Values follow
// the canonical Material 3 specification.
type Pal = ReturnType<typeof palettes>;
type Plan = (p: Pal) => { light: string; dark: string };
const tokens = {
  // Primary
  primary: (p) => mode(p.primary, 40, 80),
  'on-primary': (p) => mode(p.primary, 100, 20),
  'primary-container': (p) => mode(p.primaryC, 86, 32),
  'on-primary-container': (p) => mode(p.primaryC, 10, 90),
  // Secondary
  secondary: (p) => mode(p.secondary, 40, 80),
  'on-secondary': (p) => mode(p.secondary, 100, 20),
  'secondary-container': (p) => mode(p.secondaryC, 86, 32),
  'on-secondary-container': (p) => mode(p.secondaryC, 10, 90),
  // Tertiary
  tertiary: (p) => mode(p.tertiary, 40, 80),
  'on-tertiary': (p) => mode(p.tertiary, 100, 20),
  'tertiary-container': (p) => mode(p.tertiaryC, 86, 32),
  'on-tertiary-container': (p) => mode(p.tertiaryC, 10, 90),
  // Error
  error: (p) => mode(p.error, 40, 80),
  'on-error': (p) => mode(p.error, 100, 20),
  'error-container': (p) => mode(p.error, 90, 30),
  'on-error-container': (p) => mode(p.error, 10, 90),
  // Surface family
  surface: (p) => mode(p.neutral, 98, 6),
  'surface-dim': (p) => mode(p.neutral, 87, 6),
  'surface-bright': (p) => mode(p.neutral, 98, 24),
  'surface-container-lowest': (p) => mode(p.neutral, 100, 4),
  'surface-container-low': (p) => mode(p.neutral, 96, 10),
  'surface-container': (p) => mode(p.neutral, 93, 13),
  'surface-container-high': (p) => mode(p.neutral, 90, 18),
  'surface-container-highest': (p) => mode(p.neutral, 87, 23),
  'on-surface': (p) => mode(p.neutral, 10, 90),
  'on-surface-variant': (p) => mode(p.neutralVariant, 30, 80),
  outline: (p) => mode(p.neutralVariant, 50, 60),
  'outline-variant': (p) => mode(p.neutralVariant, 80, 30),
  scrim: (p) => mode(p.neutral, 0, 0),
  'inverse-surface': (p) => mode(p.neutral, 20, 90),
  'inverse-on-surface': (p) => mode(p.neutral, 95, 20),
  'inverse-primary': (p) => mode(p.primary, 80, 40),
  // Status accents: done/money in is always green (harmonised); waiting is
  // the secondary (cool).
  'color-complete': (p) => mode(p.good, 40, 75),
  'color-waiting': (p) => mode(p.secondary, 44, 68),
} satisfies Record<string, Plan>;

export type ThemeToken = keyof typeof tokens;

// Skies (plan step 5, after skies.charmiekapoor.com): one colour family, the
// primary hue drifting ±20°, the secondary low down and the tertiary as one
// cloud, muted, with no near-white band (blurred, it read as a white streak).
// Tones sit well below the page (light 78–84 vs 98, dark 17–26 vs 6) so a sky
// card stands apart from the page, and on-surface / on-surface-variant text
// still reads on every stop. Painted by the `sky` utility in index.css.
const SKY = {
  'sky-top': [0, 36, 80, 30, 26],
  'sky-drift': [20, 30, 84, 26, 22],
  'sky-low': ['s', 30, 82, 26, 22],
  'sky-cloud': ['t', 28, 84, 24, 26],
  'sky-foot': [-15, 34, 78, 30, 17],
} as const;
export type SkyToken = keyof typeof SKY;

function skyFrom(primary: string, secondary: string, tertiary: string) {
  const hp = hueOf(primary);
  const out = { light: {} as Record<SkyToken, string>, dark: {} as Record<SkyToken, string> };
  for (const [name, [h, cl, tl, cd, td]] of Object.entries(SKY) as [SkyToken, (typeof SKY)[SkyToken]][]) {
    const hue = h === 's' ? hueOf(secondary) : h === 't' ? hueOf(tertiary) : (hp + h + 360) % 360;
    out.light[name] = hexToHsl(hexFromArgb(Hct.from(hue, cl, tl).toInt()));
    out.dark[name] = hexToHsl(hexFromArgb(Hct.from(hue, cd, td).toInt()));
  }
  return out;
}

/** One mode's resolved token set: token → "h s% l%". */
export type Palette = Record<ThemeToken | SkyToken, string>;
/** Hand-authored token set: token → "#rrggbb". */
export type HexPalette = Record<ThemeToken, string>;

function mode(p: TonalPalette, lightTone: number, darkTone: number) {
  return { light: hslFromTone(p, lightTone), dark: hslFromTone(p, darkTone) };
}

export interface AppliedTheme {
  light: Palette;
  dark: Palette;
}

// buildPalette derives both modes from seeds. Pure — no DOM.
export function buildPalette(seeds: ThemeSeeds): AppliedTheme {
  const pal = palettes(seeds);
  const sky = skyFrom(seeds.primary, seeds.secondary, seeds.tertiary);
  const out = { light: { ...sky.light }, dark: { ...sky.dark } } as AppliedTheme;
  for (const [name, plan] of Object.entries(tokens) as [ThemeToken, Plan][]) {
    const m = plan(pal);
    out.light[name] = m.light;
    out.dark[name] = m.dark;
  }
  return out;
}

// fromHex converts a hand-authored hex palette into the CSS-var format.
export function fromHex(hex: { light: HexPalette; dark: HexPalette }): AppliedTheme {
  const conv = (m: HexPalette) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, hexToHsl(v)])) as Palette;
  const sky = skyFrom(hex.light.primary, hex.light.secondary, hex.light.tertiary);
  return { light: { ...conv(hex.light), ...sky.light }, dark: { ...conv(hex.dark), ...sky.dark } };
}

// paletteCss emits the light block under `selector` and the dark block under
// `selector[data-mode="dark"]`. Every theme — built-in or AI — goes through here.
export function paletteCss(selector: string, palette: AppliedTheme): string {
  const block = (m: Palette) =>
    Object.entries(m)
      .map(([k, v]) => `--${k}:${v}`)
      .join(';');
  return `${selector}{${block(palette.light)}}` + `${selector}[data-mode="dark"]{${block(palette.dark)}}`;
}

// Compile a saved AI theme. `:root[data-theme="custom"]` (0-2-0) beats every
// preset selector regardless of stylesheet order. ThemeProvider owns the node.
export function customThemeStylesheet(seeds: ThemeSeeds): string {
  return paletteCss(':root[data-theme="custom"]', buildPalette(seeds));
}

// Representative hex colors (primary, secondary, tertiary, surface) for
// swatches and the avatar, read from the resolved palette so what you see in
// the picker is exactly what gets painted.
export function paletteSwatches(palette: AppliedTheme, mode: 'light' | 'dark' = 'light'): string[] {
  const m = palette[mode];
  return [m.primary, m.secondary, m.tertiary, m['surface-container']].map(hslToHex);
}

export function previewSwatches(seeds: ThemeSeeds, mode: 'light' | 'dark' = 'light'): string[] {
  return paletteSwatches(buildPalette(seeds), mode);
}
