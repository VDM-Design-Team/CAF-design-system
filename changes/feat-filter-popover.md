---
bump: minor
---
### Filter popover (December 2026)

New component from the new CAF design:

- **FilterPopover**: a FilterChip that opens a single choice, as the Payment method and Currency filters above Costs do. Pick a radio, then Apply sets the filter (`onValueChange`) and closes the panel. Clear empties the choice until Apply. Escape or a click outside keeps the filter as it was. The chip's × clears the filter at once. The panel is a non-modal dialog named "<label> filter", and opening it moves focus to the checked radio.

The design's 280px panel is 256px and its 16px radios are CAF's 20px Radio, on GDL's scales. Its radius 12, 12px padding and 36px rows are kept.
