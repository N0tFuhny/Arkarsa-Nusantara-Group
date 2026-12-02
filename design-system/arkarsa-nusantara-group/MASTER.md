# Arkarsa Nusantara Group Design System

**Product:** B2B egg supply and distribution for businesses in Jabodetabek
**Platform:** Responsive website built with HTML, CSS, and JavaScript
**Design status:** Documents the active public website and admin portal, plus the refinement standards and execution backlog below
**Audit basis:** Commit `435bd53` ("admin page tone fixing"), rendered in headless Chromium at 375, 768, 1024, and 1440 px with a mocked settings API. Web fonts did not load in that environment, so type metrics used fallback fonts. Re-measure with the real font before treating any figure as final.

Execute this document within the constraints of `AGENTS.md`. Where the two disagree, stop and report the conflict instead of choosing silently.

## Design Read

An Indonesian B2B supplier site for bakery operators, cake shops, wholesalers, and distribution partners. It should feel dependable, direct, and operational, with the product and supply process as the visual focus.

- **Energy:** 2, measured and assured
- **Rhythm:** 2, editorial sections with a clear change of pace between the homepage story, product details, and company information
- **Motion:** 1, restrained transitions that clarify progress or state

The visual identity uses Deep Navy, Yolk Amber, and a cool off-white surface. Real egg, packaging, warehouse, and distribution photography grounds the site in a physical supply business.

## Color Tokens

| Role | Hex | CSS token | Use |
|---|---|---|---|
| Deep Navy | `#0c284c` | `--color-navy` / `--forest` | Hero fields, headings, navigation, and primary structure |
| Navy Hover | `#15365c` | Admin state color | Hover and selected states on dark controls |
| Navy Secondary | `#1d4775` | Admin focus color | Focus outline on light surfaces |
| Yolk Amber | `#e8a024` | `--color-amber` / `--amber` | Primary actions, section markers, and limited emphasis |
| Amber Text | `#8a5b11` | `--color-amber-text` / `--forest-3` | Amber-colored text on light backgrounds |
| Pale Gold | `#e8c98f` | Highlight color | Highlight text and focus indicators on navy backgrounds |
| Off-White | `#f4f6f9` | `--color-surface-alt` / `--paper` | Framed photo stages, supporting sections, and page surfaces. Despite the earlier name "Warm Off-White", this is a cool tint |
| Warm Ivory | `#f3f1e8` | Legacy product surface | Retired in P2-2; do not use |
| White | `#ffffff` | `--color-surface` / `--white` | Main reading surface and form fields |
| Ink | `#172b43` | `--color-text` / `--ink` | Main text on light backgrounds |
| Muted Text | `#4a5568` | `--color-text-muted` / `--muted` | Supporting copy and labels |
| Border | `#d9dee6` | `--color-border` / `--line` | Dividers, fields, and quiet boundaries |

For new code use the `--color-*` names. Treat `--forest`, `--paper`, `--ink`, `--amber`, `--white`, `--muted`, and `--line` as legacy aliases, and do not use `--forest-3` in new work.

Keep text readable against its surface. Use the darker amber for text on light backgrounds and pale gold for text on navy. Preserve green and red only for meaningful success and error states; any other green is a leftover and should be replaced. Avoid generic startup gradients and glows. Retain the existing restrained cover texture and photo overlays where they support the page identity or image legibility.

Contrast references already verified: navy on white about 14:1, amber on navy about 6.4:1, amber text `#8a5b11` on white about 5.9:1, muted `#4a5568` on white about 7.5:1. Yolk amber on white is only about 2.2:1, so use it as a fill or rule, never as text on a light surface.

## Typography

- Public pages use **Plus Jakarta Sans** for headings and body copy, with Arial or sans-serif fallbacks.
- The admin portal uses Plus Jakarta Sans for interface copy and Georgia for editorial display headings.
- Body text is 16 px on public pages, with comfortable line height and controlled line length (about 60 to 75 characters).
- Prices and quantities use tabular numerals and retain their space while API data loads.
- Keep labels concise and use Indonesian B2B language. Avoid unsupported sales claims and generic startup wording.
- Apply `text-wrap: balance` to headings and keep product names and `Grade A` together where possible.

### Type scale (target)

Use one fluid scale for every public page. Do not size headings per page.

| Token | Value | Approx. result at 375 / 768 / 1024 / 1440 px | Use |
|---|---|---|---|
| `--text-display` | `clamp(2.25rem, 1.6rem + 3.2vw, 4.25rem)` | 37 / 50 / 58 / 68 px | Homepage h1 only |
| `--text-h1` | `clamp(2rem, 1.5rem + 2.6vw, 3.5rem)` | 34 / 44 / 51 / 56 px | h1 on Product and About |
| `--text-h2` | `clamp(1.625rem, 1.25rem + 1.6vw, 2.5rem)` | 26 / 32 / 36 / 40 px | Section and chapter headings |
| `--text-h3` | `clamp(1.125rem, 1rem + .6vw, 1.375rem)` | 19 / 21 / 22 / 22 px | Sub-headings |
| `--text-body` | `1rem` | 16 px | Body |
| `--text-small` | `.875rem` | 14 px | Notes, helper text |
| `--text-label` | `.75rem`, uppercase, `letter-spacing: .08em` | 12 px | Kickers, chapter indices, table labels |

**Hard floor: no visible text below 12 px.** The only exception is an `aria-hidden` decorative watermark. Footer region labels, brand descriptors, and profile index labels must follow this floor.

## Shared Chrome (all public pages)

Header, navigation, footer, gutters, and page rhythm must be identical across Home, Product, and About.

- **Header:** white and sticky. Show the transparent wordmark only, at about 44 px tall on desktop and 36 to 40 px on mobile. The wordmark already reads "Arkarsa Nusantara Group", so keep the text brand (`brand.name`, `brand.sub`, `brand.descriptor`) in the DOM as `sr-only` rather than printing it beside the logo. The brand link needs a hit area of at least 44 px.
- **Navigation:** the same items in the same order on every page, with `aria-current` marking the current page. Target list: Beranda, Produk, Untuk Bisnis, Tentang Kami, then the Hubungi Sales button. "Layanan" and "Pengiriman" describe the same story and service content, so merge them into one entry that keeps the existing anchors (`#capabilities`, `#sectors`, `#delivery`) resolving. Labels are content keys under `navigation.*`; see Content Source of Truth before changing them.
- **Header height:** keep it near 72 to 77 px so the sticky stage offset (96 px) stays correct.
- **Footer:** same markup on every page. Keep the existing circular logo asset, or use a white wordmark variant if one is supplied. Footer text follows the 12 px floor.
- **Mobile:** on every page that has a primary action, reserve space for the fixed action bar (64 px maximum).

## Public Page Composition

### Homepage

- A white sticky header holds the transparent Arkarsa wordmark and the public navigation.
- A Deep Navy opening section uses a large editorial headline, one Yolk Amber highlight, a concise supply description, and a small operational status strip.
  - Use one kicker line. Do not repeat the same idea in a second label on the right.
  - Replace the three small text chips under the description with the four verified facts (see Verified Business Facts), each as a short phrase.
  - The low-contrast watermark must be the Arkarsa wordmark or be removed. The current "ANG" letters are not recognizable as a brand mark.
  - On a 1440 x 900 viewport, the primary action and the status strip must both be above the fold. At 375 x 812 the primary action and the price must be visible without scrolling.
- Short amber rules, compact chapter indices, a low-contrast brand watermark, and the photo-stage progress marker form the recurring identity details.
- The story section is a centered split layout with a framed photo stage on the left and the chapter copy on the right. Target a 40/60 visual-to-copy balance, up to 1280 px wide, with a 3.5 to 4 rem gap.
  - Grid: `grid-template-columns: minmax(0, 2fr) minmax(0, 3fr)` with `gap: clamp(2.5rem, 4vw, 4rem)`.
  - Chapter minimum height: `clamp(480px, 70vh, 640px)`, so the sticky stage stays in sync without long empty stretches.
- On desktop, keep the photo stage sticky at 96 px from the top. Frame one 4:3 image at a time, up to 440 px high, and place its chapter caption, progress, stock, and price information below it.
- Use one image per story chapter and a clean crossfade. Do not layer inset or picture-in-picture photography.
- **Chapter order follows the supply chain, beginning at the farm.** Four chapters, one image each:
  1. Kandang: `image_3`, the farm. States that Arkarsa has its own farm.
  2. Sortir harian: `image_1`, the tray close-up. Holds the Grade A explanation.
  3. Timbang dan kemas: `image_2`, packed pallets. States the 15 kg crate and the precision scale.
  4. Konfirmasi dan pengiriman: `image_4`, stock in storage. States same-day confirmation, Jabodetabek coverage, and the business-type tabs.
  Progress reads `01 / 04` to `04 / 04` and ends on the delivery chapter.
- The order calculator is **not** a story chapter and does not use a stage photo. Place it in its own section after the story, on the alternate surface. On desktop use two columns: inputs on the left, brief preview and WhatsApp action on the right. On mobile use one column.
- Follow the story with the practical service, company, and contact sections. Use editorial rules and data groupings where they explain actual supply details; avoid repeating the same card grid across sections.

### Product Page

- Present the egg product name and grade as one compact heading, followed by a real product photograph, current availability and price, and concise specifications.
- The accent word in the heading ("Grade A") uses Amber Text or Deep Navy, not green.
- Keep the request form close to its product context. Show field progress, a request summary, validation errors, and the WhatsApp handoff clearly.
- Explain that Grade A is Arkarsa's product category, not a third-party certification claim.

### About Page

- Use a Deep Navy cover with an editorial statement and a real company photograph.
- Text on navy must reach at least 4.5:1. Profile values currently render in a dim green on navy; replace them with off-white or pale gold.
- Explain the company, its supply process, and operating area in readable sections. Because Arkarsa runs its own farm, describe it as a farm and distributor, not as a distributor only. Use numbered steps only where they describe the actual request process.
- Close with a direct contact action for prospective business customers.

### Admin Portal

- Use the same navy, amber, off-white, ink, and border colors as the public dashboard.
- Keep its layout compact and task-oriented: price and availability settings, site image controls, and editable content grouped by category.
- Preserve clear selected, loading, saved, error, and disabled states. Keep controls operable by keyboard and usable on a narrow screen.
- Retain Georgia display headings as the admin's current editorial distinction; interface copy remains Plus Jakarta Sans.

## Layout and Responsive Behavior

- Public content containers can grow to 1320 px. The homepage story stage is separately capped at 1280 px and centered.
- Main page gutters are about 24 px on desktop and 16 px on mobile.
- Use responsive breakpoints already present in the site: 1023 px for the story layout, 900 px for navigation and supporting page layouts, and 760 px for compact mobile typography and spacing. Admin content also adapts at 680 px.
- Below 1024 px, remove the large sticky photo stage and show a compact 16:9 photo in each story chapter. Cap chapter photos at 240 px on tablet and 220 px on narrow phones, with a 10 px radius.
- On mobile, use 2.5 rem chapter spacing and a fixed order action bar no taller than 64 px. Reserve page space so the bar does not cover the footer or form content.
- Product and company photos should not exceed 440 px on desktop, 240 px on tablet, or 220 px on narrow phones.
- Vertical section padding follows one scale on all pages: about 40 px on mobile, 56 px on tablet, and 72 to 96 px on desktop. Do not exceed 100 px.
- Page surfaces follow one pattern: white for reading, `#f4f6f9` for supporting sections, Deep Navy for opening and emphasis fields. Product and About use the same pattern as Home.
- Check layouts at 375, 768, 1024, and 1440 px. Prevent horizontal overflow, clipped headings, and orphaned grade labels.

## Components and Interaction

- Give each conversion area one primary action. Use text links for secondary actions.
- Buttons and fields need clear hover, active, focus, disabled, loading, success, and error states where relevant.
- **Touch targets are at least 44 x 44 px** for every public control, including the brand link, footer links, and text links used as actions. The compact admin navigation and media actions are denser than the public controls; raise them when those controls are next revised.
- Keep visible keyboard focus on every interactive element.
- Business tabs support click and arrow-key navigation. The mobile navigation exposes its open state and remains keyboard accessible.
- The order calculator updates quantity, weight, destination, estimate, product form link, and WhatsApp message together. The estimate covers the product price only and is labeled as an estimate; delivery cost is confirmed by sales.
- Keep the existing public routes, content selectors, `/api/settings` integration, media paths, and WhatsApp URL encoding intact.
- Describe loading and fallback data in text. Do not rely on color alone to communicate stock, errors, or success.

## Photography and Assets

- Use the existing Arkarsa wordmark and real egg, packaging, and distribution photos under `frontend/Artifacts/`.
- Keep the transparent PNG wordmark in public page headers. Preserve the existing logo asset for contexts where it is already used, including the social preview image.
- Reserve image dimensions or aspect ratios to prevent layout shift. Load the hero image eagerly and defer below-the-fold photography.
- Serve the optimized WebP files, never the multi-megabyte originals, on public pages.
- Do not add stock illustrations, SaaS dashboard imagery, IoT graphics, fictional customer logos, or invented team photography. There is no photo yet of weighing, vehicles, or handover; leave those moments text-only until real photos exist.

## Motion

- Motion is a small part of the information hierarchy: chapter photo crossfades, restrained section reveals, and short feedback on interactive controls.
- Use motion to clarify a state or direction, not as decoration across every element.
- Avoid animating layout dimensions. Keep transitions brief and preserve the current page's restrained motion character.
- Respect `prefers-reduced-motion: reduce` by removing nonessential reveals and transitions. The media query already exists; confirm that it also covers the stage crossfade and the progress marker.

## Content Boundaries

- Write in natural Indonesian for business buyers seeking recurring egg supply.
- Do not invent testimonials, customer names, supplier relationships, certifications, statistics, service guarantees, or delivery claims.
- Prices, stock, and operational dates must come from the existing settings API or be clearly identified as needing confirmation from sales.
- Keep delivery coverage and terms qualified by destination, quantity, availability, and sales confirmation.

### Verified Business Facts

These facts were confirmed by the business owner and may be stated as written:

- Arkarsa operates its own poultry farm (peternakan sendiri).
- Eggs are sorted daily (sortir harian).
- Price and delivery-slot confirmation by sales happens on the same day (konfirmasi hari yang sama).
- Eggs are weighed on a precision scale (timbangan presisi), with a standard crate of 15 kg.

Do not add figures or details around these facts, such as flock size, farm area, farm location, or delivery times, without new confirmation from the owner. Claims removed earlier must not return: a 100% return guarantee, a fixed price in rupiah per kilogram, a 750 kg minimum order, and free delivery within a fixed radius.

## Content Source of Truth

Visible copy lives in two places that must agree: the HTML fallback text and `frontend/site-content.json`. The page first shows the HTML text, then replaces it with the API content (or the JSON defaults) after load. If they differ, visitors see the text change.

The audit found this drift: the HTML says "dari peternakan sendiri" in the hero and "Peti 15 kg untuk kebutuhan usaha" in the delivery chapter, but after load the page shows the older defaults "Pasokan telur berkualitas untuk pertumbuhan bisnis Anda" and "Tentukan jadwal kirim bersama tim kami".

Workflow for any text change on an element with `data-content`:

1. Edit the default value in `frontend/site-content.json` and keep its entry in `fields` so the admin can still edit it.
2. Append the previous defaults as a snapshot in `backend/content-history.json`, so stored copy that was never edited refreshes to the new default. Copy the admin has edited keeps its value.
3. Run `npm run sync:content`, then `npm run check:content`.
4. Never change the HTML text of a `data-content` element by itself. The sync script overwrites it from the defaults, and the API replaces it on load.

Changing the set of content keys (adding, removing, or renaming) is a backend-level change. The server accepts stored content only if its keys match the defaults exactly; otherwise `/api/settings` returns the defaults. Treat key changes as requiring owner approval and a migration test with a database before merging.

## Measured Baseline (commit `435bd53`)

Use these figures as the original reference and re-measure after each backlog item. Post-item measurements use headless Edge at 375, 768, 1024, and 1440 px with mocked settings. Google web fonts did not load in that baseline environment, so its typography values use fallback fonts. P2-2 was re-measured in headless Opera GX at 375, 768, 1024, and 1440 px with a mocked API and Plus Jakarta Sans loaded; heights use a 900 px viewport.

| Measure | Baseline (`435bd53`) | After P0-1 | After P0-2 | After P0-3 | After P0-4 | After P0-5 | After P1-1 | After P1-2 | After P1-3 | After P2-1 | After P2-2 | Target |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Smallest visible text | 7.2 to 8.3 px (footer region, brand descriptor, profile labels) | 7.2 to 8.32 px across Home, Product, and About at all four widths | 12 px on Home, Product, and About at all four widths | 12 px on all three pages at all four widths | 12 px on all three pages at all four widths | 12 px | 12 px | 12 px | 12 px | 12 px | 12 px across Home, Product, and About at all four widths | 12 px |
| Homepage h1 at 375 / 768 / 1024 / 1440 | 30 / 43.8 / 74.8 / 105 px | 30 / 43.8 / 74.8 / 105.1 px | 30 / 43.8 / 74.8 / 105.1 px | 30 / 43.8 / 74.8 / 105.1 px | 30 / 43.8 / 74.8 / 105.1 px | 37 / 50 / 58 / 68 px | 37 / 50 / 58 / 68 px | 37.6 / 50.2 / 58.4 / 68 px | 37.6 / 50.2 / 58.4 / 68 px | 37.6 / 50.2 / 58.4 / 68 px | 37.6 / 50.176 / 58.368 / 68 px | 37 / 50 / 58 / 68 px |
| Product h1 at 375 / 1440 | 28 / 79 px | 28 / 79.2 px | 28 / 79.2 px | 28 / 79.2 px | 28 / 79.2 px | 34 / 56 px | 34 / 56 px | 34 / 56 px | 34 / 56 px | 33.8 / 44 / 50.6 / 56 px at 375 / 768 / 1024 / 1440 | 33.75 / 43.968 / 50.624 / 56 px at 375 / 768 / 1024 / 1440 | 34 / 56 px |
| About h1 at 375 / 1440 | 44.8 / 86 px | 44.8 / 86.4 px | 44.8 / 86.4 px | 44.8 / 86.4 px | 44.8 / 86.4 px | 34 / 56 px | 34 / 56 px | 34 / 56 px | 34 / 56 px | 33.8 / 44 / 50.6 / 56 px at 375 / 768 / 1024 / 1440 | 33.75 / 43.968 / 50.624 / 56 px at 375 / 768 / 1024 / 1440 | 34 / 56 px |
| Shared section heading scale (h2 / h3) | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | h2 26 / 32.3 / 36.4 / 40 px; h3 18.3 / 20.6 / 22 / 22 px | h2 26 / 32.288 / 36.384 / 40 px; h3 18.25 / 20.608 / 22 / 22 px | Shared h2/h3 tokens across public pages |
| Story grid at 1440 (stage / copy / gap) | 36% / 54% / about 10% | 38.1% / 57.2% / 4.7% | 38.1% / 57.2% / 4.7% | 38.1% / 57.2% / 4.7% | 38.1% / 57.2% / 4.7% | 40% / 60% minus a 3.5 to 4 rem gap | 38.1% / 57.2% / 4.7% (463 / 695 / 58 px) | 38.1% / 57.2% / 4.7% (463 / 695 / 58 px) | 38.1% / 57.2% / 4.7% (463 / 695 / 58 px) | 38.1% / 57.2% / 4.7% (463 / 695 / 58 px) | 38.1% / 57.2% / 4.7% (463 / 695 / 58 px) | 40% / 60% minus a 3.5 to 4 rem gap |
| Story grid at 1024 (stage / copy / gap) | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | 40% / 60% track split; 56 px gap | 40% / 60% track split; 56 px gap | 40% / 60% track split; 56 px gap | 40% / 60% track split; 56 px gap | About 40% stage, 3.5 to 4 rem gap |
| Story chapter minimum height (desktop) | 790 px | 790 px | 790 px | 790 px | 790 px | `clamp(480px, 70vh, 640px)` | 790 px | 790 px | 630 px minimum at both widths; longer sections grow to 744.5 px (1024) / 830.8 px (1440) | 630 px minimum at both widths; long sections grow to 814.2 px (1024) / 853.1 px (1440) | 630 px minimum at both widths; longer sections grow to 744.5 px (1024) / 830.8 px (1440) | `clamp(480px, 70vh, 640px)` |
| Homepage story sequence | Sorting first; calculator counted as chapter 04 | Unchanged | Unchanged | Unchanged | Unchanged | Unchanged | Kandang -> Sortir harian -> Timbang dan kemas -> Konfirmasi dan pengiriman; progress 01 / 04 to 04 / 04; calculator standalone | Kandang -> Sortir harian -> Timbang dan kemas -> Konfirmasi dan pengiriman; progress 01 / 04 to 04 / 04; calculator standalone | Kandang -> Sortir harian -> Timbang dan kemas -> Konfirmasi dan pengiriman; progress 01 / 04 to 04 / 04; calculator standalone | Kandang -> Sortir harian -> Timbang dan kemas -> Konfirmasi dan pengiriman; progress 01 / 04 to 04 / 04; calculator standalone | Kandang -> Sortir harian -> Timbang dan kemas -> Konfirmasi dan pengiriman; progress 01 / 04 to 04 / 04; calculator standalone | Four ordered supply stages, calculator outside story |
| Homepage hero quick facts | Three service chips | Three service chips | Three service chips | Three service chips | Three service chips | Three service chips | Three service chips | Four verified facts (three editable fields and one static fact) | Four verified facts (three editable fields and one static fact) | Four verified facts (three editable fields and one static fact) | Four verified facts (three editable fields and one static fact) | Four verified facts |
| Hero height at 1440 x 900 | 937 px (taller than the viewport) | 1,044 px | 1,045 px | 1,045 px | 1,045 px | At most the viewport height minus the header | At most the viewport height minus the header | 602 px; action bottom 513 px, status strip bottom 659 px | 602 px; action bottom 513 px, status strip bottom 659 px | 602 px; action bottom 513 px, status strip bottom 659 px | 602 px; action bottom 513 px, status strip bottom 659 px | At most the viewport height minus the header |
| Homepage fold checks | 1440 status strip below fold; 375 action and price within fold | 1440 action 916 / strip 1,102 px; 375 action 626 / price 790 px | Unchanged | Unchanged | Unchanged | Unchanged | 1440 action 916 / strip 1,102 px; 375 action 626 / price 790 px | 1440 action bottom 513 / strip 659 px; 375 action bottom 608 / price 747 px | 1440 action bottom 513 / strip 659 px; 375 action bottom 608 / price 747 px | 1440 action bottom 513 / strip 659 px; 375 action bottom 608 / price 747 px | 1440 action bottom 513 / strip 659 px; 375 action bottom 608 / price 747 px | 1440 status strip and action within 900 px; 375 action and price within 812 px |
| Homepage height at 375 | 8,187 px | 8,187 px | 8,390 px | 8,413 px | 8,413 px | At most about 6,500 px | 8,917 px | 8,875 px | 8,875 px (mobile rule remains auto height) | 8,752 px | 8,903 px (375 x 900, mocked settings, font loaded) | At most about 6,500 px |
| Homepage first-load transfer | about 830 KB, mocked API | 841 KiB, mocked API, at 1440 px | 842 KiB, mocked API, at 1440 px | 842 KiB, mocked API, at 1440 px | 842 KiB, mocked API, at 1440 px | At most 1 MB with real data | 820 KiB, mocked API, at 1440 px | 379 KiB (387,631 bytes), mocked API, at 1440 px | 379 KiB (387,631 bytes), mocked API, at 1440 px | 379 KiB (387,631 bytes), mocked API, at 1440 px | 379 KiB (387,631 bytes), mocked API, at 1440 px | At most 1 MB with real data |
| Controls under 44 px | brand link 36 px, footer brand link 42 px, one inline link 41 x 18 px | At 375 px, 4 visible on Home; at desktop, 3 visible on Home. Includes brand link 251 x 36 px, footer brand 213 x 42 px, inline link 119 x 15 px, skip link 146 x 43 px | Unchanged from P0-1 | None on Home, Product, and About at all four widths | None on Home, Product, and About at all four widths | None | None | None | None | None | None on Home, Product, and About at all four widths | None |
| Product Grade A text contrast on white | Not measured | Not measured | Not measured | Not measured | 3.57:1 (sage green) | 5.86:1 (Amber Text) | At least 4.5:1 | At least 4.5:1 | At least 4.5:1 | At least 4.5:1 | At least 4.5:1 | At least 4.5:1 |
| About profile text contrast on navy | Not measured | Not measured | Not measured | Not measured | 2.51:1 (dim label) | 9.26:1 labels / 11.86:1 values | 9.26:1 labels / 11.86:1 values | 9.26:1 labels / 11.86:1 values | 9.26:1 labels / 11.86:1 values | 9.26:1 labels / 11.86:1 values | 9.26:1 labels / 11.86:1 values | At least 4.5:1 |
| Header wordmark | 82 x 40 px with text brand printed beside it | 82 x 40 px desktop; 74 x 36 px mobile, with text brand beside it | Unchanged from P0-1 | 82 x 40 px desktop; 74 x 36 px mobile, image size unchanged | 91 x 44 px desktop; 74 x 36 px mobile, brand copy is sr-only | Wordmark only, about 44 px tall | Wordmark only, about 44 px tall | Wordmark only, about 44 px tall | Wordmark only, about 44 px tall | Wordmark only, about 44 px tall | Wordmark only, about 44 px tall | Wordmark only, about 44 px tall |
| Horizontal overflow | None at all four widths | None on Home, Product, and About at all four widths | None on Home, Product, and About at all four widths | None on Home, Product, and About at all four widths | None on Home, Product, and About at all four widths | None | None | None | None | None | None on Home, Product, and About at all four widths | None |
| Product page height at 375 / 768 / 1024 / 1440 | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | 4,030 / 2,993 / 2,709 / 2,795 px (900 px viewport height) | No overflow or clipped content |
| About page height at 375 / 768 / 1024 / 1440 | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | 3,517 / 3,332 / 2,824 / 3,115 px (900 px viewport height) | No overflow or clipped content |
| Product active section surfaces | Warm Ivory and white surfaces with navy emphasis | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Warm Ivory remains on Product sections | Headless browser: Product hero/details/form white; overview/request/summary #f4f6f9; facts/utility/footer #0c284c; no Warm Ivory surfaces | Same white, #f4f6f9, and navy emphasis pattern as Home and About |
## Execution Backlog

Work in this order, one item per commit, and re-measure after each. Items marked **[approval]** change structure, navigation labels, or content keys and need the owner's go-ahead before merging.

### P0: Correctness and consistency

- **P0-1. Copy parity.** Align `site-content.json` defaults with the HTML copy using the Content Source of Truth workflow. Acceptance: after load, no visible text changes except price, stock, and dates.
- **P0-2. 12 px type floor.** Raise every label, footer line, brand descriptor, and index label to at least 12 px. Acceptance: smallest visible text is 12 px at all four widths.
- **P0-3. 44 px touch targets.** Fix the brand link, footer brand link, and the 41 x 18 px inline link on Product. Acceptance: no public control under 44 x 44 px.
- **P0-4. Shared header and navigation. [approval]** Same items, order, and `aria-current` on Home, Product, and About; wordmark-only brand. Acceptance: header markup differs between pages only by the current-page marker.
- **P0-5. Remove leftover green and fix contrast.** Replace the sage-green "Grade A" accent on Product and the dim green profile values on About. Acceptance: no green outside success states, and text on navy is at least 4.5:1.

### P1: Story and hierarchy

- **P1-1. Farm-first story. [approval]** Reorder to the four chapters in Homepage composition and move the calculator into its own section. Acceptance: progress runs `01 / 04` to `04 / 04`, and the farm photo appears first.
- **P1-2. Hero.** Apply the type scale, one kicker, the four verified facts, a wordmark watermark, and the fold rules. Acceptance: primary action and status strip above the fold at 1440 x 900; primary action and price above the fold at 375 x 812.
- **P1-3. Story grid.** Apply the 2fr/3fr grid, gap, and chapter minimum height. Acceptance: stage is about 40% wide with a 3.5 to 4 rem gap at 1024 and 1440 px.

### P2: Harmony across pages

- **P2-1. One type scale on all pages.** Replace per-page heading sizes with the tokens above. Acceptance: h1 values match the target row for every page and width.
- **P2-2. One surface pattern. [approval]** Retire Warm Ivory on the Product page in favor of white and `#f4f6f9`. Acceptance: Home, Product, and About use the same three surfaces.
- **P2-3. Mobile length. [complete]** Remove duplicated chapter visuals and trim empty space. Acceptance: homepage at most about 6,500 px tall at 375 px. Verified at 6,324 px with four story images reused between desktop and mobile layouts.
- **P2-4. Section padding scale. [complete]** Apply one scale on all pages. Verified at 40 / 56 / 72 / 96 px at 375 / 768 / 1024 / 1440 px on Home, Product, and About.

### P3: Polish

- **P3-1. [complete]** Confirm that `prefers-reduced-motion: reduce` also covers the stage crossfade and progress marker. Verified that the crossfade transition is disabled and the progress marker stays discrete while scrolling.
- **P3-2. [not applicable]** If a white wordmark variant is supplied, use it in the navy footer in place of the circular badge. No white wordmark variant is currently supplied; retain the existing footer treatment until one is available.
- **P3-3. [complete]** Replace the remaining non-real photography on the About page with real company photos when available. The current About story uses the existing real farm photo, so no replacement asset was needed.

### P2/P3 verification notes

- At 375 / 768 / 1024 / 1440 px, homepage heights were 6,324 / 7,316 / 6,522 / 6,682 px. Product heights were 4,130 / 3,055 / 2,797 / 2,853 px; About heights were 3,559 / 3,241 / 2,825 / 3,074 px. No horizontal overflow or broken in-page anchors were detected.
- The shared section spacing measured 40 / 56 / 72 / 96 px at those widths on all three public pages. At mobile widths the homepage disclosures are collapsed, each with a 44 px summary target.
- Rationale: disclosures keep secondary operating details available without lengthening the initial mobile scan; moving the same image nodes avoids duplicate media and preserves chapter order. The spacing scale keeps sections legible while reducing mobile whitespace.
- The static preview does not run the backend API. Verified that the homepage now shows sales-contact fallbacks for prices and stock when `/api/settings` is unavailable; live API values still require a backend-connected check.

## Validation

For UI changes, inspect the affected HTML, CSS, JavaScript, and routes before editing. Use UI/UX Pro Max for targeted design guidance and Antislop as a quality filter while implementing.

Verify the relevant pages at 375, 768, 1024, and 1440 px. Check:

- no horizontal overflow, clipped copy, or obscured content
- keyboard navigation, visible focus, accessible names, and touch target size
- current links, routes, tabs, forms, API fallbacks, and encoded WhatsApp messages
- loading, success, empty, and error states where applicable
- contrast and `prefers-reduced-motion: reduce`
- relevant project checks (`npm run check:content` and the smoke test) and browser console output
- the Measured Baseline table, re-measured with the real web font loaded

Do not claim Lighthouse, Core Web Vitals, or production database behavior was verified unless those checks were run directly.
