import * as React from 'react';
import { cn } from '../../lib/cn';
import { Calendar } from '../calendar';
import { outOfRange } from '../calendar/Calendar';
import { dayKey, parseDayKey, shortDate, startOfDay } from '../calendar/dates';
import { useFormField, useFormFieldControl } from '../form-field';
import { Icon } from '../icon';
import { Popover } from '../popover';

/**
 * DateInput — the field for one date, restyled to the new CAF design (Dec
 * 2026). It is a button that shows the date written out ("Nov 23, 2026")
 * after a calendar icon, and opens the Calendar under it in a Popover, with
 * Today and Clear in the calendar's footer. Form / Field – Date (DateField)
 * puts it under a label (Starts At, Ends At, Period From, Release Date…).
 *
 * Breaking since the restyle: the date is picked, not typed. There is no
 * typed `yyyy-mm-dd`, so no format error and no `onInvalidChange`, and the
 * ref is the `<button>`. The value is still `yyyy-mm-dd`, in and out.
 *
 * Looks (the field's tokens, as TextInput and SelectTrigger):
 * - The box: 40 high, radius 8, `surface.elevated-secondary`, a 1px
 *   `stroke.field` ring; `stroke.strong` on hover.
 * - The icon: `calendar`, 20px, `text.subtle`, 8px before the text.
 * - The text: the date in Body/sm-regular, `text.primary`, tabular figures;
 *   the `placeholder` ("Select date") in `text.subtle` while there's none.
 * - Focus (keyboard) and Open (`aria-expanded`): a 2px `stroke.focused` ring.
 * - Error (`aria-invalid`, from FormField's `error`): the critical ring.
 * - Disabled: the disabled fill and ring, text and icon in `text.disabled`.
 *
 * The calendar: 304 wide, the date Selected, `today` ringed, days before
 * `min` or after `max` unavailable ("can't be in the future" is
 * `max={today}`). Its footer has `hint` on the left (Caption/md-regular,
 * `text.subtle`) and on the right Today (picks today, when today can be
 * picked) and Clear (an optional field with a date). Choosing a day, Today
 * or Clear closes it, and focus goes back to the button.
 *
 * Keyboard: Enter, Space, ↓ or ↑ open the calendar, with focus on the date
 * (else today, else the 1st). Inside, the calendar's keys; Escape closes it
 * without choosing. A click outside or Tab past it closes it too.
 *
 * It is a `<button role="combobox" aria-haspopup="dialog">`, as FilterDateRange
 * (so `aria-required` and `aria-invalid` are allowed on it). Name it with a
 * `<label htmlFor>` (DateField does), `aria-label` or `aria-labelledby`: its
 * name is that name plus the date (or the placeholder), so a screen reader
 * hears "Starts At, Nov 23, 2026". The
 * calendar dialog takes the field's name. `required` is `aria-required`: the
 * form's submit handler checks it.
 *
 * It fills its container's width; `className` styles the wrapper. Every
 * other prop goes to the button, and so does the ref. With a `name`, the
 * date is submitted under it as `yyyy-mm-dd` (a hidden input; "" while
 * there is none). A disabled date input submits nothing.
 */
const triggerClasses = [
  'flex h-10 w-full min-w-0 cursor-pointer items-center gap-2 rounded-8 bg-surface-elevated-secondary px-3 text-left',
  'text-body-sm-regular tabular-nums text-text-primary inset-ring inset-ring-stroke-field transition-shadow',
  'hover:inset-ring-stroke-strong',
  'outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-stroke-focused',
  'aria-expanded:inset-ring-2 aria-expanded:inset-ring-stroke-focused',
  'aria-invalid:inset-ring-2 aria-invalid:inset-ring-accent-critical-outline-border-default',
  'disabled:cursor-not-allowed disabled:bg-neutral-tonal-surface-disabled disabled:text-text-disabled disabled:inset-ring-neutral-outline-border-disabled',
];

/* Today and Clear: 32 high, radius 8, Label/sm-bold in the brand colour, the brand tint on hover. */
const footerLink = [
  'inline-flex h-8 cursor-pointer items-center rounded-8 px-3 text-label-sm-bold text-action-secondary-content-default transition-colors',
  'hover:bg-action-secondary-surface-hover',
  'disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
];

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The local day a `yyyy-mm-dd` string names, or null when it isn't a real date ("2026-02-30"). */
function parseIsoDate(value: string | null | undefined) {
  if (!value || !ISO_DAY.test(value)) return null;
  const day = parseDayKey(value);
  return dayKey(day) === value ? day : null;
}

export interface DateInputProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'children'
> {
  /** Controlled: the date as `yyyy-mm-dd`, or `null` for none (the placeholder shows). Pair with `onValueChange`. */
  value?: string | null;
  /** Uncontrolled: the date at first, as `yyyy-mm-dd`. */
  defaultValue?: string | null;
  /** Called with the date as `yyyy-mm-dd` when the user picks one, or `''` when they clear it. */
  onValueChange?: (value: string) => void;
  /** Shown while there is no date. Default "Select date". */
  placeholder?: string;
  /** Controlled: the calendar is showing. Pair with `onOpenChange`. */
  open?: boolean;
  /** Uncontrolled: start with the calendar showing. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The form field name. The date is submitted under it as `yyyy-mm-dd` ("" for none). */
  name?: string;
  /** A date must be given: sets `aria-required` and hides Clear. FormField's `required` sets it too. */
  required?: boolean;
  /** The day the calendar draws as Today, and Today picks. Default: the real today; stories pin it. */
  today?: Date;
  /** The earliest day that can be picked, as `yyyy-mm-dd`. */
  min?: string;
  /** The latest day that can be picked, as `yyyy-mm-dd` (`today` for "can't be in the future"). */
  max?: string;
  /** A line in the calendar's footer, left of Today and Clear ("Can't be in the future"). */
  hint?: React.ReactNode;
}

export const DateInput = React.forwardRef<HTMLButtonElement, DateInputProps>(function DateInput(ownProps, ref) {
  const field = useFormField();
  const {
    value,
    defaultValue = null,
    onValueChange,
    placeholder = 'Select date',
    open,
    defaultOpen = false,
    onOpenChange,
    name,
    form,
    disabled,
    required,
    today: todayProp,
    min,
    max,
    hint,
    className,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    onKeyDown,
    ...props
  } = useFormFieldControl(ownProps);

  const today = startOfDay(todayProp ?? new Date());
  const minDay = parseIsoDate(min);
  const maxDay = parseIsoDate(max);

  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const date = parseIsoDate(value !== undefined ? value : uncontrolledValue);
  const iso = date ? dayKey(date) : '';

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open !== undefined ? open : uncontrolledOpen;

  const uid = React.useId();
  const buttonId = id ?? `${uid}-button`;
  const valueId = `${uid}-value`;
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  /* The button's name: the field's name, then the date. With only an aria-label, the button
     points at itself for it (its aria-label), as aria-labelledby would otherwise drop it. */
  const nameIds = ariaLabelledby ?? field?.labelId ?? (ariaLabel ? buttonId : undefined);
  const labelledBy = nameIds ? `${nameIds} ${valueId}` : undefined;

  /* The date becomes `next` (`yyyy-mm-dd`, or '' for none), when it differs. */
  const change = (next: string) => {
    if (next === iso) return;
    if (value === undefined) setUncontrolledValue(next || null);
    onValueChange?.(next);
  };

  /* Every open and close goes through here, Popover's included (click, Escape,
     a click outside, focus leaving). */
  const setOpen = (next: boolean) => {
    if (next === isOpen || (next && disabled)) return;
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  /* Popover gets a stable callback, so it doesn't re-add its listeners on every render. */
  const latestSetOpen = React.useRef(setOpen);
  React.useLayoutEffect(() => {
    latestSetOpen.current = setOpen;
  });
  const onPopoverOpenChange = React.useCallback((next: boolean) => latestSetOpen.current(next), []);

  /* The calendar's one tab stop: the date, else today, else the 1st. */
  const focusCalendar = () => panelRef.current?.querySelector<HTMLElement>('[data-date][tabindex="0"]')?.focus();

  /* Opening moves focus into the calendar. Not on the first render: a field
     that starts open (`defaultOpen`) doesn't take focus from the page. */
  const wasOpen = React.useRef(isOpen);
  React.useEffect(() => {
    if (isOpen && !wasOpen.current) focusCalendar();
    wasOpen.current = isOpen;
  }, [isOpen]);

  /* Choosing (a day, Today or Clear) closes the calendar; Popover puts focus back on the button. */
  const choose = (next: string) => {
    change(next);
    setOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    /* ↓ / ↑ open the calendar, or go into it when it is already open. */
    event.preventDefault();
    if (isOpen) focusCalendar();
    else setOpen(true);
  };

  const todayAvailable = !outOfRange(today, minDay, maxDay);
  const clearable = !required && iso !== '';

  return (
    <div className={cn('relative flex w-full', className)}>
      <Popover
        className="flex w-full"
        trigger={
          <button
            {...props}
            ref={ref}
            id={buttonId}
            type="button"
            role="combobox"
            form={form}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            aria-required={required || undefined}
            onKeyDown={handleKeyDown}
            className={cn(triggerClasses)}
          >
            <Icon
              name="calendar"
              size={20}
              className={cn('shrink-0', disabled ? 'text-text-disabled' : 'text-text-subtle')}
            />
            <span
              id={valueId}
              className={cn('min-w-0 flex-1 truncate', !date && !disabled && 'text-text-subtle')}
            >
              {date ? shortDate(date) : placeholder}
            </span>
          </button>
        }
        open={isOpen}
        onOpenChange={onPopoverOpenChange}
        panelRole="dialog"
        panelRef={panelRef}
        /* The calendar's name is the field's: its aria-label, its aria-labelledby, or the FormField's label. */
        label={ariaLabel}
        panelProps={{ 'aria-labelledby': ariaLabelledby ?? field?.labelId }}
        /* The calendar draws its own surface. */
        surface={false}
      >
        <Calendar
          value={date}
          onChange={(day) => choose(dayKey(day))}
          today={today}
          min={minDay}
          max={maxDay}
          footer={
            <>
              <span className="text-caption-md-regular text-text-subtle">{hint}</span>
              <span className="flex gap-1">
                {clearable && (
                  <button type="button" className={cn(footerLink)} onClick={() => choose('')}>
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  className={cn(footerLink)}
                  disabled={!todayAvailable}
                  onClick={() => choose(dayKey(today))}
                >
                  Today
                </button>
              </span>
            </>
          }
        />
      </Popover>
      {/* What a form submits: the date, under `name`. Disabled, like the field, so a disabled date input submits nothing. */}
      {name !== undefined && <input type="hidden" name={name} form={form} value={iso} disabled={disabled} />}
    </div>
  );
});
DateInput.displayName = 'DateInput';
