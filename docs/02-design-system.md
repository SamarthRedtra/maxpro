# Design system

Source: **AqarPro brand guidelines v1.0** (December 2026), applied by `openspec/changes/0032-brand-guidelines`. Values live in `apps/web/src/styles/tokens.css`; use the tokens, not the hex values.

## Colour
| Name | Token | Value | Use |
|---|---|---|---|
| Deep Green | `--ink`, `--forest` | `#04211E` | Text, headings, dark backgrounds |
| AqarPro Green | `--action`, `--brand-bright` | `#22C55E` | Main buttons; labels and links on Deep Green |
| Teal | `--primary`, `--focus-ring` | `#0E6B63` | Links, icons, selected states, focus on light backgrounds |
| Mist | `--canvas` | `#F4F8F6` | Page backgrounds |
| Body grey | `--muted` | `#4B5A57` | Secondary text |
| Line | `--line` | `#D9E6E0` | Borders |
| On dark | `--on-dark-muted` | `#BFD8D0` | Body text on Deep Green |

About 60% light, 30% Deep Green, 10% AqarPro Green.

| Pair | Contrast |
|---|---|
| Deep Green on AqarPro Green | 7.4:1 |
| White on AqarPro Green | 2.3:1, never use |
| Teal on white / on Mist | 6.4:1 / 5.9:1 |
| Body grey on white | 7.2:1 |
| On dark on Deep Green | 11.2:1 |

Do not use AqarPro Green for text, thin icons or small state marks on light backgrounds. Use Teal.

## Type
Poppins (Regular 400, Medium 500, SemiBold 600, Bold 700); Cairo for all Arabic. Files are from Google Fonts and served from `public/fonts`. Public website sizes are in `styles/public-type.css`. Workspace, sign-in and account pages keep compact sizes.

## Buttons and links
Main: AqarPro Green, Deep Green text, SemiBold, 12 px corners. Second: Deep Green outline. Links: Teal, underlined on hover. One main button per area.

## Logo
`BrandMark` in `components/marketing/site-header.tsx`. Colour version on white or Mist, reverse version (`onDark`) on Deep Green or a photo with a dark overlay. At least 140 px wide, never stretched, clear space equal to the height of the house. Use the pin alone only where the full logo would be smaller than that.

## Layout
Public pages: 1280 px at most with 24 px gutters. Panels are bordered, not shadowed. English and Arabic routes with a real right-to-left layout.
