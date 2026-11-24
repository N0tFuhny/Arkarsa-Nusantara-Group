# Arkarsa Nusantara Group Design System

**Project:** Arkarsa Nusantara Group
**Product:** B2B egg supply and distribution
**Platform:** Vanilla HTML, CSS, and JavaScript
**Status:** Project-defined source of truth

## Design Read

Premium Agricultural Commerce for Indonesian B2B buyers.

- **Energy:** 2, balanced and credible
- **Rhythm:** 2, consistent with deliberate editorial breaks
- **Motion:** 1, restrained feedback and scroll reveals

The Pro Max catalog suggested an incompatible luxury and Liquid Glass direction. This master
uses the user's explicit project palette and the existing operational identity instead.

## Color Tokens

| Role | Hex | CSS Token |
|---|---|---|
| Deep Forest | `#244B38` | `--forest` |
| Forest 2 | `#315F49` | `--forest-2` |
| Forest 3 | `#3E7057` | `--forest-3` |
| Warm Ivory | `#F7F4EB` | `--paper` |
| Harvest Gold | `#D9AC55` | `--amber` |
| Charcoal | `#252923` | `--ink` |
| Neutral Gray | `#777C72` | `--muted` |
| White | `#FFFFFF` | `--white` |

Use Forest for primary structure, Ivory for content surfaces, Gold for one purposeful action
or marker, and Charcoal for body copy. White is reserved for focused cards and data surfaces.
Do not add gradients, neon colors, or decorative brand colors.

## Typography

- **Display and body:** Plus Jakarta Sans
- **Fallback:** DM Sans, Arial, sans-serif
- **Display weight:** 600 to 700
- **Body weight:** 400 to 500
- **Labels:** 600 to 700
- **Mobile body:** at least 16 px
- **Line height:** 1.5 to 1.75 for body copy

Use short heading measures and avoid forced line breaks. Numerical prices should remain
tabular and stable as API data loads.

## Layout

- Container: 1180 px maximum on desktop.
- Major section spacing: 64 px to 120 px.
- Component gaps: 16 px, 24 px, or 32 px.
- Mobile gutter: 16 px.
- Breakpoints: 375, 768, 1024, and 1440 px.
- Breakpoint layout must never introduce horizontal scrolling.

Use editorial sections and asymmetric grids only when they communicate a real hierarchy.
Do not turn every section into identical cards or bento mosaics.

## Components

### Primary CTA

- One primary CTA per close conversion area.
- Forest or Harvest Gold may be used when contrast remains WCAG AA.
- Minimum height: 48 px.
- Include visible hover, active, focus, and disabled states.

### Secondary action

- Use text links or outlined actions.
- Do not add decorative arrows to every control.

### Data and status

- Loading text must explain the data being requested.
- API success and fallback states must remain legible.
- Stock, price, and update date use text, not color alone.

### Cards

- Cards are used only to group operational or commercial information.
- Avoid uniform sizing and repetitive icon layouts.
- Selective shadows support elevation, not decoration.

## Navigation

Recommended public navigation order:

1. Beranda
2. Produk
3. Layanan
4. Untuk Bisnis
5. Pengiriman
6. Tentang Kami
7. Hubungi Sales

Maintain existing routes, anchor IDs, active states, mobile menu behavior, and sales links.

## Photography

Use real egg trays, packaging, warehouses, farms, and agricultural operations. Do not use
cartoons, 3D illustrations, sensor dashboards, or generic app mockups.

## Motion

- Limit nonessential motion to one or two elements per view.
- Use 150 to 300 ms for controls.
- Use 420 to 520 ms for meaningful reveal transitions.
- Never animate layout dimensions.
- Respect `prefers-reduced-motion: reduce`.

## Antislop Rules

- Reject generic AI-generated section patterns.
- Preserve real editorial markers and operational numbering.
- Do not invent testimonials, certifications, statistics, supplier partnerships, or claims.
- Keep copy specific to egg supply and B2B distribution.
- Use whitespace for hierarchy, not as blank padding.
- Challenge repeated card layouts and unnecessary decorative elements.

## Validation

Verify 375, 390, 768, 1024, and 1440 px layouts. Check keyboard navigation, visible focus,
tap target size, loading and error states, existing API hooks, WhatsApp URLs, build output,
browser console, and reduced motion.
