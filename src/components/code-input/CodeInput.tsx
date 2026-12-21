import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFormFieldControl } from '../form-field';

/**
 * CodeInput — a one-time code in separate boxes, from the new CAF design
 * (Dec 2026): the partner portal's "Enter your code" sign-in step (six
 * digits).
 *
 * It is one native `<input>` (`inputMode="numeric"`,
 * `autoComplete="one-time-code"`), invisible over the boxes, so typing,
 * pasting the whole code, the phone's code suggestion and screen readers
 * all work as they do in any field. The boxes only show its digits; they
 * are hidden from assistive tech.
 *
 * Looks (TextInput's tokens, so it reads as a field):
 * - `length` boxes (default 6) in an even grid, 8 apart, 48 high, radius 8,
 *   `surface.elevated.secondary` with a 1px `stroke.field` ring. Digits are
 *   Heading/lg-semibold (24px) in tabular figures.
 * - Focused: the box the next digit goes in takes the 2px `stroke.focused`
 *   ring, with a caret while it is empty. Once every box is full, the last
 *   one keeps the ring.
 * - Invalid (`aria-invalid`, or an `error` on the surrounding FormField):
 *   every box takes the 2px `accent.critical.outline` ring.
 * - `disabled` (a code that expired or was tried too often: "locked"):
 *   `neutral.tonal.surface.disabled`, the disabled stroke, `text.subtle`
 *   digits. Locked wins over invalid, as in the design: the message under
 *   the field still says what went wrong.
 *
 * Value: `value` (controlled) or `defaultValue`, and `onValueChange(code)`.
 * Only digits are kept, up to `length`; a pasted "482 913" becomes
 * "482913". A pasted whole code replaces what's there, so a wrong or half-typed
 * code needn't be deleted first. `onComplete(code)` is called whenever the
 * boxes fill with a new code.
 *
 * Name it with a `<label htmlFor>` (CodeInputField does), `aria-label` or
 * `aria-labelledby`. In a form, `name` submits the code. The ref is the
 * `<input>`; `className` styles the wrapper.
 *
 * Design → code: boxes 56 high → 48 (56 isn't on GDL's space scale; 48 is
 * also nearest the design's 50 on phones, so one size serves both), radius
 * 10 → 8 (TextInput's), the caret 26 → 24 high. Gap 8 and 24px digits on
 * phones too (the design's 6 and 22 aren't on the scales): six boxes still
 * fit a 320px screen. There's no `maxLength`: a pasted "482 913" is longer
 * than six characters before its space is dropped.
 */
export interface CodeInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'maxLength' | 'size' | 'children'
> {
  /** How many digits. Default 6. */
  length?: number;
  /** Controlled: the digits typed so far. Pair with `onValueChange`. */
  value?: string;
  /** Uncontrolled: the digits at first. */
  defaultValue?: string;
  /** Called with the digits (only digits, at most `length`). */
  onValueChange?: (value: string) => void;
  /** Called with the code whenever every box fills: the last digit typed, or a whole code pasted. */
  onComplete?: (value: string) => void;
  /** Merged onto the wrapper with `cn()`. */
  className?: string;
}

const digitsOnly = (text: string, length: number) => text.replace(/\D/g, '').slice(0, length);

const box = [
  'relative flex h-12 items-center justify-center rounded-8 bg-surface-elevated-secondary',
  'text-heading-lg-semibold text-text-primary tabular-nums inset-ring inset-ring-stroke-field transition-shadow',
  /* The box the next digit goes in, while the input has focus. */
  'group-focus-within/code:data-active:inset-ring-2 group-focus-within/code:data-active:inset-ring-stroke-focused',
  /* Invalid: every box. */
  'group-data-invalid/code:inset-ring-2 group-data-invalid/code:inset-ring-accent-critical-outline-border-default',
  /* Locked. */
  'group-data-disabled/code:bg-neutral-tonal-surface-disabled group-data-disabled/code:text-text-subtle',
  'group-data-disabled/code:inset-ring-neutral-outline-border-disabled',
];

export const CodeInput = React.forwardRef<HTMLInputElement, CodeInputProps>(function CodeInput(ownProps, ref) {
  const {
    length = 6,
    value,
    defaultValue,
    onValueChange,
    onComplete,
    className,
    disabled,
    onSelect,
    onPaste,
    ...props
  } = useFormFieldControl(ownProps);
  const [uncontrolled, setUncontrolled] = React.useState(() => digitsOnly(defaultValue ?? '', length));
  const code = value !== undefined ? digitsOnly(value, length) : uncontrolled;
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true';
  /* The box the next digit goes in; the last one once the code is full. */
  const active = Math.min(code.length, length - 1);

  const commit = (next: string) => {
    if (value === undefined) setUncontrolled(next);
    if (next !== code) {
      onValueChange?.(next);
      if (next.length === length) onComplete?.(next);
    }
  };

  const change = (event: React.ChangeEvent<HTMLInputElement>) => commit(digitsOnly(event.target.value, length));

  /* A whole code pasted replaces the boxes: otherwise it would go in after a
     wrong or half-typed code and be cut off at `length`. */
  const paste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented) return;
    const pasted = digitsOnly(event.clipboardData.getData('text'), length);
    if (pasted.length < length) return;
    event.preventDefault();
    commit(pasted);
  };

  /* Digits go in at the end: the boxes have no cursor to move. */
  const keepAtEnd = (event: React.SyntheticEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
    onSelect?.(event);
  };

  return (
    <div
      className={cn('group/code relative grid auto-cols-fr grid-flow-col gap-2', className)}
      data-invalid={(invalid && !disabled) || undefined}
      data-disabled={disabled || undefined}
    >
      {Array.from({ length }, (_, i) => (
        <span key={i} aria-hidden="true" className={cn(box)} data-active={i === active || undefined} data-box="">
          {code[i] ?? ''}
          {i === code.length && (
            <span
              data-caret=""
              className="hidden h-6 w-0.5 rounded-full bg-stroke-focused group-focus-within/code:block motion-safe:animate-pulse group-data-disabled/code:hidden"
            />
          )}
        </span>
      ))}
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        spellCheck={false}
        value={code}
        onChange={change}
        onSelect={keepAtEnd}
        onPaste={paste}
        disabled={disabled}
        {...props}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-hidden disabled:cursor-not-allowed"
      />
    </div>
  );
});
CodeInput.displayName = 'CodeInput';
