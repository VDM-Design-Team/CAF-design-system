import * as React from 'react';
import { cn } from '../../lib/cn';
import { CalendarMonth, calendarFooter, calendarSurface, useCalendarGrid } from './CalendarMonth';
import { addMonths, compareDays, sameDay, startOfDay, startOfMonth } from './dates';

/**
 * Calendar — one month for picking a single date, restyled to the new CAF
 * design (Dec 2026). Weeks start on Monday. It's the panel only: DateInput
 * puts it in a Popover under its field, with a hint and Today in the footer.
 *
 * - The panel → `surface.elevated`, 1px inside `stroke.subtle`, radius 16,
 *   Elevation 3, padding 12: 304 wide.
 * - The month → `month` / `defaultMonth` (default: the selected date's
 *   month, else today's). ‹ and › page it and call `onMonthChange` with its
 *   1st. It always shows six weeks.
 * - The days → the chosen `value` is Selected, `today` is Today, the
 *   neighbouring months' days are Outside Month, and days before `min` or
 *   after `max` are Unavailable (they can't be chosen: "can't be in the
 *   future" is `max={today}`).
 * - `footer` → shown under the days, past a line (DateInput's hint and
 *   Today).
 *
 * Choosing a day (click, Enter or Space) calls `onChange` with that day at
 * local midnight. `value` controls the selection; without it the calendar
 * keeps its own, starting at `defaultValue`.
 *
 * Keyboard: the days are one tab stop (the selected day, else today, else
 * the 1st). ← → ↑ ↓ move by day and week, Home / End to the week's Monday /
 * Sunday, Page Up / Page Down by month (Shift: by year). The view follows
 * the focus into another month. Unavailable days can be reached, and say
 * they are unavailable, but not chosen.
 *
 * Where code departs from Figma, the reason is in docs/figma-sync.md
 * ("Calendar").
 */
export interface CalendarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** The selected date (controlled). `null` for none. */
  value?: Date | null;
  /** The selected date to start with, when `value` isn't set. */
  defaultValue?: Date | null;
  /** Called with the day the user chose, at local midnight. */
  onChange?: (date: Date) => void;
  /** The visible month (controlled): any day in it. */
  month?: Date;
  /** The month to show first, when `month` isn't set. */
  defaultMonth?: Date;
  /** Called with the 1st of the month the calendar pages to. */
  onMonthChange?: (month: Date) => void;
  /** The day drawn as Today. Default: the real today; stories pin it. */
  today?: Date;
  /** The earliest day that can be chosen. */
  min?: Date | null;
  /** The latest day that can be chosen (`today` for "can't be in the future"). */
  max?: Date | null;
  /** Shown under the days, past a line. */
  footer?: React.ReactNode;
}

/** True when `day` is before `min` or after `max`. */
export const outOfRange = (day: Date, min?: Date | null, max?: Date | null) =>
  (min != null && compareDays(day, min) < 0) || (max != null && compareDays(day, max) > 0);

export const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(function Calendar(
  {
    value: valueProp,
    defaultValue = null,
    onChange,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    today: todayProp,
    min,
    max,
    footer,
    className,
    ...props
  },
  ref,
) {
  const today = startOfDay(todayProp ?? new Date());

  const [ownValue, setOwnValue] = React.useState(defaultValue);
  const value = valueProp !== undefined ? valueProp : ownValue;

  const [ownMonth, setOwnMonth] = React.useState(() => startOfMonth(defaultMonth ?? value ?? today));
  const month = startOfMonth(monthProp ?? ownMonth);
  const setMonth = (next: Date) => {
    if (monthProp === undefined) setOwnMonth(next);
    onMonthChange?.(next);
  };

  const grid = useCalendarGrid({ months: [month], setFirstMonth: setMonth, preferred: [value, today] });

  const pick = (day: Date) => {
    if (valueProp === undefined) setOwnValue(day);
    onChange?.(day);
  };

  return (
    <div ref={ref} role="group" className={cn(calendarSurface, 'w-fit', className)} {...props}>
      <CalendarMonth
        month={month}
        today={today}
        grid={grid}
        dayState={(day) => ({ selected: sameDay(day, value), unavailable: outOfRange(day, min, max) })}
        onPick={pick}
        onPrevious={() => setMonth(addMonths(month, -1))}
        onNext={() => setMonth(addMonths(month, 1))}
      />
      {footer && <div className={calendarFooter}>{footer}</div>}
    </div>
  );
});
Calendar.displayName = 'Calendar';
