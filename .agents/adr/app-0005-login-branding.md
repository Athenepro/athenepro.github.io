# ADR-APP-0005: Read-only sign-in branding

- Status: accepted
- Date: 2026-12-23
- Scope: Shared settings, first visit and Firestore access
- Authority: The user explicitly authorized public reads of the project palette, name, tagline, logo and sign-in cover. All writes require authentication.
- Supersedes: [ADR-APP-0004](app-0004-shared-settings.md)
- Superseded by: none

## Decision

Keep project branding and dashboard reminder periods in Firestore. A signed-out
visitor can get four specific branding documents. Collection listing, other
settings and all writes require authentication. Nord remains the fallback.
Language and light or dark mode stay local.

## Context

Showing only cached branding before authentication caused new devices to see
a different sign-in page. Returning visitors could also retain outdated colors
until their next successful sign-in.

## Rationale

Individual document listeners let open login pages receive changes from the same
source as authenticated modules. They avoid replicating uploaded images into
another document and allow the rest of the collection to remain private.

## Consequences

- Only store content suitable for public display in the four documents.
- Test direct reads, missing documents, denied listing and denied guest writes.
- A cached choice must never overwrite a saved project setting during startup.

## Revisit When

Login assets require private distribution or separate workspaces use different
branding.
