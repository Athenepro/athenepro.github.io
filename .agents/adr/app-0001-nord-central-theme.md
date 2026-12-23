# ADR-APP-0001: Nord as the central theme

- Status: superseded
- Date: 2026-12-02
- Scope: Theme direction, color tokens, light/dark surfaces and semantic states
- Authority: The user explicitly chose Nord as the central theme, asked to preserve its colors while refining component form, and requested this decision be recorded.
- Supersedes: none
- Superseded by: [ADR-APP-0003](app-0003-color-palettes.md)

## Decision

Adopt [Nord](https://www.nordtheme.com/) as the project's central theme for both
light and dark color schemes. Implement it through Mantine tokens: keep the
official base palette in `styles/nord.ts`, expose scheme-aware primary, neutral
and state scales in `styles/theme.ts`, and map semantic overrides such as dimmed,
error and success in `app/globals.css`.

Components must consume those tokens. Do not add ad-hoc palettes, parallel token
systems or another design-system runtime.

## Context

The application already uses Mantine, Lucide, Motion and i18next. The user chose
Nord as the visual direction and asked that its colors remain unchanged while
layout, typography and control form were refined against the local `how-design`
skill. The project is a static export used by web and Tauri, so theme decisions
must not depend on a backend or external design service.

## Rationale

Nord provides a coherent arctic palette with defined roles for dark surfaces,
light surfaces, primary accents, neutral text and semantic states. Mantine can
express those values through its color tuples and CSS variables without adding a
dependency. Centralizing the palette prevents one-off colors and keeps light and
dark behavior consistent.

## Consequences

- New UI colors must come from the Nord tokens and be checked in both schemes.
- The 16 official Nord colors are extended into Mantine's 10-shade scales; those
  extensions are project adaptations, not new official Nord colors.
- Theme changes require browser verification of light, dark, responsive and
  interaction states; there is no automated visual-conformance check.
- External design-system packages and MCPs remain out of scope.

## Revisit When

Brand requirements, accessibility evidence or a new product direction requires a
different palette, or Mantine's token model changes enough that the Nord mapping
can no longer be expressed cleanly.
