import * as React from 'react';
import { addDays, addMonths, endOfMonth, sameDay, startOfMonth } from '../calendar/dates';
import { FilterChip, type FilterChipProps } from '../filter-chip';
import { Popover, type PopoverAlign } from '../popover';
import { RangeCalendar, rangeText, type DateRange, type RangePreset } from '../range-calendar';

/**
 * FilterDatePopover — from the new CAF design (Dec 2026, Costs' filter row,
 * `.pop-cal`): a FilterChip that opens a range calendar (Period, Created).
 * FilterPopover's counterpart for dates. There is no Apply: a preset, or the
 * second day picked, sets the filter and closes the popover.
 *
 * - The trigger is a FilterChip: the dashed "add filter" pill with nothing
 *   applied, "Period: Nov 9 – 16, 2026" with a clear (×) button once a range
 *   is. The × clears the filter at once, without opening the popover.
 * - The panel is a non-modal `role="dialog"` named "<label> filter": `title`
 *   (default: `label`) as a 12/700 upper-case heading in text.subtle, then
 *   RangeCalendar with ten presets (FILTER_DATE_PRESETS).
 * - Clear in the calendar's footer clears the filter at once and leaves the
 *   panel open, to pick another range.
 * - Opening it moves focus to the calendar: the range's start, else today.
 *   Picking and Escape put focus back on the chip. Escape or a click outside
 *   keeps the filter as it was, and drops a half-picked range.
 *
 * `value` / `defaultValue` / `onValueChange` hold the applied range (`null`:
 * no filter), its days at local midnight. `open` / `defaultOpen` /
 * `onOpenChange` control the panel. Every other prop, and the ref, go to the
 * chip's button.
 *
 * On a phone the presets wrap above the month (RangeCalendar), and the panel
 * stays inside the screen (Popover).
 *
 * The design writes the month twice ("Nov 9 – Nov 16, 2026"); here the chip
 * and the footer use RangeCalendar's shorter `rangeText`. The heading's .04em
 * letter spacing is dropped, as in FilterPopover. For the older filter bar's
 * field with a caret, use FilterDateRange.
 */

export interface FilterDatePopoverProps extends Omit<
  FilterChipProps,
  'label' | 'value' | 'onClear' | 'defaultValue' | 'onChange'
> {
  /** The filter's name, on the chip and in the panel's name: "Period". */
  label: string;
  /** The panel's heading: "Cost period overlaps", "Submitted between". Default: `label`. */
  title?: string;
  /** The applied range (controlled), or `null` for no filter. */
  value?: DateRange | null;
  /** The applied range at first (uncontrolled). Default: none. */
  defaultValue?: DateRange | null;
  /** Called with the new range when it changes, start on or before end, or `null` when it is cleared. */
  onValueChange?: (range: DateRange | null) => void;
  /** The panel is showing (controlled). */
  open?: boolean;
  /** Start with the panel showing (uncontrolled). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The day drawn as Today, and the one the presets count from. Default: the real today; stories pin it. */
  today?: Date;
  /** The chip's edge the panel lines up with: left (default) or right. It flips at the viewport's side. */
  align?: PopoverAlign;
  /** Render the panel on `document.body`, for a filter row inside a container that clips. */
  portal?: boolean;
}

const wholeMonth = (d: Date): DateRange => ({ start: startOfMonth(d), end: endOfMonth(d) });
const wholeQuarter = (d: Date): DateRange => {
  const start = new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
  return { start, end: endOfMonth(addMonths(start, 2)) };
};

/** The design's presets for a filter. Months, quarters and the year are whole: a cost's period can end after today. */
export const FILTER_DATE_PRESETS: ReadonlyArray<RangePreset> = [
  { label: 'Today', range: (t) => ({ start: t, end: t }) },
  { label: 'Yesterday', range: (t) => ({ start: addDays(t, -1), end: addDays(t, -1) }) },
  { label: 'Last 7 days', range: (t) => ({ start: addDays(t, -6), end: t }) },
  { label: 'Last 30 days', range: (t) => ({ start: addDays(t, -29), end: t }) },
  { label: 'This month', range: (t) => wholeMonth(t) },
  { label: 'Last month', range: (t) => wholeMonth(addMonths(startOfMonth(t), -1)) },
  { label: 'Next month', range: (t) => wholeMonth(addMonths(startOfMonth(t), 1)) },
  { label: 'This quarter', range: (t) => wholeQuarter(t) },
  { label: 'Last quarter', range: (t) => wholeQuarter(addMonths(startOfMonth(t), -3)) },
  {
    label: 'This year',
    range: (t) => ({ start: new Date(t.getFullYear(), 0, 1), end: new Date(t.getFullYear(), 11, 31) }),
  },
];

export const FilterDatePopover = React.forwardRef<HTMLButtonElement, FilterDatePopoverProps>(function FilterDatePopover(
  {
    label,
    title,
    value,
    defaultValue = null,
    onValueChange,
    open,
    defaultOpen = false,
    onOpenChange,
    today,
    align,
    portal,
    className,
    ...chipProps
  },
  ref,
) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const current = value !== undefined ? value : uncontrolledValue;
  const commit = (next: DateRange | null) => {
    if (value === undefined) setUncontrolledValue(next);
    const same =
      next && current ? sameDay(next.start, current.start) && sameDay(next.end, current.end) : next === current;
    if (!same) onValueChange?.(next);
  };

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  /* When it opens (not when it mounts open, as Popover), focus the calendar's one tab stop: the range's
     start, else today. Popover's own effect runs first, as the child's. */
  const panelRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const openedBefore = React.useRef(isOpen);
  React.useEffect(() => {
    if (isOpen && !openedBefore.current) {
      const panel = panelRef.current;
      /* Focusing the day would scroll to it, past the presets on a phone. Show the panel instead, once
         Popover has placed it: all of it, or its top when it is taller than the screen. */
      panel?.querySelector<HTMLElement>('[data-date][tabindex="0"]')?.focus({ preventScroll: true });
      requestAnimationFrame(() =>
        panel?.scrollIntoView({ block: panel.offsetHeight > window.innerHeight ? 'start' : 'nearest' }),
      );
    }
    openedBefore.current = isOpen;
  }, [isOpen]);

  return (
    <Popover
      className={className}
      trigger={
        <FilterChip
          ref={ref}
          {...chipProps}
          label={label}
          value={current ? rangeText(current) : undefined}
          onClear={() => {
            commit(null);
            if (isOpen) setOpen(false);
          }}
        />
      }
      open={isOpen}
      onOpenChange={setOpen}
      panelRole="dialog"
      label={`${label} filter`}
      align={align}
      portal={portal}
      panelRef={panelRef}
      panelProps={title ? { 'aria-describedby': titleId } : undefined}
      /* The design's .pop: radius 12, 12px padding. As wide as the calendar. */
      panelClassName="rounded-12 p-3"
    >
      <p id={titleId} className="mb-2 px-1 text-caption-md-bold text-text-subtle uppercase">{title ?? label}</p>
      <RangeCalendar
        surface={false}
        value={current}
        today={today}
        presets={FILTER_DATE_PRESETS}
        onChange={(range) => {
          commit(range);
          setOpen(false);
        }}
        onClear={() => commit(null)}
      />
    </Popover>
  );
});
FilterDatePopover.displayName = 'FilterDatePopover';
