---
bump: minor
---

### FilterDatePopover: the date filters in the Costs filter row

From the new CAF design (Period, Created):

- **FilterDatePopover** (new) is a FilterChip that opens a range calendar. A preset, or the second day picked, sets the filter and closes the panel; there is no Apply. Clear in the panel clears the filter at once and leaves the panel open. The chip reads "Period: Nov 9 – 16, 2026".
- It has ten presets, exported as `FILTER_DATE_PRESETS`: RangeCalendar's six, and Next month, This quarter, Last quarter and This year. "This month" is the whole month here, not the 1st to today.
- **RangeCalendar** has `onClear`, which shows a Clear button in the footer, and `surface`, to turn its own surface off inside a panel.
- **RangeCalendar** fits a phone: below 640px the presets wrap above the month (it was 444px wide at every size). FilterDateRange gets this too.
- **Popover**: a panel wider than its trigger now stays 8px inside the screen's side. On a phone it could be cut off, when it fitted at neither edge of its trigger. Everything built on Popover gets this.
- **Popover** no longer opens upwards when that would put the panel past the top of the page, where nobody can scroll to it. It stays below its trigger. Everything built on Popover gets this, except a panel with `portal`.
