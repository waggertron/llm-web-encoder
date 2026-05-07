# DESIGN.md — LLM Web Encoder: Web UI

## Aesthetic Direction

**Blueprint / Signal Processor** — dark engineering aesthetic evoking oscilloscopes and technical drawings. Deep navy backgrounds, engineering grid lines, monospace typography throughout, neon cyan as the primary signal color.

## Design Tokens

```yaml
colors:
  bg: "#060d18"           # near-black with deep blue tint
  bg-2: "#0b1628"         # panel background
  bg-3: "#0f1f3a"         # elevated/active backgrounds
  border: "rgba(0,200,255,0.18)"
  border-bright: "rgba(0,200,255,0.45)"
  cyan: "#00c8ff"         # primary accent, active states, links
  amber: "#ffaa00"        # DESIGN.md, secondary actions
  green: "#00ff88"        # CONTENT.md, success states, fidelity scores
  red: "#ff3e5e"          # SECRETS.md, error states
  text: "#c8dff0"         # body text
  text-dim: "rgba(200,223,240,0.45)"   # labels, metadata
  text-bright: "#e8f4ff"  # headings

typography:
  mono: "'JetBrains Mono', 'Courier New', monospace"   # all body text, code
  display: "'Bebas Neue', sans-serif"                   # hero headings only
  base-size: 13px
  line-height: 1.6

backgrounds:
  grid: "engineering graph paper — fine 20px grid + bold 80px grid in rgba(0,180,255,0.02/0.06)"
  vignette: "radial gradient from rgba(0,120,255,0.08) at top center"
  scanline: "fixed scan animation at 0 opacity (available for loading states)"
```

## Layout

```
Nav (fixed, 48px, blur backdrop)
  LLM-WEB-ENCODER logo (cyan, display font, left)
  v0.0.1 badge (right)

Main (padding-top: 48px)
  Page content (max-width: 960–1400px depending on page, centered)
```

## Components

### `.panel`
- Background: `var(--bg-2)`
- Border: `1px solid var(--border)`
- Top highlight: 1px linear-gradient line from `var(--cyan-dim)` (pseudo-element)
- Used for: form containers, file viewers, score cards

### `.badge`
- `10px`, 700 weight, letter-spacing 0.1em, uppercase
- Variants: `badge-cyan` (active/info), `badge-amber` (running), `badge-green` (done/success), `badge-red` (error)
- Used for: job status, version labels

### `.label`
- `10px`, 700 weight, letter-spacing 0.15em, uppercase, `var(--text-dim)`
- Used for: field labels, section headers, column headers

### Mode Tab Bar
- Flush tabs with 2px bottom border for active state
- Active: `var(--bg-3)` background, colored bottom border
- Inactive: transparent, `var(--text-dim)` text
- Margin-bottom: -1px to sit on the border below

### File Tab Bar (encode/compare pages)
- Same tab pattern but uses per-file color for active state
- File colors: AGENTS=cyan, DESIGN=amber, CONTENT=green, SECRETS=red

### Score Bar
- Thin 4px track in `var(--bg-3)`
- Fill animates `width` over 1s ease
- Color matches dimension: cyan=structural, green=LLM fidelity

### Provider Pill Buttons
- Toggle-style: selected = colored border + tinted background, unselected = dim border
- Compare page: multi-select toggle

## Pages

### `/` (Home)
- Hero: display-font title "LLM WEB / ENCODER" with cyan second line
- Mode tabs: encode / decode / compare
- Form panel adapts per mode:
  - encode/compare: project path input + provider selector
  - decode: 2×2 grid of textareas for 4 files
- File explainer grid: 4 cards showing each file's role
- All sections animate in with staggered `fade-up`

### `/encode/[jobId]`
- Loading: centered blinking `◈` with pass-stage description
- Done: file tabs (AGENTS/DESIGN/CONTENT/SECRETS) + full-height pre viewer
- Draft toggle: splits into 2-column draft/distilled view (draft at 0.7 opacity)
- Download button per file, Decode back CTA at bottom

### `/decode/[jobId]`
- File tree sidebar (260px) with active left-border indicator
- Main area: sticky file header + scrollable pre content
- File count in header

### `/compare/[jobId]`
- Loading: blinking `◈`
- Scores table: provider columns × score dimensions, ScoreBar per cell
- Critique cards: one per provider — score badge, critique text, lost items
- File tab bar + side-by-side columns for selected providers

## Animations

```yaml
fade-up: "0.5s ease, opacity 0→1, translateY 16px→0"
fade-in: "0.3s ease, opacity 0→1"
blink: "1s infinite, opacity 1→0→1 (loading indicator ◈)"
pulse-glow: "box-shadow 0→20px cyan (available for emphasis)"
stagger: "animation-delay increments of 0.08s per card"
```

## Responsive

Not currently responsive — designed for 1200px+ developer desktop environments.
