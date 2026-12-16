# LexIntel brand system (official, permanent)

Every screen and future module uses these tokens. Never use raw Tailwind palette colours
(`indigo-700`, `slate-500`, ...) or hex values in markup.

- **Source of truth:** the CSS variables in `src/input.css`. `tailwind.config.js` maps them to class names.
- **Direction:** British Racing Green. Professional and academic. No flashy gradients, heavy shadows or neon.

| Token (class) | Colour | Use |
|---|---|---|
| `primary` | `#12352B` British Racing Green | header/navigation, primary buttons, active states |
| `primary-hover` | `#0D2921` Deep Forest Green | hover/pressed on primary |
| `secondary` | `#47695B` Sage Teal | secondary actions, selected chips, focus ring, small text on ivory |
| `accent` | `#C4A66A` Antique Gold | sparing decoration: rules, markers, the pipeline count. **Never text** (2.3:1) |
| `canvas` | `#F3F2EA` Soft Ivory | app background |
| `surface` | `#FFFFFF` | cards, panels, inputs |
| `surface-alt` | `#E8EDE7` Pale Sage | alternate sections, hover, neutral chips |
| `line` | `#D7DED6` Muted Stone | borders, dividers |
| `ink` | `#1B2822` Deep Charcoal Green | headings, body text |
| `muted` | `#68766D` Slate Green | metadata **on white only** (4.25:1 on ivory fails AA; use `secondary` there) |
| `disabled` | `#A3ADA5` | disabled states only |
| `inverse` | `#FFFFFF` | text on primary |
| `success` / `error` / `info` | `#237A50` / `#B84040` / `#356A91` | status; text, `/10` tints, `/30` borders |
| `warning` | `#B7791F` | fills and borders only (3.6:1 is too light for text) |
| `warning-ink` | `#8A5A14` | text on warning tints (derived from warning for AA contrast) |

Status chips and banners use the `TONE` map in `src/index.src.html` (`error`, `warning`, `success`, `info`, `neutral`).

**Type:** Inter for the UI (`font-sans`); Merriweather 700 for editorial headings, i.e. the page title and item titles (`font-serif`);
JetBrains Mono for identifiers, URLs and error codes (`font-mono`). Fonts are bundled offline by `scripts/build-web.js`.

**Focus:** a global 2px Sage Teal `:focus-visible` outline. Don't remove outlines.

**App icon and splash:** generated from the designer's green logo (`assets/brand/logo-green.png`, background `#0C2921`)
by `scripts/make-brand-assets.py`; see its docstring for the order of commands.
