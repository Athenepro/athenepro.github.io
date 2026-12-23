# Writing for AthenePro

## Actors and jobs

Staff sign in to manage clients, record assessments and reconcile payments.
Use **Usuarios** for client profiles and **cuenta de acceso** for a staff login.
A client's email is contact information. Changing it leaves sign-in unchanged.

## Flows

| Screen        | What the person needs to know                                                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign in       | Enter a staff email and password. Explain that remembering the session keeps it on this device.                                                                 |
| Panel         | Cards summarize active clients. Open a card once, then search or filter inside its dialog. Explain the date range behind each count.                            |
| Usuarios      | Search by name, email or phone. Make the difference between marking a client inactive and deleting their profile explicit.                                      |
| Valoraciones  | Select a client first. Show which measurements are missing. For two assessments, label the baseline and follow-up and keep those labels when the order changes. |
| Pagos         | Confirm receipt before recording a payment. Deleting the record leaves the bank transfer unchanged. Show the currency and filter scope in reports.              |
| Configuración | Changes save automatically. Identity and cover are shared. Reminders apply per account. Language and appearance apply per device.                               |

## State coverage matrix

| State              | Response                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| Loading            | Name the task for assistive technology. Wait for the query before showing zero totals.                    |
| First use          | Explain what belongs here and offer the first available action.                                           |
| No matches         | Keep the search visible and offer to clear filters.                                                       |
| Partial assessment | Distinguish missing data from a measured zero. An FMS score of zero means pain.                           |
| Invalid input      | Identify the field and the correction. Preserve the rest of the draft.                                    |
| Failed request     | Keep the target and entered values available for retry. Avoid exposing credentials or raw service errors. |
| Success            | Confirm the completed action briefly and return focus to a useful control.                                |

## Content style

Write Spanish first and maintain the English equivalent in the same change.
Use sentence case, familiar verbs and localized dates, amounts and plural forms.
Allow long names, translations and amounts to wrap without losing their meaning.

### Message patterns

- Use specific actions such as “Registrar pago” and “Eliminar perfil”.
- Name the affected record and consequence before a destructive action.
- Keep field errors beside the field. Use a toast for a short outcome and a
  persistent message for anything the person must resolve.
- Describe **Avisos** as reminders visible in **Panel**. Avoid promising delivery
  to a device or email address.

## Accessibility content rules

Give icon buttons an action name and dialogs a meaningful title. Announce status
changes once. Pair color and arrows with text, especially for pain, overdue
payments and comparison results. Follow the [UI patterns](ui-patterns.md) for
focus, spacing and responsive behavior.
