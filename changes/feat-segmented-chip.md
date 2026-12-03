---
bump: minor
---
### Segmented control, chips and filter chips (December 2026)

New components from the new CAF design:

- **SegmentedControl** and **SegmentedControlItem**: toggle buttons on a pill track that set one value (All / Recurring / Single above Costs, All / CSV / ZIP on Exports). It looks like Tabs but is a group of pressed buttons, not a tab list: use Tabs when each choice shows its own panel.
- **Chip** and **ChipGroup**: pill buttons that filter a list by one choice, as Partners' payment methods. Pressed chips are filled with `neutral.inverted`; hover turns the border brand.
- **FilterChip**: one filter above a list. With no `value` it is the dashed "add filter" pill; with one it shows "Payment method: SEPA" in the brand tint with a clear (×) button that calls `onClear`.

The design's 34px segments and chips are 32px, its 14px × is 16px and its 13px labels are 14px (Label/sm-semibold), on GDL's scales.
