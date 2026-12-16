import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';
import { TextInput, type TextInputProps } from '../text-input';

/**
 * NumberStepper — a whole number with − and + either side, from the new CAF
 * design (Dec 2026): Create cost's Repeat schedule ("Repeat every [3]
 * months"). It is a WAI-ARIA spinbutton: the field in the middle holds the
 * number, and the buttons step it.
 *
 * Looks:
 * - One control 40 high: a 44-wide − button, the field, a 44-wide +
 *   button. The field is TextInput (its fill, `stroke.field` ring, focus,
 *   error and disabled states) with square corners, the number centred in
 *   tabular figures. The buttons share its fill and stroke, with the outer
 *   corners at radius 8, so the three read as one box.
 * - The buttons: a 20px `remove` / `add` icon in `text.primary`; the brand
 *   tint on hover. At `min` (−) or `max` (+), or when the stepper is
 *   disabled, a button is disabled: `neutral.tonal.surface.disabled` and
 *   `text.disabled`.
 *
 * Value: `value` (controlled, `null` for none) or `defaultValue`, and
 * `onValueChange(number | null)`. Steps are `step` (default 1). Every
 * change is kept within `min` and `max`.
 *
 * Typing: digits (and a leading −). What is typed is checked on blur and on
 * Enter: a number becomes the value, kept within `min` / `max`; empty clears
 * it (`null`); anything else goes back to the last value.
 *
 * Keyboard, in the field: ↑ / ↓ step by `step`, Page Up / Page Down by ten
 * steps, Home / End go to `min` / `max` (when set). The buttons aren't tab
 * stops (the field's keys do the same); a click on one keeps focus where it
 * is. Name it with a `<label htmlFor>` (NumberStepperField does), `aria-label`
 * or `aria-labelledby`; `decreaseLabel` / `increaseLabel` name the buttons.
 *
 * In a form, `name` submits the number as text ("" for none). The ref is
 * the `<input>`; `className` styles the wrapper.
 */
export interface NumberStepperProps extends Omit<
  TextInputProps,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'className'
> {
  /** Controlled: the number, or `null` for none. Pair with `onValueChange`. */
  value?: number | null;
  /** Uncontrolled: the number at first. */
  defaultValue?: number | null;
  /** Called with the new number (or `null` when cleared), kept within `min` / `max`. */
  onValueChange?: (value: number | null) => void;
  /** The smallest number. − is disabled at it. */
  min?: number;
  /** The largest number. + is disabled at it. */
  max?: number;
  /** How much − and +, ↑ and ↓ change it. Default 1. */
  step?: number;
  /** The − button's name. Default "Decrease". */
  decreaseLabel?: string;
  /** The + button's name. Default "Increase". */
  increaseLabel?: string;
  /** Merged onto the wrapper with `cn()`. */
  className?: string;
}

const clamp = (n: number, min?: number, max?: number) =>
  Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, n));

const NUMBER = /^-?\d+$/;

/* The buttons: 44 wide, the field's fill and stroke (no side next to the field: its own ring
   draws that line), the outer corners at radius 8. */
const stepButton = [
  'inline-flex w-11 shrink-0 cursor-pointer items-center justify-center border border-stroke-field',
  'bg-surface-elevated-secondary text-text-primary transition-colors',
  'hover:bg-action-secondary-surface-hover',
  'disabled:cursor-not-allowed disabled:bg-neutral-tonal-surface-disabled disabled:text-text-disabled',
];

export const NumberStepper = React.forwardRef<HTMLInputElement, NumberStepperProps>(function NumberStepper(
  {
    value,
    defaultValue = null,
    onValueChange,
    min,
    max,
    step = 1,
    decreaseLabel = 'Decrease',
    increaseLabel = 'Increase',
    disabled,
    readOnly,
    className,
    onKeyDown,
    onBlur,
    ...props
  },
  ref,
) {
  const [uncontrolled, setUncontrolled] = React.useState<number | null>(defaultValue);
  const current = value !== undefined ? value : uncontrolled;

  /* What the user is typing, until it is checked; null while the field shows the number. */
  const [draft, setDraft] = React.useState<string | null>(null);
  const text = draft ?? (current === null ? '' : String(current));

  const change = (next: number | null) => {
    setDraft(null);
    const kept = next === null ? null : clamp(next, min, max);
    if (kept === current) return;
    if (value === undefined) setUncontrolled(kept);
    onValueChange?.(kept);
  };

  /* Check the typed text: a number becomes the value, empty clears it, anything else goes back. */
  const commit = () => {
    if (draft === null) return;
    const typed = draft.trim();
    if (typed === '') change(null);
    else if (NUMBER.test(typed)) change(Number(typed));
    else setDraft(null);
  };

  /* A step from the current number; from none, the first step lands on `min` (or 0). */
  const stepBy = (by: number) => {
    if (disabled || readOnly) return;
    const typed = draft !== null && NUMBER.test(draft.trim()) ? Number(draft.trim()) : current;
    change(typed === null ? clamp(min ?? 0, min, max) : typed + by);
  };

  const atMin = current !== null && min !== undefined && current <= min;
  const atMax = current !== null && max !== undefined && current >= max;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    switch (event.key) {
      case 'ArrowUp':
        stepBy(step);
        break;
      case 'ArrowDown':
        stepBy(-step);
        break;
      case 'PageUp':
        stepBy(step * 10);
        break;
      case 'PageDown':
        stepBy(-step * 10);
        break;
      case 'Home':
        if (min === undefined || readOnly) return;
        change(min);
        break;
      case 'End':
        if (max === undefined || readOnly) return;
        change(max);
        break;
      case 'Enter':
        if (draft === null) return;
        commit();
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  /* A press on a button keeps focus where it is (the field, or nowhere). */
  const keepFocus = (event: React.MouseEvent) => event.preventDefault();

  return (
    <div className={cn('flex h-10 w-full min-w-0', className)}>
      <button
        type="button"
        tabIndex={-1}
        aria-label={decreaseLabel}
        disabled={disabled || readOnly || atMin}
        onMouseDown={keepFocus}
        onClick={() => stepBy(-step)}
        className={cn(stepButton, 'rounded-l-8 border-r-0', disabled && 'disabled:border-neutral-outline-border-disabled')}
      >
        <Icon name="remove" size={20} />
      </button>
      <TextInput
        {...props}
        ref={ref}
        type="text"
        role="spinbutton"
        inputMode="numeric"
        autoComplete="off"
        aria-valuenow={current ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        disabled={disabled}
        readOnly={readOnly}
        value={text}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          onBlur?.(event);
          commit();
        }}
        className="min-w-0 flex-1 rounded-none text-center tabular-nums"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={increaseLabel}
        disabled={disabled || readOnly || atMax}
        onMouseDown={keepFocus}
        onClick={() => stepBy(step)}
        className={cn(stepButton, 'rounded-r-8 border-l-0', disabled && 'disabled:border-neutral-outline-border-disabled')}
      >
        <Icon name="add" size={20} />
      </button>
    </div>
  );
});
NumberStepper.displayName = 'NumberStepper';
