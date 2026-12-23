# ADR-APP-0003: Selectable interface palettes with Nord as the default

- Status: superseded
- Date: 2026-12-23
- Scope: Application color choices, scheme compatibility and theme ownership
- Authority: The user requested a Personalization tab with thirteen named choices, Nord as the default, swatches and an interface preview.
- Supersedes: [ADR-APP-0001](app-0001-nord-central-theme.md)
- Superseded by: [ADR-APP-0004](app-0004-shared-settings.md)

## Decision

Keep Nord as the initial and fallback palette. Map alternative palettes onto
the same Mantine roles for the entire interface, including overlays. Preserve
the independent light and dark setting.

## Context

The original decision coupled the visual identity to a single palette. Staff
now need a way to compare alternatives while recognizing the same controls,
data and feedback. The app already treats personal display choices separately
from project branding.

## Rationale

Reusing the existing preference store and provider preserves the storage
namespace and makes a selection immediately visible. A sample dashboard lets
staff compare filled surfaces, charts and states without relying on real records.

## Consequences

- Device preferences retain a palette name. Missing or unsupported names fall back to Nord.
- Palettes adapt the named colors for contrast in both schemes. Keep status meanings stable.
- Continue using Mantine tokens, scoped CSS and local assets without a separate theme runtime.

## Revisit When

Staff need synchronized preferences across devices or the project requires
a shared palette for all accounts.
