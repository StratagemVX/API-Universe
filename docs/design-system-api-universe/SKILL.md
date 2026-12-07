---
name: design-system-api-universe
description: >
  Design system skill for API Universe, built on the Designed to Scale visual foundation.
  Use when authoring or auditing UI components, diagrams, typography, color surfaces,
  spacing, elevation, or interactive states in API Universe.
---

# API Universe — Design System Skill

## 1. Visual Philosophy
API Universe combines the editorial clarity of a computer science textbook with the precision of a professional API engineering laboratory. Every visual choice serves comprehension over decoration.

## 2. Color Tokens (Semantic Aliases Required)
Never use raw hex values inside components. Always reference semantic CSS custom properties from `@api-universe/design-tokens/tokens.css`:

- `color.background.primary` (`#F7EFE4`): Main page canvas
- `color.background.secondary` (`#F8F0E6`): Elevated panels, cards, sidebars
- `color.background.alternate` (`#F9F2E8`): Alternating table rows, subtle callouts
- `color.surface.positive` (`#CFE3B2`): Positive learning callouts, analogies
- `color.surface.warning` (`#F8D5CF`): Warning callouts, error diagrams, failure states
- `color.surface.database` (`#E7DDF5`): Database nodes, schema blocks, advanced concepts
- `color.surface.supporting` (`#EBE3F1`): Supporting diagrams, secondary annotations
- `color.surface.processing` (`#F6E6C9`): API gateway, middleware, processing nodes
- `color.surface.neutral` (`#F1E8DB`): Neutral containers, inactive tabs
- `color.surface.success` (`#DFF0DE`): Passed assertions, 2xx HTTP responses
- `color.surface.code` (`#F4EBE0`): Code blocks, request/response payloads
- `color.text.primary` (`#1D1B18`): Primary headings and prose
- `color.text.danger` (`#7D241D`): Destructive actions, 4xx/5xx error text, warnings
- `color.text.secondary` (`#6F6961`): Supporting descriptions
- `color.text.muted` (`#8B847A`) / `color.text.subtle` (`#8F887E`): Metadata, timestamps
- `color.status.success` (`#2F8A43`): 2xx indicators, pass badges, primary positive accent
- `color.border.strong` (`#5F584F`), `color.border.default` (`#8F877C`), `color.border.subtle` (`#B6AC9F`)

## 3. Typography
- **Editorial Headings & Storytelling**: `Times New Roman` (`--font-editorial`)
- **Code, HTTP, Technical Labels, Metrics**: `JetBrains Mono` (`--font-mono`)
- **Accessibility Deviation**: While the reference scale includes `9px`, `10px`, `12px`, `13px`, `16px`, `19px`, `30px`, long-form educational prose MUST use `--text-body` (`1rem` / `16px`) or `--text-body-lg` (`1.125rem` / `18px`) to meet WCAG 2.2 AA readability. Reserve `9px`–`12px` strictly for compact diagram micro-annotations.

## 4. Spacing, Shapes, Elevation, Motion
- **Spacing**: 4px primary grid + extracted diagram tokens (`1px`–`18px`, `24px`, `112px`, `325px`) + `44px` minimum touch target (`--space-touch`).
- **Border Radius**: Only `3px`, `4px`, `5px`, `8px`, `9px`, `10px`, `11px`, `12px`, `13px`, `14px`, `50%`.
- **Elevation**: Paper-like offset shadows (`--shadow-sm` through `--shadow-9`) with crisp dark outlines.
- **Motion**: `150ms` fast, `250ms` standard, `360ms–450ms` complex, `700ms` progress. Must respect `prefers-reduced-motion`.

## 5. Component Documentation & DoD
Every reusable component must document: Overview, Tokens, Anatomy & Variants, Responsive Behavior, States (default, hover, focus-visible, active, disabled, loading, error, empty, success, overflow), Accessibility (WCAG 2.2 AA), Content Guidelines, Anti-patterns, Props/API, Limitations, Definition of Done.
