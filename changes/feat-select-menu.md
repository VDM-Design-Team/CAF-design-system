---
bump: minor
---
### Select menu restyle (December 2026)

The open list of Select, SelectField, FilterSelect, Combobox and ComboboxField follows the new CAF design:

- **SelectOption**: rows are at least 40 high (were 36), radius 8 (was 6), 12px between the label and the check. Hover and the option the arrow keys are on get the brand tint (`action.secondary.surface.hover`, as on MenuItem). The selected option no longer has a grey fill: its label is semibold and its check is in the brand colour (`text.brand.medium`, the brand lavender in Dark). The check keeps its place on every row, hidden unless selected, so the list doesn't change width.
- **SelectMenu**: options touch (were 2px apart).
- **SelectTrigger**, **Combobox** and **FilterField** (so FilterSelect and FilterDateRange): the caret is `chevron-down` and turns to point up while the list or picker is open (no animation under reduced motion).

The design's 10px row sides are 12px, as on MenuItem. Type-ahead, Home / End and opening upward when there's no room below were already there.
