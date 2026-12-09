import * as React from 'react';
import { cn } from '../../lib/cn';
import { FormField, FormFieldStatusIcon, type FormFieldProps } from '../form-field';
import { AmountInput, type AmountInputProps } from '../amount-input';

/**
 * AmountField — from the new CAF design (Dec 2026, "Amount"): a labelled
 * AmountInput ("Amount you received", EUR 1,450.00, "That's EUR 50.00 less
 * than the invoice."). It is FormField around an AmountInput, as TextField is
 * around a TextInput.
 *
 * `label`, `required`, `helper`, `error` and `action` are FormField's. As on
 * TextField, `error` puts an alert icon at the input's end and `valid` a
 * check (with the green border), and the number stops short of the icon.
 * `currency` and every other prop go to the `<input>`, and so does the ref.
 * `id` is the input's (the label points at it); `className` styles the field.
 */
export interface AmountFieldProps
  extends Omit<AmountInputProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {
  /** The value passed its check: a green border and a check icon. Only for fields with a real rule. */
  valid?: boolean;
}

const shows = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

export const AmountField = React.forwardRef<HTMLInputElement, AmountFieldProps>(function AmountField(
  { label, required, helper, error, action, id, className, valid = false, ...input },
  ref,
) {
  const status = shows(error) ? 'invalid' : valid ? 'valid' : undefined;
  return (
    <FormField
      label={label}
      required={required}
      helper={helper}
      error={error}
      action={action}
      htmlFor={id}
      className={className}
    >
      <div className="relative">
        <AmountInput
          ref={ref}
          inputClassName={cn(
            status && 'pr-10',
            status === 'valid' && 'not-focus:inset-ring-accent-success-outline-border-default',
          )}
          {...input}
        />
        {status && <FormFieldStatusIcon state={status} />}
      </div>
    </FormField>
  );
});
AmountField.displayName = 'AmountField';
