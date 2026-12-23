# ADR-APP-0004: Shared project settings

- Status: superseded
- Date: 2026-12-23
- Scope: Project customization and dashboard reminders
- Authority: The user requested that changes made in Settings apply to all accounts and load from the database on startup.
- Supersedes: [ADR-APP-0003](app-0003-color-palettes.md)
- Superseded by: [ADR-APP-0005](app-0005-login-branding.md)

## Decision

Firestore owns the palette, identity, logo, artwork and reminder periods.
Authenticated sessions observe changes while open. Preserve the thirteen
palette options, Nord fallback and independent light and dark modes.

## Context

A staff member could previously select a palette on one browser without
changing the experience on other devices. Different reminder periods could
also produce inconsistent dashboard counts for the same client records.

## Rationale

Shared settings keep the project consistent across devices. Existing device
preferences and staff-specific periods can disagree. Using defaults until
someone explicitly saves a shared value avoids silently assigning authority
to whichever device happens to connect first.

## Consequences

- Keep the language and light or dark mode controls local to the device.
- Preserve the authenticated Firestore boundary. Before sign-in, show cached
  branding or bundled defaults. Never publish a cached choice during startup.
- A fresh session must receive the shared settings even if local storage fails.

## Revisit When

The product requires a public branded sign-in screen on first visit or
separate workspaces with independent settings.
