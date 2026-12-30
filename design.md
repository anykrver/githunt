---
version: alpha
name: OpenAlternative System
description: A clean, editorial directory UI with soft borders, restrained contrast, and one warm clay accent.
colors:
  primary: "#15803D"
  secondary: "#7C7C7C"
  tertiary: "#141414"
  neutral: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#4C4C4C"
  error: "#D92D20"
  border: "#E0E0E0"
  muted-surface: "#F3F4FA"
dark_colors:
  primary: "#34d399"
  secondary: "#a3a39e"
  tertiary: "#f5f5f4"
  neutral: "#121211"
  surface: "#1a1a19"
  on-surface: "#d4d4d0"
  error: "#e06b6b"
  border: "#2d2d2a"
  muted-surface: "#222220"
typography:
  headline-display:
    fontFamily: "Inter Variable"
    fontSize: 48px
    fontWeight: 550
    lineHeight: 1
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: "Inter Variable"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0em
  headline-md:
    fontFamily: "Inter Variable"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: -0.018em
  headline-sm:
    fontFamily: "Inter Variable"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: -0.015em
  body-lg:
    fontFamily: "Inter Variable"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
  body-md:
    fontFamily: "Inter Variable"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
  body-sm:
    fontFamily: "Inter Variable"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0em
  label-lg:
    fontFamily: "Inter Variable"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0em
  label-md:
    fontFamily: "Inter Variable"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0em
  label-sm:
    fontFamily: "Inter Variable"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.01em
  micro:
    fontFamily: "Inter Variable"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.02em
rounded:
  none: 0px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
spacing:
  xs: 2px
  sm: 8px
  md: 14px
  lg: 20px
  xl: 32px
  xxl: 96px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "42px"
  button-secondary:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "42px"
  button-tertiary:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
    height: "32px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tertiary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
    height: "44px"
  chip:
    backgroundColor: "{colors.muted-surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  badge:
    backgroundColor: "{colors.muted-surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.micro}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
---

# OpenAlternative

## Overview
OpenAlternative feels like a calm, pragmatic directory for a technically literate audience. The visual tone is clean and lightweight, with a strong editorial hierarchy and very little ornament beyond soft cards, subtle borders, and one warm clay accent. It balances trustworthiness with approachability: professional enough for a tool discovery platform, but still friendly and open.

## Colors
- **Primary (`#15803D`, dark `#34d399`):** A warm clay-brown used for the main call to action and key emphasis moments.
- **Secondary (`#7C7C7C`, dark `#a3a39e`):** A neutral mid-gray used for secondary text, supporting metadata, and less prominent controls.
- **Tertiary (`#141414`, dark `#f5f5f4`):** A near-black used for the strongest text and logos.
- **Neutral (`#FFFFFF`, dark `#121211`):** The base canvas color for the entire site.
- **Surface (`#FFFFFF`, dark `#1a1a19`):** Card and control surfaces stay flat and airy.
- **On-surface (`#4C4C4C`, dark `#d4d4d0`):** The default body text color.
- **Error (`#D92D20`, dark `#e06b6b`):** Validation and destructive feedback.
- **Border (`#E0E0E0`, dark `#2d2d2a`):** A light neutral border used to separate cards, inputs, and nav items.
- **Muted-surface (`#F3F4FA`, dark `#222220`):** A pale cool gray used for subtle panels, pills, and low-emphasis surfaces.

## Typography
The system uses Inter Variable throughout (`next/font/google` in [`app/layout.js`](app/layout.js)). Display headlines sit at `48px` (`fontWeight: 550`, `lineHeight: 1`, `letterSpacing: -0.025em`), body text sits at `16px` / `1.5`, and labels are compact, medium-weight, and utility-oriented with minimal uppercase styling. `Geist Mono` is reserved strictly for code blocks.

## Layout
Centered, max-width driven (`max-w-[1160px] mx-auto px-4`) in stacked sections:
1. Navigation (`Navbar`)
2. Hero (`HomeHero`)
3. Sponsor Grid (`SponsorGrid`)
4. Search / Filter Row (`DirectoryView`)
5. Card Listings (`HeroRepoCard`, `RepoRow`)

## Elevation & Depth
Depth is intentionally minimal. Structure relies on `1px` light borders, contrast, and tonal separation rather than heavy shadows, glass effects, or glossy gradients.

## Shapes & Components
- **`button-primary`:** Solid `#15803D` background, white text, `14px/500`, `6px` radius (`rounded-md`), `8px 16px` padding, `42px` height.
- **`button-secondary`:** White fill, `#E0E0E0` border, `#7C7C7C` text, `14px/500`, `8px` radius (`rounded-lg`), `8px 16px` padding, `42px` height.
- **`button-tertiary`:** Minimal inline control, `#4C4C4C` text, `14px/400`, `4px` radius (`rounded`), `6px 10px` padding, `32px` height.
- **`card`:** White surface, `#E0E0E0` border, `8px` radius (`rounded-lg`), `20px` padding.
- **`input`:** White surface, `#E0E0E0` border, `8px` radius (`rounded-lg`), `12px 14px` padding, `44px` height.
- **`chip`:** `#F3F4FA` fill, `#4C4C4C` text, `12px/500`, `rounded-full`, `4px 10px` padding.
- **`badge`:** `#F3F4FA` fill, `#7C7C7C` text, `11px/500`, `rounded-full`, `2px 8px` padding.
- **`OwnerAvatar`:** Circular (`rounded-full`) avatars with subtle border.

## Do's and Don'ts
- Do keep the UI bright, airy, and whitespace-driven (with calm `html.dark` parity).
- Do use the clay `primary` color sparingly for important calls to action.
- Do prefer thin borders and tonal surfaces over shadows for separation.
- Do keep typography neutral and highly legible with Inter Variable.
- Do use small radii for most controls and reserve full rounding for pills and avatars.
- Don't introduce saturated accent colors that fight the brand's calm tone.
- Don't use heavy drop shadows, glass effects, or glossy gradients.
- Don't over-round cards or buttons; the system should stay crisp and structured.
