---
name: "SDS-09 — Accessibility Audit and Automatic Remediation Platform — AEGIS"
description: "SDS-09: Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform. AEGIS is the product name and design system of this SEN0421 implementation."
---

# SDS-09 — Accessibility Audit and Automatic Remediation Platform: AEGIS design system

**Original course topic:** Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform. See [project identity](PROJECT_IDENTITY.md).

## Overview

AEGIS means Accessibility Evaluation and Guided Improvement System. It is the product implementation of the SDS-09 course project; the full original topic remains the academic project title. The product audits static public web pages against selected WCAG 2.1 A/AA rules, preserves evidence and supports reviewed corrections on offline copies.

### Product & Visual Language
Use a precise modern security-inspired professional tool, not a marketing landing page. Use the supplied restrained radii: 8px panels, 6px controls and 4px badges, as authorized by the user. Use deep carbon-obsidian backgrounds (`#090a0d`, `#111318`) with subtle translucent surface layering (`75%–85%` opacity + `backdrop-blur`), calm brushed platinum actions (`#c9cdd6`), muted mauve-slate metadata (`#9e95b0`), crisp zinc-white text (`#f4f4f5`), muted zinc text (`#a1a1aa`), muted ochre caution (`#cfa86e`) and dusty rose errors (`#cf7e89`). Color supplements readable status labels. Keep body text readable rather than making every label terminal-sized.

The modern vector wordmark is `images/aegis-wordmark-modern.svg`. It stays faithful to the geometric uppercase AEGIS wordmark with a plain dark glowing red `A` (`#9e1c24` with subtle crimson glow) and a `#c9cdd6` terminal cursor block. Do not round the glyphs or add generic shield clip art. Keep the wordmark legible at small sizes. Use `images/aegis-mark-modern.svg` for the app icon.

## Information architecture
Source selection -> audit summary -> Suggested improvements -> Findings explorer -> local correction and supporting evidence -> human checks -> export. History is available independently. Project stages are secondary and collapsed initially. Desktop navigation uses a sticky top navigation bar to keep primary tasks one click away while giving tables, diffs, and split panels full horizontal width. Mobile navigation uses a compact top bar with a discoverable, keyboard-accessible menu drawer.

Each recommendation must reveal its exact finding, recover from conflicting filters and clearly distinguish a candidate local correction from a human decision. Search includes finding titles, rule IDs, WCAG criteria and improvement titles/text. Show active filters with individual removal and a clear-all action. Keep the correction selection and the next local-copy action adjacent or directly linked.

## Colors

Deep carbon-obsidian surfaces (`#090a0d`, `#111318`) paired with translucent panel layers and settled, low-chroma accents create a calm, glare-free inspection console without warning-like primary hues. Brushed platinum (`#c9cdd6`) drives primary scan/remediation actions and active focus states. Muted mauve-slate (`#9e95b0`) highlights informational badges and WCAG criteria. Muted ochre (`#cfa86e`) signals caution, needs-review, or human decision required. Dusty rose (`#cf7e89`) signals rule violations, errors, and failed checks. Color always pairs with explicit text labels or icons.

```yaml
colors:
  primary: "#c9cdd6"
  on-primary: "#0e1014"
  primary-container: "#1c1f26"
  on-primary-container: "#e2e5ec"
  secondary: "#9e95b0"
  on-secondary: "#13101a"
  secondary-container: "#1b1824"
  on-secondary-container: "#cfc9db"
  surface: "#090a0d"
  surface-container-low: "#111318"
  surface-container: "#171a21"
  surface-container-high: "#1f232c"
  on-surface: "#f4f4f5"
  on-surface-variant: "#a1a1aa"
  outline: "#5d5d65"
  outline-variant: "#27272a"
  success: "#7fb89d"
  on-success: "#0c1c14"
  warning: "#cfa86e"
  on-warning: "#211809"
  warning-container: "#241d11"
  on-warning-container: "#e6cfa8"
  error: "#cf7e89"
  on-error: "#240c10"
  error-container: "#291518"
  on-error-container: "#ebc0c6"
```

## Typography

Use **Archivo** for clear, geometric technical headings, **Recursive** for high-legibility body reading and UI controls, and **Source Code Pro** for rule IDs, CSS selectors, SHA-256 hashes, diffs, and terminal metadata. Keep body text at 14px–15px for comfortable reading rather than terminal-tiny text.

```yaml
typography:
  display-lg:
    fontFamily: "Archivo"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Archivo"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Archivo"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Recursive"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Recursive"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Recursive"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Recursive"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Recursive"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Recursive"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.5px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop (1280px–1440px) uses a sticky top navigation bar paired with a centered fluid workspace (`max-w-[1200px]`) so tables, code diffs, and split inspection panels have full horizontal breathing room. Tablet (768px) wraps or collapses secondary nav items into a compact top bar. Mobile (390px and 320px) stacks all grids into a single column with a compact top header and keyboard-accessible navigation drawer.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Flat, structural layering using tonal graphite steps (`surface` -> `surface-container-low` -> `surface-container` -> `surface-container-high`) and crisp `1px` structural borders (`outline` and `outline-variant`). No drop shadows, no blur/glassmorphism, and no gradients. Active panels or primary cards use a `2px` top or left accent rule in `primary` (`#c9cdd6`) when denoting the active task focus.

## Shapes

Use **subtle, restrained corner radii** (`4px`–`8px`) on interactive controls, cards, and badges to soften the workspace without losing technical precision: `8px` (`rounded-lg`) on cards and panels, `6px` (`rounded-md`) on buttons, inputs, and code/diff containers, `4px` (`rounded-sm`) on compact badges and checkboxes, and `9999px` (`rounded-full`) on the tiny status indicator dot. Structural bars (sticky top header, footer, and tab strips) remain crisp and unrounded (`0px`).

```yaml
rounded:
  none: 0px
  DEFAULT: 6px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 10px
  full: 9999px
```

## Motion & Micro-interaction

Shared 140 ms control transitions and 220 ms panel entrances. Use motion to explain loading, disclosure and result changes. Honor `prefers-reduced-motion` by removing animation and smooth scrolling. No looping decoration. Keep visible focus (`2px` solid `#87efbd` or `#94d8ff` outline with offset) and native keyboard behavior. Provide empty, no-match, loading, failure, success and disabled-with-explanation states.

```yaml
motion:
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  panel-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  panel-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

All UI copy is English. Tone is direct, factual, and scrupulously honest about technical scope:
- Target WCAG 2.1 A/AA, sufficient contrast and clear control labels.
- Never imply that zero automated findings proves conformance.
- Human checks stay `Not tested` unless actually performed.
- Do not invent scans, scores, compliance percentages, fixed issues, or unsupported backend actions.
- Action labels use concrete verbs: `Start audit`, `Create local copy`, `Undo local change`, `Rescan local copy`, `Save check`, `Export JSON`.

## Implemented components and navigation

The supplied component sticker sheets were not attached. Working components use public/index.html, public/app.js and public/stitch.css. No Tailwind CDN or icon/font CDN is required. Fonts are bundled under public/fonts with their OFL notices. Logo and icon use public/brand/.

The sticky header and mobile disclosure menu select real workspace modules: New audit, Findings, Improvements, Local copies, Human checks and History. Audit section navigation also exposes Evidence, Export report and All tools. All tools provides the combined power-user view. Module changes preserve the current report, selected correction and unsaved checklist fields. Recommendation activation recovers conflicting filters, switches to Findings and focuses the opened remediation. Local-copy continuation opens the Copies module. New scans and saved audits open Improvements first. Project and crawl tools remain available from the home launcher.

The supplied HTML is treated as a design reference. Fixed demonstration counts, sample notes and placeholders were not copied into live data. Existing APIs, scan protections and saved records are unchanged.

## Finding navigation and ambient motion

The dedicated Findings view presents a compact index and one selected detail pane on desktop. Previous/Next actions preserve position; mobile uses a finding selector. Long affected-element HTML and failure explanations are disclosed on demand. Filters retain their original data semantics. Recommendation links select the exact finding before opening its remediation. The combined All tools view retains full inspection access.

The original-data glow keeps the clean/loaded/error color semantics and now drifts slowly over a larger lower-viewport region. Pause glow/Resume glow controls the travel and persists the preference locally. Reduced motion keeps the color signal static. The native mouse cursor is used throughout; custom pointer layers, their listeners and the terminal cursor animation have been removed.
