# Web fonts

One family, Maple Mono, in two widths. Self-host only WOFF2 files used by the
site. `src/styles/fonts.css` declares the faces; `src/index.css` maps semantic
roles. Components use roles, never individual family names.

| Role                                   | Face              | Aliases                                                                                |
| -------------------------------------- | ----------------- | -------------------------------------------------------------------------------------- |
| UI, labels, headings, titles, money    | Maple Mono narrow | `font-sans`, `font-heading`, `font-serif`, `.serif`, `font-mono`, `font-display`, h1–h6 |
| Typed and long-read text, source code  | Maple Mono        | `font-text`, `font-code`, inputs, textareas, the editor, `.prose-sajni`, pre/code      |

The interface is set at 500: at 1080p and 125% scaling a lighter weight greys
out. Ligatures are off outside code. Every character has one width (0.55 em
narrow, 0.6 em full), so digits line up without `tabular-nums`; size fixed-width
text columns by counting characters. ₹ and $ in figures are drawn by us
(`CurrencyMark`), not taken from the font.

## Loading

CSS imports these assets through relative URLs, so Vite produces hashed URLs
for cache invalidation. `index.html` preloads only the narrow Medium and
SemiBold; the rest download when used. All faces use `font-display: swap`.
No external font service, runtime loader, or `local()` lookup is needed.

## Sources and attribution

Maple Mono 8.003 by subframe7536, SIL Open Font License (`maple-mono/OFL.txt`),
the owner's custom build: `cv03`, `cv08`, `ss03` frozen on
(`maple-mono/BUILD-CONFIG-default.json`).

- `MapleMono-{Regular,Bold,Italic,BoldItalic}`: from `Maple-Mono-v8.0-beta.3-Web.zip`,
  source commit `41afd29452d564a869b77e9f803578582ea883ad`.
- `MapleMonoNR-*` and `MapleMono-{Medium,MediumItalic,SemiBold}`: subsets of the
  same build as installed on the owner's laptop (`~/.local/share/fonts/maple-mono`,
  Nerd Font variant), made with fontTools `pyftsubset --flavor=woff2 --no-hinting`:
  Latin, punctuation, currency, arrows, maths and symbols; no Nerd Font icons.
  The narrow files also leave out `calt`.

Keep these assets and their provenance inside this repository so clean checkouts
and deployments do not depend on the installed fonts.
