---
name: NoteTodo
colors:
  surface: '#f9f9ff'
  surface-dim: '#d8d9e5'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f3fe'
  surface-container: '#ecedf9'
  surface-container-high: '#e6e8f3'
  surface-container-highest: '#e0e2ed'
  on-surface: '#181c23'
  on-surface-variant: '#414755'
  inverse-surface: '#2d3039'
  inverse-on-surface: '#eef0fc'
  outline: '#717786'
  outline-variant: '#c1c6d7'
  surface-tint: '#005bc1'
  primary: '#0058bc'
  on-primary: '#ffffff'
  primary-container: '#0070eb'
  on-primary-container: '#fefcff'
  inverse-primary: '#adc6ff'
  secondary: '#5d5e63'
  on-secondary: '#ffffff'
  secondary-container: '#e0dfe4'
  on-secondary-container: '#626267'
  tertiary: '#9e3d00'
  on-tertiary: '#ffffff'
  tertiary-container: '#c64f00'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a41'
  on-primary-fixed-variant: '#004493'
  secondary-fixed: '#e3e2e7'
  secondary-fixed-dim: '#c6c6cb'
  on-secondary-fixed: '#1a1b1f'
  on-secondary-fixed-variant: '#46464b'
  tertiary-fixed: '#ffdbcc'
  tertiary-fixed-dim: '#ffb595'
  on-tertiary-fixed: '#351000'
  on-tertiary-fixed-variant: '#7c2e00'
  background: '#f9f9ff'
  on-background: '#181c23'
  surface-variant: '#e0e2ed'
typography:
  display:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  container-max: 1200px
  sidebar-width: 260px
  gutter: 20px
---

## Brand & Style
The design system is rooted in the philosophy of **Intelligent Minimalism**. It prioritizes focus and clarity, creating an environment where the user’s content is the hero. Drawing inspiration from premium hardware aesthetics, the UI utilizes generous whitespace, precise typography, and a "physical" layering approach to create a sense of calm productivity.

The target audience consists of professionals and creatives who value an editorial-quality interface that feels both powerful and unobtrusive. The emotional response is one of "organized serenity"—reducing cognitive load through a restrained color palette and predictable, high-quality interactions.

## Colors
The color palette is intentionally limited to maintain a high-end, professional feel. 
- **Primary Accent:** A calm, vibrant blue used sparingly for actionable elements and focus indicators.
- **Surface Strategy:** We use a "Level 0" soft gray for the main application background to reduce glare, and "Level 1" pure white for interactive cards and content areas to create a natural depth.
- **Grayscale:** Typography utilizes deep off-blacks for maximum readability without the harshness of pure black, while secondary text uses a muted gray to establish clear information hierarchy.

## Typography
This design system employs **Inter** for its systematic, neutral, and highly legible qualities. The type scale is inspired by editorial layouts, emphasizing strong contrast between headers and body copy. 

- **Weight Usage:** Use SemiBold (600) for headlines to provide structural anchor points. Use Regular (400) for all long-form content to ensure a lightweight feel.
- **Spacing:** For larger display sizes, negative letter-spacing is applied to maintain a tight, "designed" look. Small labels use slight tracking increases to preserve legibility.

## Layout & Spacing
The layout follows a **Hybrid Fixed-Fluid Model**. Sidebars and navigation elements occupy fixed widths to provide a stable anchor, while the primary content area expands fluidly to fill the viewport.

- **Grid:** A 12-column grid is used for complex dashboard views, while simple note-taking views use a centered 800px max-width container for focus.
- **Rhythm:** All spacing must be a multiple of 4px. Use 24px (lg) for internal card padding and 16px (md) for list item spacing to ensure a spacious, premium feel.
- **Mobile:** Margins reduce to 16px, and sidebars transition to full-screen overlays or bottom sheets.

## Elevation & Depth
Depth is communicated through a combination of **Tonal Layering** and **Ambient Shadows**.

1.  **Level 0 (Background):** #F5F5F7 — The base canvas.
2.  **Level 1 (Cards/Sidebar):** #FFFFFF — Elevated via a subtle 1px border (#E5E5E7).
3.  **Level 2 (Popovers/Modals):** #FFFFFF — Elevated via a soft, highly diffused shadow: `0 10px 30px rgba(0,0,0,0.08)`.

Avoid using heavy shadows on standard cards; rely on the background color contrast and thin borders to define boundaries.

## Shapes
The shape language is defined by large, "squircle-like" radii. 
- **Standard UI Elements:** (Buttons, Input fields) use a 10px - 12px radius.
- **Containers:** (Cards, Modals) use a 16px (`rounded-lg`) radius.
- **Selection States:** Use an 8px radius for hover states on list items to keep the visual "inner" padding consistent.

## Components
- **Buttons:** Primary buttons use a solid Blue (#007AFF) background with white text. Secondary buttons use a light gray ghost style with blue text. Transitions should be a subtle 200ms ease.
- **Sidebars:** Use a semi-transparent blur (backdrop-filter: blur(20px)) when overlaid. Active navigation items are indicated by a subtle light-blue background tint and a blue vertical "pill" indicator.
- **Checkboxes:** Custom-styled circular or highly rounded boxes. When checked, they fill with the primary blue and display a white checkmark.
- **Search Inputs:** Full-width with a light gray background (#E5E5E7 at 50% opacity) that expands slightly on focus. Include a subtle magnifying glass icon in the secondary text color.
- **List Items:** Feature a transparent background by default. On hover, apply a very subtle gray (#F0F0F2). On active/click, provide a gentle scale-down effect (0.98).
- **Cards:** White background, 16px radius, and a 1px border. No shadow unless the card is "picked up" or dragged.