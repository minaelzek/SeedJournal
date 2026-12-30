# Seed Journal design system

Foundational tokens and shared primitives for the private journal. Screen-level
layout stays in feature stylesheets; this document is the source of truth for
spacing, type, sizing, shape, colour, and control states.

Living catalogue (development only): `/design-system`.

## Principles

- 4pt base, 8pt grid. Spacing tokens are multiples of `0.25rem`.
- Touch targets are at least 44×44pt. Primary actions use 52pt (`--control-height-lg`).
- One radius family. Sibling controls share a radius. Pills use `--radius-pill`.
- Three elevation levels. Hairline borders use `--hairline`.
- Semantic colour, not raw hex, on product surfaces.
- Light and dark palettes both meet WCAG 2.2 AA for text and UI chrome.
- Type roles follow Apple HIG names and Material 3 roles. Body measure is 60–75ch.

## Colour

Warm paper in light mode (`#F8F4EE` canvas, `#2F3B33` botanical ink, blush accents).
Dark mode follows `prefers-color-scheme` with a botanical night canvas (`#1C221E`)
and warm paper ink (`#F3EDE4`).

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--color-background` / surface | `#F8F4EE` | `#1C221E` | Page canvas |
| `--color-surface-raised` | `#FFFDF9` | `#262E29` | Cards, sheets |
| `--color-on-surface` | `#2F3B33` | `#F3EDE4` | Primary text |
| `--color-text-secondary` | `#4E5953` | `#C5CDC6` | Secondary text |
| `--color-primary` | `#2F3B33` | `#E8D5C4` | Primary fill |
| `--color-on-primary` | `#FFFDF9` | `#1C221E` | Text on primary |
| `--color-accent` | `#8A3D48` | `#F0B4B0` | Blush text / links |
| `--color-success` | `#2F5A40` | `#8FBF9A` | Affirming status |
| `--color-warning` | `#7A4E10` | `#E0B15A` | Caution |
| `--color-danger` | `#9E2A35` | `#F0A0A6` | Destructive |
| `--color-focus` | `#7A3B37` | `#F0B4B0` | Focus ring |

Decorative blush (`#C78179`) and leaf (`#78917D`) stay on illustration and garden
chrome. They are not used as body text; both fail 4.5:1 on paper.

### Contrast (WCAG 2.2 AA)

| Pair | Ratio |
| --- | --- |
| Ink `#2F3B33` on paper `#F8F4EE` | 10.68:1 |
| Secondary `#4E5953` on paper | 6.66:1 |
| Accent `#8A3D48` on paper | 6.74:1 |
| Danger `#9E2A35` on paper | 6.76:1 |
| On-primary `#FFFDF9` on primary `#2F3B33` | 11.52:1 |
| Dark ink `#F3EDE4` on `#1C221E` | 13.91:1 |
| Dark secondary `#C5CDC6` on `#1C221E` | 9.96:1 |
| Dark accent `#F0B4B0` on `#1C221E` | 9.15:1 |

## Typography

Self-hosted latin subsets: Newsreader (display / titles) and Inter (UI / body).
`font-display: swap`, preload on, `font-optical-sizing: auto`. Dates use
`tabular-nums`.

The eight-step scale is floored at 12px. Named roles:

| Role | Token | Size | Line | Face |
| --- | --- | --- | --- | --- |
| Display | `--type-display` | fluid 40–64px | 1.1 | Newsreader |
| Title 1 | `--type-title-1` | fluid 28–40px | 1.15 | Newsreader |
| Title 2 | `--type-title-2` | 24px | 32px | Newsreader |
| Title 3 | `--type-title-3` | 20px | 24px | Newsreader |
| Headline | `--type-headline` | 16px / 600 | 20px | Inter |
| Body | `--type-body` | 16px | 24px | Inter |
| Callout | `--type-callout` | 16px / 500 | 24px | Inter |
| Footnote | `--type-footnote` | 14px | 20px | Inter |
| Caption | `--type-caption` | 12px | 16px | Inter |

Legacy aliases (`--text-xs` … `--text-display`) remain so existing sheets keep
working. Modular companion ratio is 1.2 from the 12px floor.

## Spacing

| Token | Value |
| --- | --- |
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-7` | 28px |
| `--space-8` | 32px |
| `--space-10` | 40px |
| `--space-12` | 48px |
| `--gutter-mobile` | 20px |
| `--gutter-desktop` | 48px |
| `--content-narrow` | 40rem |
| `--content-default` | 48rem |
| `--content-wide` | 54rem |
| `--measure-prose` | 68ch |

Cards and controls use symmetric padding from this scale.

## Sizing

| Token | Value | Use |
| --- | --- | --- |
| `--touch-min` | 44px | Minimum hit target |
| `--control-height-sm` | 36px | Compact visual; hit area still 44px |
| `--control-height-md` | 44px | Default control |
| `--control-height-lg` | 52px | Primary CTA / inputs |
| `--icon-sm` | 16px | Inline marks |
| `--icon-md` | 20px | Default icon |
| `--icon-lg` | 24px | Emphasis icon |

Phosphor icons use `weight="regular"` and the 16 / 20 / 24 scale.

## Shape and elevation

| Token | Value |
| --- | --- |
| `--radius-xs` | 8px |
| `--radius-sm` | 12px |
| `--radius-control` | 14px |
| `--radius-md` | 16px |
| `--radius-lg` | 20px |
| `--radius-surface` | 24px |
| `--radius-pill` | 999px |
| `--elevation-1` | Hairline + 4/12 shadow |
| `--elevation-2` | Card shadow (`--sj-paper-shadow`) |
| `--elevation-3` | Sheet / dialog shadow |

Organic petal and seed silhouettes keep their botanical radii. UI chrome does not.

## Primitives

Shared recipes live in `features/ui/primitives.css`. React wrappers:

- `Button` — primary, secondary, ghost, danger; sm / md / lg
- `Chip` — filter and choice pills
- `Input` / `TextArea`
- `Card`
- `IconButton` (also styles existing `.sj-icon-button`)
- `Sheet`

Every primitive defines hover, focus-visible, pressed, disabled, loading
(`aria-busy`), and selected (`aria-pressed` / `data-selected`).

## Screen audit (Apple HIG × Material 3)

| Screen | Spacing / type | Targets | Colour / contrast | Dark mode | Notes |
| --- | --- | --- | --- | --- | --- |
| Welcome | Token gutters, display + body roles | Privacy links and CTAs ≥ 44px; bloomed field raised to 44px | Ink on paper AA; disabled CTA uses tokens | Canvas and CTA follow semantic tokens | Garden canvas unchanged |
| Home | Dock padding on 4pt grid; caption/footnote roles | Header icons 44px; stage label raised to 44px | Primary CTA ink/on-primary AA | Glass fills use paper tokens | Living sakura framing untouched |
| Composer | Measure and 24px body leading | Close, threads, mood chips ≥ 44px | Focus ring token | Writing glass uses elevated paper mix | Ritual machine untouched |
| Growth Reveal | Caption padding symmetrised | Return CTA 52px | Eyebrow uses `--color-accent` (was blush-shadow 2.99:1) | Surface tokens | Ceremony / 3D internals untouched |
| Archive | Shell gutters; tabular dates already present | Segments and draft delete raised to 44px | Pill selected text AA | Paper tokens | Search and calendar stay |
| Reader | Prose measure | Icon buttons 44px | Body ink AA | Paper tokens | |
| Settings | Section padding 28px symmetric | Toggles, fields, actions ≥ 44px | Secondary copy uses token, not `#3d4a44` | Elevated glass token | |
| Privacy | 68ch measure, 44px nav links | Nav links 44px | Body ink AA | Gradient uses canvas tokens | |
| Terms | Same legal shell as Privacy | Same | Same | Same | |
| 404 | Centred stack, title 1 | Retry / home ≥ 44px | Token ink and canvas | Lost screen uses background tokens | |

## Out of scope

Crypto, auth, D1, and living-sakura scene internals are unchanged. Entry AAD
remains `SeedJournal|entry|1|{accountId}|{entryId}|{revision}`.
