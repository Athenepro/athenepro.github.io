# Template State

Read when releasing the template, syncing a derived project or changing template
ownership.

## Current

- AthenePro is a derived checkout. [Recorded baseline](../../.template-sync.json)
  is `v0.4.0-template`. Check group pins before planning an update.
  [Ownership](../../template-sync.json) distinguishes shared, regenerated and
  product-local paths. Keep product adaptations when merging shared guides.
- The generator and release tagging job belong to the source template.
  Native sources and build commands remain available across validation profiles.
- Skill entry points and indexes stay on disk. Detailed references are bundled
  for offline lookup with `skill:read`.
- Schema 2 supports reviewed plans, isolated candidates, structured merges,
  local overrides and rollback. Apply runs trusted release code with host access.
  Review changes to Firebase, native permissions and disabled integrations.
  Keep push delivery retired when reviewing upstream notification migrations.
- See [template updates](../../docs/template-updates.md) for planning, migration
  from older releases and rollback.

## Limits

- Conflicts need explicit review. Changes to the active branch or unrelated candidate files require replanning. Custom route registration and product-specific UI changes require review.
- Native and browser checks require host prerequisites. Signing, service migrations and deployment remain separate.
