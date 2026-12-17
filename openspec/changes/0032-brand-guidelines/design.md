# Design

## Colour
Values live in `apps/web/src/styles/tokens.css`. The table and contrast figures are in `docs/02-design-system.md`.

- `--primary` (Teal) is for links, icons, selected states and focus. `--action` (AqarPro Green) is for buttons only, always with `--action-ink` (Deep Green) text. White on AqarPro Green is 2.3:1 and is never used.
- Small state marks (switches, step numbers, count badges) are Teal with white, because AqarPro Green on white is also 2.3:1 and too faint for a state.
- On Deep Green: white headings, `--on-dark-muted` body text, AqarPro Green labels and links.
- Error red is the one in the guidelines (`#B42318`). Warning, information, provider and Google logo colours are not in the guidelines and did not change.

## Type
Poppins, and Cairo for Arabic. Files come from Google Fonts and are served from `public/fonts`, so no visitor data goes to Google. `@font-face` weight ranges send older in-between weights to Regular, Medium, SemiBold or Bold.

`styles/public-type.css` owns every heading size on the public website:

| Role | Phone to desktop | Weight |
|---|---|---|
| Page title | 36 to 56 px | 700 |
| Section title | 28 to 40 px | 600 |
| Card or sub-heading | 20 to 24 px | 600 |
| Body | 16 to 17 px, line height 1.6 | 400 |
| Caption, label | 14 px | 400 or 600 |

- Search results and property pages use the section size for the page title: the titles are long and the homes must stay in view.
- Titles in dense lists use the body size in SemiBold.
- Arabic uses the same sizes, line height 1.6, no letter spacing.
- The workspace, sign-in and account pages keep their compact sizes.

## Logo
- Cut from the PDF cover (1275 × 380 px) with a transparent background. The colour version is the same drawing with Deep Green lettering; it matches page 2 of the PDF.
- 44 px high on desktop. On phones 140 px wide (42 px high): the guide's 36 px height would make it 121 px wide, under its own 140 px minimum.
- The header is tall enough for the clear space (the height of the house) above and below.
- The pin alone is used only for the collapsed sidebar and the app icons.

## Layout
Public pages: 1280 px at most, 24 px side gutters. Buttons: 12 px corners, SemiBold, 16 px on public and sign-in pages.
