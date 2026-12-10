---
bump: minor
---
### Pagination and cards from the new CAF design (December 2026)

**Pagination** is the new design's pager. On the left it can say what's
showing: pass `total` (with `pageSize` and `noun`) for "Showing 1–10 of 124
costs", or it says "Page 2 of 13" as before. On the right, pass
`onPageSizeChange` for a "Rows per page" select (`pageSizeOptions`, default
10, 25, 50, 100). Previous and Next now carry their words. The page buttons
are 36px rounded squares (were 32), the current page is filled in the
primary colour, and the others take the brand tint on hover. When the pager
is narrow, the numbers hide and "Page 2 of 13" sits between the arrows. On a
touch screen every control is 44px. With only one page, there are no arrows.
PaginationItem has a new `nav` look for Previous and Next.

**PanelCard** has rounder corners (16px, was 12) and less padding (24px, was
32; 16px on a phone).

These look different: the pager on Costs, Cost Centers, Drafts, Contacts,
Exports, Audit Logs and Manage Currencies, and the cards around the New cost
and Bulk upload forms and on Settings.
