---
bump: minor
---
### Date input and calendars in the new design (December 2026)

The date components follow the new CAF design.

- **DateInput** (and **DateField**): the date is still typed or pasted as `yyyy-mm-dd`, or picked in the calendar.
  - The calendar icon moves to the left of the field (`calendar`, 12px in, 8px before the text), and the date has tabular figures. The × that clears an optional field moves to the right edge.
  - New `min` and `max` props (`yyyy-mm-dd`): days outside them are unavailable in the calendar, and a typed date outside them is invalid. `onInvalidChange` gets a second argument, `'format'` or `'range'`, and DateField says which dates it takes ("Enter a date on or before 2026-12-14.").
  - New `hint` prop: a line in the calendar's footer ("Can't be in the future"), beside a **Today** button that picks today (unavailable when today is outside `min` / `max`).
- **Calendar**:
  - 304 wide, radius 16 and padding 12.
  - 40 × 36 days with tabular figures and the brand tint on hover.
  - Today is semibold with a `stroke.focused` ring.
  - The selected day is semibold.
  - 32 × 32 chevron buttons for paging.
  - New `min`, `max` and `footer` props.
- **RangeCalendar** shows one month instead of two, beside a presets column (Today, Yesterday, Last 7 days, Last 30 days, This month, Last month). A pressed preset's label is `action.secondary.content.selected`. The range is written out underneath ("Nov 17 – 23, 2026"). The days between the ends use the brand tint, and the ends join it. New props: `presets`, `min` and `max`. New exports: `RANGE_PRESETS` and `rangeText`. FilterDateRange gets all of this.
- **DatePickerDay** is 40 × 36 with radius 8. It gains `rangeStart`, `rangeEnd` and `unavailable`. A selected Today keeps the Today Mark.

Note: RangeCalendar's `month` and `onMonthChange` now refer to its one visible month (it was the first of two).
