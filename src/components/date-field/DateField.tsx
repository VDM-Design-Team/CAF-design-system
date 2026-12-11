import * as React from 'react';
import { DateInput, type DateInputProps } from '../date-input';
import { FormField, type FormFieldProps } from '../form-field';

/**
 * DateField — `Form / Field – Date`, a labelled date field (Starts At and
 * Ends At in Edit Recurring Cost, Period From and Period To in Cost
 * Breakdown, Release Date in Create Announcement). It is FormField around a
 * DateInput: a button showing the date written out ("Nov 23, 2026") that
 * opens the Calendar.
 *
 * - `label`, `required` → the Form Label and its marker.
 * - `value` / `defaultValue` / `onValueChange` (`yyyy-mm-dd`), `placeholder`,
 *   `min`, `max`, `hint`, `disabled` → the DateInput.
 * - `helper` → the message under it; `error` → the message instead, and the
 *   field is `aria-invalid`.
 *
 * Every other prop goes to the DateInput, and so does the ref (its button).
 * `name` submits the date as `yyyy-mm-dd`. `id` is the button's (the label
 * points at it); `className` styles the field. `required` shows the marker
 * and sets `aria-required`; check it on submit.
 */
export interface DateFieldProps
  extends
    Omit<DateInputProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {}

export const DateField = React.forwardRef<HTMLButtonElement, DateFieldProps>(function DateField(
  { label, required, helper, error, action, id, className, ...dateInput },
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
      <DateInput ref={ref} {...dateInput} />
    </FormField>
  );
});
DateField.displayName = 'DateField';
