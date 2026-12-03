import * as React from 'react';
import { FormField, type FormFieldProps } from '../form-field';
import { AmountInput, type AmountInputProps } from '../amount-input';

/**
 * AmountField — from the new CAF design (Dec 2026, "Amount"): a labelled
 * AmountInput ("Amount you received", EUR 1,450.00, "That's EUR 50.00 less
 * than the invoice."). It is FormField around an AmountInput, as TextField is
 * around a TextInput.
 *
 * `label`, `required`, `helper`, `error` and `action` are FormField's.
 * `currency` and every other prop go to the `<input>`, and so does the ref.
 * `id` is the input's (the label points at it); `className` styles the field.
 */
export interface AmountFieldProps
  extends Omit<AmountInputProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {}

export const AmountField = React.forwardRef<HTMLInputElement, AmountFieldProps>(function AmountField(
  { label, required, helper, error, action, id, className, ...input },
  ref,
) {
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
      <AmountInput ref={ref} {...input} />
    </FormField>
  );
});
AmountField.displayName = 'AmountField';
