# ADR-APP-0002: Component CSS in scoped style files

- Status: accepted
- Date: 2026-12-02
- Scope: Component styling organization, CSS Modules, inline styles and design-system boundaries
- Authority: The user explicitly required all UI CSS to live in separate files using the `NAME.styles.FORMAT` pattern after the auth and loading style extraction, and asked for this decision to be recorded.
- Supersedes: none
- Superseded by: none

## Decision

Every component-specific style must live in a sibling `NAME.styles.module.css`
file and be consumed through CSS Modules. Components import the generated class
names and apply them with `className`; static inline `style` objects, component
rules in `app/globals.css`, and a `.styles.ts` CSS-in-JS layer are not allowed.
Deliberate pass-through on a generic primitive and runtime-derived CSS variables
are the only exceptions.

Application-wide CSS remains in `app/globals.css`. Simple Mantine layout/style
props and theme tokens remain in composition.

## Context

The auth, loading and shared components mixed static layout in inline `style`
objects with Mantine props. The user asked for a consistent, reviewable
separation and explicitly requested this record. Mantine remains the token and
component authority; the project's
[component structure](../skills/use-mantine/references/component-structure.md)
already selects CSS Modules as the owned style mechanism.

## Rationale

Separate files keep component logic readable, scope class names, support states
and media queries, and make style review independent from JSX. CSS Modules are
built into Next.js and already used by the project. A `.styles.ts` layer was
rejected because it keeps static CSS in JavaScript, lacks native selectors and
queries, and conflicts with the design-system contract.

## Consequences

- Every component with custom CSS needs a sibling `NAME.styles.module.css`;
  components without custom CSS do not get empty files.
- Tests must not rely on hashed CSS class names; use roles, accessible names or
  data attributes.
- jsdom does not apply CSS Modules, so visual values require browser
  verification.
- Mantine props and theme tokens stay in JSX; inline `style` is limited to
  runtime-derived values and deliberate pass-through on generic primitives.
- Reviews should reject static inline styles and component-specific rules in
  global CSS.

## Revisit When

The project adopts a different styling system, Mantine's styling contract
changes, or a verified need for runtime-generated component CSS makes the
separation impractical.
