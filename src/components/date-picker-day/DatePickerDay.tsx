import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * DatePickerDay — one day in a calendar, from `Date Picker / Day` restyled to
 * the new CAF design (Dec 2026). It is 36 high and 40 wide, so seven fill
 * the calendar's 280px row with no gap, and a range's tint runs unbroken
 * from start to end. Use it through Calendar or RangeCalendar, which lay out
 * the month, work out each day's state and move focus with the keyboard.
 *
 * States:
 * - Default       → no fill, Body/sm-regular in text.primary, tabular
 *   figures. Hover: the brand tint (action.secondary.surface.hover), as on
 *   MenuItem and SelectOption.
 * - Today         → `today`: semibold, with a 1px stroke.focused ring
 *   inside the edge, and `aria-current="date"`.
 * - Selected      → `selected`: the action.primary fill, its content colour,
 *   semibold. Selected and Today: the Today Mark instead of the ring, a 1px
 *   ring inset 2px (radius 4) in the fill's content colour, so today still
 *   shows on the fill.
 * - In Range      → `inRange`: the days between a range's ends, in
 *   action.secondary.surface.selected (the brand tint) with square corners.
 *   `rangeStart` / `rangeEnd` square the inner side of a range's selected
 *   ends, so the tint and the ends join up.
 * - Outside Month → `outsideMonth`: a neighbouring month's day, drawn for
 *   context in text.disabled. It isn't a target, so the button is
 *   `disabled`. It wins over the other states.
 * - Unavailable   → `unavailable`: a day before the calendar's `min` or
 *   after its `max`, in text.disabled with no hover. It is `aria-disabled`,
 *   not `disabled`, so the arrow keys can still land on it (and say so);
 *   the calendar ignores a click on it.
 * - Day           → `children`.
 *
 * Where code departs from Figma, the reason is in docs/figma-sync.md
 * ("DatePickerDay").
 */
export const datePickerDayVariants = cva(
  /* 36 high, 40 wide, radius 8, the label centred, Body/sm-regular with tabular figures. */
  'inline-flex h-9 w-10 shrink-0 items-center justify-center rounded-8 text-body-sm-regular tabular-nums transition-colors',
  {
    variants: {
      state: {
        /* No fill, text.primary; the brand tint on hover. */
        default: 'text-text-primary enabled:not-aria-disabled:hover:bg-action-secondary-surface-hover',
        /* action.primary fill and its content colour, semibold. */
        selected: 'bg-action-primary-surface-default text-body-sm-semibold text-action-primary-content-default',
        /* The brand tint, square corners, text.primary. */
        'in-range': 'rounded-none bg-action-secondary-surface-selected text-text-primary',
        /* No fill, text.disabled. */
        'outside-month': 'text-text-disabled',
      },
      /* Today: drawn per state, below. */
      today: { false: '', true: '' },
    },
    compoundVariants: [
      /* Today: semibold, a 1px stroke.focused ring inside the edge, over the day's fill. */
      {
        state: ['default', 'in-range'],
        today: true,
        class: 'text-body-sm-semibold inset-ring inset-ring-stroke-focused',
      },
      /* Today + Selected: the Today Mark instead, a 1px action.primary.content.default ring
         inset 2px, radius 4. A pseudo-element, so the focus ring (the outline) still shows. */
      {
        state: 'selected',
        today: true,
        class:
          'relative before:pointer-events-none before:absolute before:inset-0.5 before:rounded-4 before:border before:border-action-primary-content-default',
      },
    ],
    defaultVariants: { state: 'default', today: false },
  },
);

const interactive = [
  'cursor-pointer disabled:cursor-default',
  /* Unavailable (outside min / max): text.disabled and the not-allowed cursor. */
  'aria-disabled:cursor-not-allowed aria-disabled:text-text-disabled',
  /* Keyboard focus: the 2px stroke.focused ring, 2px out, as on Button. */
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
];

export interface DatePickerDayProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Today's date: semibold with a ring (the Today Mark when selected), and `aria-current="date"`. */
  today?: boolean;
  /** The chosen date, or either end of a range. */
  selected?: boolean;
  /** A day between a range's ends. */
  inRange?: boolean;
  /** A selected range start with days after it: its right side is square, to join the tint. */
  rangeStart?: boolean;
  /** A selected range end with days before it: its left side is square, to join the tint. */
  rangeEnd?: boolean;
  /** A neighbouring month's day. Inactive (`disabled`). */
  outsideMonth?: boolean;
  /** Before the calendar's `min` or after its `max`: `aria-disabled`, still reachable with the arrow keys. */
  unavailable?: boolean;
}

export const DatePickerDay = React.forwardRef<HTMLButtonElement, DatePickerDayProps>(
  (
    {
      className,
      today = false,
      selected = false,
      inRange = false,
      rangeStart = false,
      rangeEnd = false,
      outsideMonth = false,
      unavailable = false,
      disabled,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const state = outsideMonth ? 'outside-month' : selected ? 'selected' : inRange ? 'in-range' : 'default';
    const isToday = today && !outsideMonth;
    return (
      <button
        ref={ref}
        type={type}
        disabled={outsideMonth || disabled}
        aria-current={isToday ? 'date' : undefined}
        aria-disabled={!outsideMonth && unavailable ? true : undefined}
        className={cn(
          datePickerDayVariants({ state, today: isToday }),
          interactive,
          selected && rangeStart && 'rounded-r-none',
          selected && rangeEnd && 'rounded-l-none',
          className,
        )}
        {...props}
      />
    );
  },
);
DatePickerDay.displayName = 'DatePickerDay';
