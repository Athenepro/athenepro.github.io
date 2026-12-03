# Design System Rules

## Scope

Read before specifying, implementing or reviewing UI, UX, user-facing copy,
iconography, motion, component styling or design-system guidance.

## Rules

- Before designing, changing or reviewing any component, screen, copy, icon,
  motion or design token, load `how-design` and follow the references relevant to
  that surface. This applies to small fixes and refactors, not only new screens.
- `how-design` is the authoritative project source for design intent and review
  criteria: hierarchy, spacing logic, typography roles, color roles, depth,
  imagery, states, component recipes and audit severity.
- Mantine is the authoritative source for implemented tokens, components and
  runtime behavior. Use installed components, theme values and project CSS
  variables for spacing, color, typography, radius, elevation and breakpoints.
  Treat the example scales in `how-design` as fallbacks only when the project has
  no value for that role.
- Never add or import an external design-system package, token layer, icon set or
  runtime. Design guidance is local; do not reintroduce an external design-system
  MCP without an explicit project decision.
- All component-specific CSS lives in a sibling `NAME.styles.module.css` file
  and is consumed through CSS Modules. Do not add static inline `style` objects,
  component rules in `app/globals.css`, or a `.styles.ts` CSS-in-JS layer. Keep
  simple Mantine layout/style props and theme tokens in composition, and limit
  inline styles to runtime-derived CSS variables or deliberate pass-through on a
  generic primitive. See [ADR-0004](../adr/0004-component-style-files.md).
- Resolve conflicts in favor of project constraints, installed Mantine contracts
  and verified accessibility behavior. Document material deviations rather than
  silently mixing systems. The ownership matrix and change process live in
  [the design system contract](../skills/how-design/references/design-system-contract.md);
  do not duplicate token values in the rule or the skill.
- UI/UX specifications and reviews should apply `how-design` and record material
  design decisions or limitations. Do not claim visual correctness or
  accessibility conformance from a checklist alone.
- Transient feedback uses the single `@mantine/notifications` root and the project
  `showToast` helper. Login Firebase success and failure responses use toasts. Local
  Zod field validation and storage failures stay inline; field error helpers must
  not be repurposed for server responses. Preserve retry context when a toast reports
  a failed action.
