---
bump: minor
---
### Table headers, the expand button and Page Header from the new CAF design (December 2026)

**TableHeaderCell**: the labels are 12px bold capitals in `text.subtle`
(were 14px regular in `text.secondary`); a sorted column's label is
`text.primary`. A sortable label is a small button that takes a grey tint
on hover, and the sort arrows are 16px (were 20). In a TableHeaderRow the
header is 44px high. New: `nextSort(sort)`, the next sort when a header is
clicked: ascending, then descending, then back to the table's own order.

**Sorting** in the Costs and Recurring costs tables follows that cycle: a
third click on the sorted column goes back to the original order
(`nextCostSort` and `nextRecurringSort` return `null` for it).

**TableExpandButton** is a 32px ghost button (was a 28px grey square) with a
chevron that turns to point down when the row opens (was a caret that
flipped). It takes the brand tint on hover.

**PageHeader**: the actions sit level with the bottom of the title block (by
the subtitle), 8px apart (were 12); the subtitle is in `text.subtle`.

These look different, in Light and Dark: every table header (Costs,
Recurring costs, Drafts, Contacts, Cost centers, Users, Exports, Audit
logs, Announcements), the Costs rows' expand button, and every page's
header.
