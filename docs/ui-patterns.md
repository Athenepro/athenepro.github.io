# UI Patterns

Read when designing, implementing or reviewing UI and UX in AthenePro.
These are the project's durable UI conventions; the workflow lives in the
`design-ui-ux` skill and design intent comes from `how-design`.

## Authority and sources

| Concern                                              | Authoritative source                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| UI/UX delivery procedure                             | [design-ui-ux skill](../.agents/skills/design-ui-ux/SKILL.md)         |
| Design intent, hierarchy, states and review severity | [how-design skill](../.agents/skills/how-design/SKILL.md)             |
| Implemented tokens, components and runtime behavior  | Mantine and the project theme in `styles/theme.ts`                    |
| Visual style direction, presets and profile values   | [Design style profiles](design-style.md) / `styles/style-profiles.ts` |
| Contrast overrides and global CSS                    | `styles/brand.css` and `app/globals.css`                              |
| Shell and navigation                                 | `features/dashboard/components/dashboard-shell.tsx`                   |
| Shared state components                              | `components/shared/`                                                  |
| App providers and notifications root                 | `providers/app-providers.tsx`                                         |
| Copy and localization                                | `lib/i18n/locales/{en,es}/common.json`                                |
| Hard UI constraints                                  | [design-system rule](../.agents/rules/design-system.md)               |

Use [Norian](norian-design.md) and imported CSS Modules. The theme owns component contracts.

## Layout and responsiveness

### Spacing contract

Use these CSS pixel baselines at default zoom in proposals and products. Scale
with the root font. Apply page gutters once to the content column inside the
shell. A centered max-width can supply the gutter. Measure text against the
visible surface, including its borders, after wrapping and in both directions.

| Boundary                         | Token                      | Minimum | Preferred |
| -------------------------------- | -------------------------- | ------- | --------- |
| Page below 48em                  | --space-page               | 16      | 20–24     |
| Page from 48em                   | --space-page               | 24      | 32        |
| Page from 62em                   | --space-page               | 32      | 48–64     |
| Card or surfaced form, all sides | --space-card, --space-form | 16      | 20–24     |
| Text button, inline              | --space-button             | 12      | 16–20     |
| Alert, all sides                 | --space-alert              | 12      | 16        |
| Interactive row, inline          | --space-row                | 12      | 16        |
| Between independent sections     | --space-section            | 24      | 32–48     |

Keep smaller gaps within a group. Preserve the touch target independently.
Full-bleed media and rules can touch the boundary. Flush editorial links or
lists may align to a padded parent while transparent and unboxed. If hover,
selection, error or focus paints a surface, retain the inset in every state
to prevent a layout shift. An external focus ring alone needs clearance from
clipping, not extra internal padding. Record the alignment reason and evidence
for exceptions. Never exempt a whole subtree or remove feedback to pass.

Run `npm run ui:audit` on entry screens. The report flags measured gaps
below the minimum (0.5px rounding tolerance) for review. Gaps below half the
minimum block the audit. Inspect the reported side in the stated interaction.
Automatic detection covers page text and common painted controls and panels.
Use `data-spacing="card"`, `form`, `button`, `alert` or `row` on custom surfaces.
Mark consecutive independent sections with `data-spacing="section"` to measure
vertical separation. No attribute is required on ordinary transparent lists.
Check icons, input text, clipping, sticky overlays and dynamic states manually.

Use space-control within controls, space-card inside panels and space-group between related groups. Use the spacing scale for precise internal alignment. Use logical properties and intrinsic dimensions.

### Structural rules

Use the shell's shared `Container` and a `PageBanner` with `PageActions` where
needed. Align headings, filters, summary columns and cards to the same grid.
Below 75em the navigation moves into a drawer. Keep the content scrollable
and leave room for focus rings, long labels and the on-screen keyboard.

## Page and section patterns

- **Dashboard.** Keep the four metrics in one summary panel. Below 75em use two
  metric columns aligned with the two widget columns. Stack widgets below 48em.
  Each widget has one keyboard and pointer target. Apply hover to the whole card.
  Center the coverage ring and caption horizontally and keep 100% on one line.
  Day, assessment and onboarding filters belong inside the corresponding dialog.
- **Users and ratings.** Keep search, status and pagination close to the directory.
  Show the selected profile beside the list when space permits. On phones, open the profile in a dialog and switch views for rating history. Keep comparison labels visible when stacking results.
- **Payments.** Place filters before the totals. Keep the income trend informational.
  Category rows open matching transactions. Preserve filters when returning from history.
- **Settings.** Put the name and call to action before the logo picker in reading
  order. Place the picker on the right in two columns. Autosave choices immediately and text after a pause or on blur. Preserve failed edits for retry. Place account details between preferences and sign-out in both menus.
- **Interactive surfaces.** Reserve padding and border space before hover. Use the
  shared hover border on actionable rows and cards. Keep Mantine tab feedback and
  a visible keyboard focus indicator. Avoid nested buttons and decorative click targets.

## State and feedback recipes

Reuse the [shared components](../components/shared/) for loading, errors, dialogs
and report actions. Distinguish first use from an empty search. Keep a retry
action near failed content. Follow the [state coverage matrix](content-and-ux.md#state-coverage-matrix)
for wording.

## Forms

Use React Hook Form with Zod at the input boundary. Keep labels visible, reserve
space for errors and focus the first invalid step in a wizard. Prevent duplicate
submits. Keep drafts and confirmation targets on failure. On dismissal restore
focus to the trigger or, after deletion, a stable list or workspace control.

## Token catalog

Use [shared tokens](../styles/tokens.css) for spacing and sizing, the
[Mantine theme](../styles/theme.ts) for component defaults and
[brand overrides](../styles/brand.css) for AthenePro semantics. Keep Nord as the default in the [palette catalog](../styles/palettes.ts).
Preserve Roboto and support both color schemes for every palette. Keep component presentation in imported CSS Modules.
Use Lucide for icons and respect reduced motion.

## Approved deviations

Material deviations from these conventions must be recorded here with location,
reason and verification evidence before or with the change. There are currently
no active deviations; the providerless root fallback keeps its styles in
`app/global-error.module.css` under the normal style-module rule.

No file may opt out of `project/design-system` without updating this registry
and the design-system rule.

## Accessibility checklist

Check keyboard order, dialog focus containment and return, accessible names,
contrast and visible focus. Provide textual values for charts. Test reflow with
long names, translated actions, large amounts and browser zoom.

## Verification and evidence

Follow the [verification rules](../.agents/rules/verification.md#ui-and-ux-verification).
Check narrow phones, tablet and desktop in both languages and themes. Exercise
protected screens with an authenticated session. Record the viewport, state,
interaction and remaining gaps. Keep private client data out of shared evidence.
