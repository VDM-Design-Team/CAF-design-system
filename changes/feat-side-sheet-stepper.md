---
bump: minor
---

### SideSheet: a header that steps through a list

For the Cost detail drawer in the new CAF design:

- **SideSheet** has two new props. `status` puts a StatusPill beside the title. `stepper` adds "1 of 8" with Previous and Next buttons before Close. With either one the title is small and muted, because the record's own name heads the content.
- On the first and last record the arrow looks disabled but keeps the keyboard focus. Stepping scrolls the content back to the top, and screen readers hear the new title and status.
- **IconButton** supports `aria-disabled`: it looks disabled and ignores clicks, but keeps the focus.

Existing side sheets and icon buttons look the same.
