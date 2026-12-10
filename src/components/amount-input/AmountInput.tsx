import * as React from 'react';
import { cn } from '../../lib/cn';
import { joinIds } from '../form-field/useFormField';
import { TextInput, type TextInputProps } from '../text-input';

/**
 * AmountInput — from the new CAF design (Dec 2026, "Amount"): a money field
 * with the currency code inside it, before the number ("EUR 1,450.00").
 *
 * It is a TextInput (40px, radius 8, the field border, every state of the
 * field) with:
 * - `currency` 12px from the edge, Body/sm-semibold in text.subtle
 *   (text.disabled while disabled). The number starts 48px in, so a
 *   three-letter code fits.
 * - Tabular figures, so amounts line up, and `inputMode="decimal"`, so a
 *   phone shows the number pad. The value is the text as typed: format and
 *   parse it in the form ("1,450.00").
 *
 * Screen readers hear the currency in the input's description, with any
 * helper or error. Inside a FormField (AmountField is one) it takes the
 * field's id, message, error and required. `className` styles the wrapper
 * (set its width there); every other prop and the ref go to the `<input>`.
 */
export interface AmountInputProps extends Omit<TextInputProps, 'type' | 'className'> {
  /** The currency code shown before the number: "EUR", "USD", "GBP". */
  currency: string;
  /** Merged onto the wrapper with `cn()`. */
  className?: string;
  /** Merged onto the `<input>` with `cn()`: AmountField keeps the text clear of its status icon with it. */
  inputClassName?: string;
}

export const AmountInput = React.forwardRef<HTMLInputElement, AmountInputProps>(function AmountInput(
  { currency, className, inputClassName, inputMode = 'decimal', ...props },
  ref,
) {
  const currencyId = `${React.useId()}-currency`;
  return (
    <div className={cn('relative w-full min-w-0', className)}>
      <span
        id={currencyId}
        /* Part of the disabled input: WCAG exempts its text from contrast, and this tells axe so. */
        aria-disabled={props.disabled || undefined}
        className={cn(
          'pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-body-sm-semibold select-none',
          props.disabled ? 'text-text-disabled' : 'text-text-subtle',
        )}
      >
        {currency}
      </span>
      <TextInput
        {...props}
        ref={ref}
        type="text"
        inputMode={inputMode}
        aria-describedby={joinIds(currencyId, props['aria-describedby'])}
        className={cn('pl-12 tabular-nums', inputClassName)}
      />
    </div>
  );
});
AmountInput.displayName = 'AmountInput';
