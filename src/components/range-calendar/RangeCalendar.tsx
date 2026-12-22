import * as React from 'react';
import { cn } from '../../lib/cn';
import { outOfRange } from '../calendar/Calendar';
import { CalendarMonth, calendarFooter, calendarFooterButton, calendarSurface, useCalendarGrid } from '../calendar/CalendarMonth';
import {
  addDays,
  addMonths,
  compareDays,
  endOfMonth,
  MONTHS,
  sameDay,
  startOfDay,
  startOfMonth,
} from '../calendar/dates';

/**
 * RangeCalendar — picks a period (the Period and Created filters), restyled
 * to the new CAF design (Dec 2026): a presets column, one month, and the
 * range written out underneath. Weeks start on Monday. It's the panel only:
 * FilterDateRange puts it in a Popover.
 *
 * - The panel → the Calendar's surface (`surface.elevated`, 1px inside
 *   `stroke.subtle`, radius 16, Elevation 3, padding 12).
 * - Presets → a column of buttons left of the month, 12px from it past a
 *   1px stroke.subtle line: Today, Yesterday, Last 7 days, Last 30 days,
 *   This month, Last month (`presets`; `presets={[]}` hides the column).
 *   Each is 32 high (the design's 34 snaps), Label/sm-semibold in
 *   text.primary (13 snaps to 14), with the brand tint on hover. The one
 *   matching the range is pressed (`aria-pressed`): the brand tint and its
 *   label colour (action.secondary.content.selected). Pressing one sets the
 *   range at once and shows its month.
 * - The month → `month` (default: the range start's month, else today's).
 *   ‹ and › page it and call `onMonthChange` with its 1st.
 * - The days → the range's ends are Selected, the days between are In
 *   Range (the brand tint, joined to the ends), `today` is Today, the
 *   neighbouring months' days are Outside Month, days before `min` or after
 *   `max` are Unavailable.
 * - The footer → the range written out ("Nov 1 – 30, 2026"), "Pick the last
 *   day" while half picked, or "No dates picked". It is a polite live
 *   region. With `onClear`, a Clear button sits at its end.
 * - Below 640px (`sm`) the presets wrap in rows above the month, over the
 *   line: 304 wide, so it fits a 320px phone.
 *
 * Picking takes two days: the first is the start (shown Selected on its
 * own), the second the end. They can come in either order; `onChange` gets
 * `{ start, end }` with start on or before end, at local midnight. Escape
 * drops a half-picked range. `value` controls the range; without it the
 * calendar keeps its own, starting at `defaultValue`.
 *
 * Keyboard: the presets are buttons in the tab order; the days are one tab
 * stop. ← → ↑ ↓, Home / End and Page Up / Page Down (Shift: by year) move
 * the focus; the view pages when it leaves the month.
 *
 * Where code departs from Figma, the reason is in docs/figma-sync.md
 * ("RangeCalendar").
 */
export interface DateRange {
  /** The first day, on or before `end`. */
  start: Date;
  /** The last day. The same as `start` for a one-day range. */
  end: Date;
}

export interface RangeCalendarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** The selected range (controlled). `null` for none. */
  value?: DateRange | null;
  /** The range to start with, when `value` isn't set. */
  defaultValue?: DateRange | null;
  /** Called once both ends are picked, with start on or before end. */
  onChange?: (range: DateRange) => void;
  /** Shows Clear in the footer. Called when it is pressed: the range, half-picked or not, is gone. */
  onClear?: () => void;
  /**
   * The Calendar's surface: fill, stroke, radius, elevation, padding. Default
   * true. Turn it off inside a panel that has its own, as FilterDatePopover does.
   */
  surface?: boolean;
  /** The visible month (controlled): any day in it. */
  month?: Date;
  /** The month to show first, when `month` isn't set. */
  defaultMonth?: Date;
  /** Called with the 1st of the month when the view pages. */
  onMonthChange?: (month: Date) => void;
  /** The day drawn as Today, and the one the presets count from. Default: the real today; stories pin it. */
  today?: Date;
  /** The earliest day that can be picked. */
  min?: Date | null;
  /** The latest day that can be picked. */
  max?: Date | null;
  /** The presets column. Default: Today, Yesterday, Last 7 days, Last 30 days, This month, Last month. `[]` hides it. */
  presets?: ReadonlyArray<RangePreset>;
}

export interface RangePreset {
  label: string;
  /** The range, counted from `today`. */
  range: (today: Date) => DateRange;
}

/** The design's presets. "This month" runs from the 1st to today. */
export const RANGE_PRESETS: ReadonlyArray<RangePreset> = [
  { label: 'Today', range: (t) => ({ start: t, end: t }) },
  { label: 'Yesterday', range: (t) => ({ start: addDays(t, -1), end: addDays(t, -1) }) },
  { label: 'Last 7 days', range: (t) => ({ start: addDays(t, -6), end: t }) },
  { label: 'Last 30 days', range: (t) => ({ start: addDays(t, -29), end: t }) },
  { label: 'This month', range: (t) => ({ start: startOfMonth(t), end: t }) },
  {
    label: 'Last month',
    range: (t) => ({ start: startOfMonth(addMonths(t, -1)), end: endOfMonth(addMonths(t, -1)) }),
  },
];

const sameRange = (a: DateRange | null | undefined, b: DateRange) =>
  Boolean(a && sameDay(a.start, b.start) && sameDay(a.end, b.end));

/** "Nov 1 – 30, 2026", "Oct 28 – Nov 3, 2026", "Dec 28, 2025 – Jan 3, 2026", "Nov 1, 2026". */
export function rangeText({ start, end }: DateRange) {
  const m = (d: Date) => MONTHS[d.getMonth()].slice(0, 3);
  if (sameDay(start, end)) return `${m(end)} ${end.getDate()}, ${end.getFullYear()}`;
  if (start.getFullYear() !== end.getFullYear())
    return `${m(start)} ${start.getDate()}, ${start.getFullYear()} – ${m(end)} ${end.getDate()}, ${end.getFullYear()}`;
  const to = start.getMonth() === end.getMonth() ? `${end.getDate()}` : `${m(end)} ${end.getDate()}`;
  return `${m(start)} ${start.getDate()} – ${to}, ${end.getFullYear()}`;
}

const presetButton = [
  'flex h-8 w-full max-sm:w-auto cursor-pointer items-center rounded-8 px-3 text-left text-label-sm-semibold text-text-primary transition-colors',
  'hover:bg-action-secondary-surface-hover',
  'aria-pressed:bg-action-secondary-surface-selected aria-pressed:text-action-secondary-content-selected',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
];

export const RangeCalendar = React.forwardRef<HTMLDivElement, RangeCalendarProps>(function RangeCalendar(
  {
    value: valueProp,
    defaultValue = null,
    onChange,
    onClear,
    surface = true,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    today: todayProp,
    min,
    max,
    presets = RANGE_PRESETS,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const today = startOfDay(todayProp ?? new Date());

  const [ownValue, setOwnValue] = React.useState(defaultValue);
  const value = valueProp !== undefined ? valueProp : ownValue;
  /* The first day of a range being picked, until the second. */
  const [anchor, setAnchor] = React.useState<Date | null>(null);

  const [ownMonth, setOwnMonth] = React.useState(() => startOfMonth(defaultMonth ?? value?.start ?? today));
  const month = startOfMonth(monthProp ?? ownMonth);
  const setMonth = (next: Date) => {
    if (monthProp === undefined) setOwnMonth(next);
    onMonthChange?.(next);
  };

  const grid = useCalendarGrid({
    months: [month],
    setFirstMonth: setMonth,
    preferred: [anchor, value?.start, value?.end, today],
  });

  /* What's drawn: the anchor alone while picking, else the range. */
  const shown = anchor ? { start: anchor, end: anchor } : value;
  const dayState = (day: Date) => {
    const unavailable = outOfRange(day, min, max);
    if (!shown) return { unavailable };
    const oneDay = sameDay(shown.start, shown.end);
    return {
      unavailable,
      selected: sameDay(day, shown.start) || sameDay(day, shown.end),
      inRange: compareDays(day, shown.start) > 0 && compareDays(day, shown.end) < 0,
      rangeStart: !oneDay && sameDay(day, shown.start),
      rangeEnd: !oneDay && sameDay(day, shown.end),
    };
  };

  const commit = (range: DateRange) => {
    setAnchor(null);
    if (valueProp === undefined) setOwnValue(range);
    onChange?.(range);
  };

  const clear = () => {
    setAnchor(null);
    if (valueProp === undefined) setOwnValue(null);
    onClear?.();
  };

  const pick = (day: Date) => {
    if (!anchor) {
      setAnchor(day);
      return;
    }
    commit(compareDays(day, anchor) < 0 ? { start: day, end: anchor } : { start: anchor, end: day });
  };

  const choosePreset = (preset: RangePreset) => {
    const range = preset.range(today);
    setMonth(startOfMonth(range.end));
    commit(range);
  };

  const summary = anchor ? 'Pick the last day' : value ? rangeText(value) : 'No dates picked';

  return (
    <div
      ref={ref}
      role="group"
      className={cn(surface && calendarSurface, 'flex w-fit gap-3 max-sm:flex-col', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key === 'Escape' && anchor) setAnchor(null);
      }}
      {...props}
    >
      {presets.length > 0 && (
        <div
          role="group"
          aria-label="Presets"
          className={cn(
            'flex w-32 shrink-0 flex-col gap-0.5 border-r border-stroke-subtle pr-3',
            /* w-0 min-w-full: the rows wrap at the month's width and never set it. */
            'max-sm:w-0 max-sm:min-w-full max-sm:flex-row max-sm:flex-wrap max-sm:border-r-0 max-sm:border-b max-sm:pr-0 max-sm:pb-3',
          )}
        >
          {presets.map((preset) => {
            const range = preset.range(today);
            const available = !outOfRange(range.start, min, max) && !outOfRange(range.end, min, max);
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={!anchor && sameRange(value, range)}
                disabled={!available}
                className={cn(presetButton, 'disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent')}
                onClick={() => choosePreset(preset)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-col">
        <CalendarMonth
          month={month}
          today={today}
          grid={grid}
          dayState={dayState}
          onPick={pick}
          onPrevious={() => setMonth(addMonths(month, -1))}
          onNext={() => setMonth(addMonths(month, 1))}
        />
        <div className={calendarFooter}>
          <span aria-live="polite" className="text-label-sm-semibold text-text-primary">
            {summary}
          </span>
          {onClear && (
            <button type="button" className={cn(calendarFooterButton)} onClick={clear}>
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
RangeCalendar.displayName = 'RangeCalendar';
