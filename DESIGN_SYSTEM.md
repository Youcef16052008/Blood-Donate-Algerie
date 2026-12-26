# HayatDZ — design system

One idea: **blood**. The interface is built like the subject — a warm
black-and-white base, with blood red as the single expressive colour.
Red means *blood, urgency, action*. Nothing else competes with it.

## Colour palette

### Blood (primary)

| Token | Hex | Role |
| --- | --- | --- |
| `crimson` | `#C8102E` | **Blood red.** Primary buttons, the bag fill, live counts, key highlights. White text on it: 5.9:1. |
| `crimson-deep` | `#960B24` | Oxblood. Hover/pressed states, links, strong text on white (8.9:1). |
| `crimson-soft` | `#EFA0AE` | Bag outlines, soft strokes — never text. |
| `rose` | `#FDF3F5` | Pale blush surfaces: section bands, cards, search panels. |
| `rose-2` | `#F9DDE3` | Blush borders, selection, deeper tints of `rose`. |

### Oxblood (secondary, legacy `teal` token names)

The token names `teal`, `teal-deep`, `mint`, `mint-2` predate this system
and are kept so existing classes keep working — but their **values** are
now blood-family colours:

| Token (legacy name) | Hex | Role |
| --- | --- | --- |
| `teal` | `#6E0E1E` | Deep oxblood. Secondary solid buttons (`.btn-teal`), verified marks, focus rings. |
| `teal-deep` | `#470813` | Near-black blood. Deepest gradient stop, footer-dark accents. |
| `mint` | `#FBE9EE` | Pale blush surface (`.btn-soft` background, soft cards). |
| `mint-2` | `#F4CDD8` | Blush tint for hovers, link underlines, focus halos. |
| `teal-soft` | `#2A9D8F` | **Reserved.** The only green left: the "stable stock" state of the blood bag. Never brand decoration. |

### Ink & paper (the balanced base)

| Token | Hex | Role |
| --- | --- | --- |
| `ink` | `#1D1013` | Warm black. Headings, primary text (18.5:1 on white), footer. |
| `ink-2` | `#584147` | Secondary text (9.3:1). |
| `ink-3` | `#87727A` | Tertiary text, hints, placeholders (large/decorative only). |
| `line` | `#EFE0E3` | Hairlines, borders, dividers. |
| paper | `#FFFFFF` | Main surface. |
| canvas | `#FBF6F4` | Warm off-white page ground (overscroll, behind cards). |

### Status (small, functional)

| Token | Hex | Role |
| --- | --- | --- |
| blood `crimson` | `#C8102E` | Critical / bags missing / urgent. |
| `honey` | `#DFA034` | Warning / stock low. `honey-ink` `#7A4F06` for its text. |
| `teal-soft` | `#2A9D8F` | Stable / covered-and-calm **only** (see above). |

On the wilaya board the three states read as a red scale: vivid red =
bags needed, deep oxblood = covered, pale blush = quiet.

### Dark mode

Same hues, lifted for night: canvas `#0D0507`, surface `#1A0D10`,
blood brightens to `#F0435F`, soft blood text `#F59DB1`, warm white
text `#FBEFF2`. Dark values live in the `.dark` block of
`src/app/globals.css` — change both modes together.

### Off-palette exceptions

- WhatsApp button `#25D366`: WhatsApp's own brand green, kept so the
  button is recognised instantly in an emergency.
- Photographs and the generated art (`public/art/`) follow the palette
  above; don't introduce new hues there.

## Balance rule of thumb

Roughly **60% paper/white** (surfaces, breathing room), **25% ink**
(text, structure, footer), **10% blood red** (actions, the bag, live
data), **5% status** (amber/green, only where they mean something).
If a screen is mostly red, something is shouting too much — red is for
what matters now.

## Contrast (WCAG AA or better, verified)

| Pair | Ratio |
| --- | --- |
| White on blood `#C8102E` | 5.9:1 |
| White on oxblood `#6E0E1E` | 12.0:1 |
| Blood-deep `#960B24` on white | 8.9:1 |
| Ink `#1D1013` on white | 18.5:1 |
| Ink-2 `#584147` on white | 9.3:1 |
| Dark: blood `#F0435F` on `#1A0D10` | 5.1:1 |
| Dark: text `#FBEFF2` on `#1A0D10` | 16.9:1 |

## Type & shape (unchanged, for reference)

- Display: Alexandria Variable; text: IBM Plex Sans Arabic (Arabic-first).
- Radius: cards `1.5–2rem`, buttons `0.9rem`, chips `0.75rem`.
- Shadows are tinted blood-black (`rgb(56 6 15 / …)`), never pure grey.

## Changing the palette

Edit the token values in `src/app/globals.css` (`@theme`, `:root`,
`.dark`) — every component follows. Also update, together:

- `src/app/[locale]/manifest.webmanifest/route.ts` (`theme_color`)
- `src/server/story.ts` (`CRIMSON`, `TEAL`, `TEAL_DEEP`)
- `src/app/icon.svg`, `src/app/global-error.tsx`, `public/art/hero-hope.svg`
- `tests/security.test.mjs` (manifest `theme_color` assertion)
- This file.
