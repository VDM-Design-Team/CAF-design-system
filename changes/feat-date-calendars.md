---
bump: major
---
### Date input and calendars in the new design (December 2026)

The date components follow the new CAF design.

- **DateInput** is now a button that shows the calendar icon and the date written out ("Nov 23, 2026"), or "Select date" while there is none. It opens the Calendar, which has Today and Clear in a footer, and Clear shows only on optional fields. The new `min` and `max` props (`yyyy-mm-dd`) make days outside them unavailable, and the new `hint` prop shows a line in the footer ("Can't be in the future"). It is a `<button role="combobox">`, and its accessible name is the label followed by the date.
- **Calendar**:
  - 304 wide, radius 16 and padding 12.
  - 40 × 36 days with tabular figures and the brand tint on hover.
  - Today is semibold with a `stroke.brand.medium` ring.
  - The selected day is semibold.
  - 32 × 32 chevron buttons for paging.
  - New `min`, `max` and `footer` props.
- **RangeCalendar** shows one month instead of two, beside a presets column (Today, Yesterday, Last 7 days, Last 30 days, This month, Last month). The range is written out underneath ("Nov 17 – 23, 2026"). The days between the ends use the brand tint, and the ends join it. New props: `presets`, `min` and `max`. New exports: `RANGE_PRESETS` and `rangeText`. FilterDateRange gets all of this.
- **DatePickerDay** is 40 × 36 with radius 8. It gains `rangeStart`, `rangeEnd` and `unavailable`. The Today + Selected mark is gone: a selected day shows no Today ring.

Migration:

- **DateInput and DateField**:
  - The date can no longer be typed or pasted.
  - Remove `onInvalidChange`. DateField no longer shows "Enter a date as yyyy-mm-dd.".
  - The ref is now an `HTMLButtonElement`, so change `useRef<HTMLInputElement>` to `useRef<HTMLButtonElement>`.
  - The default placeholder is "Select date". Pass `placeholder` to keep another.
  - In tests, find the field with `getByRole('combobox', { name: /^Starts At/ })`, because its name now ends with the date. Read the shown date with `toHaveTextContent('Nov 1, 2026')` instead of `toHaveValue`.
- **RangeCalendar**: `month` and `onMonthChange` now refer to the one visible month.
