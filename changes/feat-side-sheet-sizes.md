---
bump: minor
---

### SideSheet: sizes for the new CAF design's drawers

**SideSheet** has a new `size` prop for the right drawers in the new CAF design:

- `large` (default): 672 wide, as before (Edit Recurring Cost).
- `medium`: 576 wide (Cost detail; the design draws 600).
- `small`: 448 wide (Audit log; the design draws 460).

The design's widths aren't on the scale, so each size takes the nearest narrower one. Below its width every size takes the full screen. Nothing changes for existing side sheets.
