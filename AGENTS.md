# Agent Instructions for Arkarsa Nusantara Group

## Purpose

These instructions apply to every agent working on this repository, including UI, frontend,
backend, testing, documentation, and code review tasks.

## Required Design and Quality Tools

### 1. UI/UX Pro Max

UI/UX Pro Max is the primary design intelligence for interface work.

Before changing UI or visual behavior:

1. Read the existing HTML, CSS, JavaScript, and relevant routes.
2. For a new page or system-wide direction, use the UI/UX Pro Max design-system workflow.
3. Use targeted domain searches for specific concerns such as accessibility, responsive
   layout, typography, touch targets, animation, or performance.
4. Follow verified recommendations for typography, colors, spacing, components, interaction,
   responsive behavior, and accessibility.
5. Do not copy an example visual without adapting it to Arkarsa's brand and existing architecture.

### 2. Antislop

Antislop is the secondary quality-control layer for every UI change.

Before and after implementation:

1. Challenge generic AI layouts, repetitive cards, template section rhythm, and weak hierarchy.
2. Preserve a clear focal point, intentional whitespace, varied but consistent composition,
   and one specific identity motif.
3. Do not add features, statistics, testimonials, illustrations, or claims without a real source.
4. Keep copy specific to the egg distribution B2B business.
5. Run the Antislop Delivery Gate before completion.

The project direction takes precedence over taste suggestions. Avoid em dash characters in
UI and agent-written copy. Preserve the Royal B2B palette and existing Arkarsa assets unless
the user explicitly authorizes a change.

### 3. Graphify

Graphify is the code-context and repository-intelligence tool. Use it to reduce discovery time,
not to replace direct inspection.

For a multi-file or dependency-sensitive task:

1. Run Graphify rank or search first to identify relevant files and symbols.
2. Use Graphify query, node, impact, or trace when a relationship is unclear.
3. Inspect the actual source with repository tools before editing.
4. Verify Graphify findings against the current checkout.
5. Do not rely on Graphify output as proof when the repository index is stale or empty.

Graphify may assist code navigation and architecture understanding. It must not approve,
edit, test, or replace direct validation.

## Conflict Resolution

When recommendations conflict, apply this order:

1. Explicit project requirements and user instructions.
2. Existing architecture, routes, API hooks, asset paths, and database behavior.
3. UI/UX Pro Max design recommendations.
4. Antislop critique and quality improvements.
5. Usability, accessibility, consistency, performance, and maintainability.

Do not silently resolve a conflict. Explain a meaningful tradeoff and follow the highest-priority
requirement in this list.

## Brand and Architecture Constraints

Preserve:

- The existing HTML routes and navigation.
- Existing IDs, classes, JavaScript selectors, and `/api/settings` integration.
- Existing local asset paths, especially files under `frontend/Artifacts/`.
- The Deep Navy, Yolk Amber, and Warm Off-White brand palette.
- Real warehouse, product, and editorial photography.
- Indonesian B2B copywriting and the corporate name **Arkarsa Nusantara Group**.

Do not introduce:

- SaaS dashboard mockups or IoT sensor graphics for a physical egg-distribution business.
- Generic startup gradients, neon accents, cartoons, or 3D illustrations.
- Fictional testimonials, statistics, customer names, or operational claims.
- Navbar links to destinations that do not exist.
- Placeholder controls that appear functional but do not perform an action.

## Implementation Workflow

1. Inspect the existing code and identify all affected files before editing.
2. Use Graphify for repository context when available.
3. Read the project direction and existing UI patterns.
4. Use UI/UX Pro Max for a coherent design direction.
5. Make the smallest complete change that preserves existing behavior.
6. Update directly related styles, scripts, content schema, fallback copy, and admin behavior.
7. Do not rewrite working components without a concrete problem or measurable benefit.
8. Do not add dependencies unless they are justified by the implementation.
9. Keep loading, empty, error, success, keyboard, and reduced-motion states functional.

## Validation

Every UI task must verify:

- Desktop and mobile layouts at 375, 768, 1024, and 1440 px.
- No horizontal overflow or clipped text.
- Touch targets are at least 44 px.
- Visible focus states and keyboard operation.
- Existing links, tabs, dialogs, menu controls, forms, and API fallbacks.
- Contrast for text and interactive states.
- `prefers-reduced-motion: reduce`.
- Existing API selectors and WhatsApp URL encoding.
- Build and relevant project checks.

Use project-specific commands where available. Report limitations explicitly:

- Lighthouse and Core Web Vitals are not measured unless real data or a run is available.
- API and database behavior are not considered verified unless the backend and database were
  exercised directly.

## Final Delivery

Before delivering a UI change, report:

1. Files changed and behavior preserved.
2. The UI/UX Pro Max guidance used.
3. The Graphify findings used, or state that Graphify was unavailable or not indexed.
4. The Antislop findings and delivery gate result.
5. Validation commands run and browser interactions tested.
6. Remaining unverified items or environmental limitations.
