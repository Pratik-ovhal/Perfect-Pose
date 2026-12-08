---
name: "PerfectPose Design System"
description: "Modern, dark-first camera coaching UI with warm amber highlights, soft 20px card surfaces, and friendly beginner-first typography."
---

## Overview

PerfectPose is an AI personal photography coach built with a modern, clean, camera-app feel. The interface uses a near-black charcoal canvas (`#0E0E12`) so live camera feeds, framing guides, and coaching feedback remain the undisputed focal point, while slightly lighter card surfaces (`#1A1A22`) gently group controls and guidance.

The tone is friendly, encouraging, and beginner-friendly—never clinical or intimidating. Warm amber/gold (`#FFB84D`) anchors primary actions and active coaching highlights, paired with soft coral (`#FF7A6B`) for secondary cues and soft green (`#4ADE80`) for positive confirmation states.

## Colors

The palette is dark-first by default, engineered for low-glare mobile photography outdoors and indoors.

- **Background & Surfaces:** Near-black charcoal (`#0E0E12`) forms the base canvas; elevated cards and sheets sit on `#1A1A22` with subtle `#2E2E3A` hairline borders where separation is needed.
- **Primary (`#FFB84D`):** Warm amber/gold for the single primary action per screen, active focus states, and key highlights. Paired with deep charcoal text (`#0E0E12`) for crisp WCAG AA+ legibility.
- **Secondary (`#FF7A6B`):** Soft coral for secondary highlights and gentle nudges.
- **Success (`#4ADE80`):** Soft green reserved strictly for privacy checkmarks, good-lighting indicators, and alignment confirmation.
- **Text:** High-contrast off-white (`#F5F5F7`) for headings and primary copy, and light grey (`#B8B6C0`) for supporting subtext.

```yaml
colors:
  primary: "#FFB84D"
  on-primary: "#0E0E12"
  primary-container: "#33250F"
  on-primary-container: "#FFDDB3"
  secondary: "#FF7A6B"
  on-secondary: "#0E0E12"
  secondary-container: "#381B18"
  on-secondary-container: "#FFDAD5"
  success: "#4ADE80"
  on-success: "#0E0E12"
  success-container: "#132E1E"
  on-success-container: "#BBF7D0"
  error: "#FF5449"
  on-error: "#0E0E12"
  background: "#0E0E12"
  on-background: "#F5F5F7"
  surface: "#1A1A22"
  on-surface: "#F5F5F7"
  surface-variant: "#24242E"
  on-surface-variant: "#B8B6C0"
  outline: "#2E2E3A"
  outline-variant: "#23232D"
```

## Typography

**Poppins** gives headlines and primary actions a friendly, geometric confidence, while **Inter** keeps body copy and privacy details effortlessly readable at 16px and above on mobile screens.

```yaml
typography:
  display-lg:
    fontFamily: "Poppins"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Poppins"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Poppins"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  title-md:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

## Layout & Spacing

Mobile-first responsive layout (`390px` base, scaling gracefully up to centered `max-w-md` containers on larger screens) built on an 8px spacing rhythm. Generous breathing room keeps each screen focused on one primary action with zero clutter.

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

Tonal layering replaces heavy drop shadows. The near-black canvas (`#0E0E12`) recedes behind `#1A1A22` cards and `#24242E` interactive pills, with subtle `1px` `#2E2E3A` hairline borders defining card edges cleanly in dark mode.

## Shapes

Soft, approachable geometry: `20px` (`rounded-lg`) for cards and sheets, `9999px` (`rounded-full`) for thumb-friendly pill buttons (minimum `48px` tall) and trust badges, and `12px` (`rounded`) for inner icon wells.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and calm, like a responsive camera shutter. Tap feedback resolves in `120ms`, while cards and sheets ease in smoothly without distracting bounce.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Friendly, encouraging, and plain-spoken. Speak like a supportive friend holding the camera, never like technical documentation.
- **Capitalisation:** Sentence case for headlines, buttons, and checklist rows ("Allow camera and start", "Take better photos, live.").
- **Clarity:** Short, reassuring sentences. Lead with what the user gets, and make privacy guarantees explicit and verifiable.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
