import * as React from 'react';
import { FormField, type FormFieldProps } from '../form-field';
import { NumberStepper, type NumberStepperProps } from '../number-stepper';

/**
 * NumberStepperField — a labelled NumberStepper ("Repeat every" on Create
 * cost's Repeat schedule): FormField around it, like AmountField.
 *
 * - `label`, `required` → the label and its marker.
 * - `helper` → the message under it; `error` → the message instead, and the
 *   field is `aria-invalid` (the critical ring).
 *
 * Every other prop, and the ref (the `<input>`), go to the NumberStepper:
 * `value` / `defaultValue` / `onValueChange`, `min`, `max`, `step`, `name`.
 * `id` is the input's (the label points at it); `className` styles the
 * field.
 */
export interface NumberStepperFieldProps
  extends Omit<NumberStepperProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {}

export const NumberStepperField = React.forwardRef<HTMLInputElement, NumberStepperFieldProps>(
  function NumberStepperField({ label, required, helper, error, action, id, className, ...stepper }, ref) {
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
        <NumberStepper ref={ref} {...stepper} />
      </FormField>
    );
  },
);
NumberStepperField.displayName = 'NumberStepperField';
