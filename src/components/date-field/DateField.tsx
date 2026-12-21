import * as React from 'react';
import { DateInput, type DateInputInvalidReason, type DateInputProps } from '../date-input';
import { FormField, type FormFieldProps } from '../form-field';

/**
 * DateField — built from the CAF Figma library, page "Form":
 * `Form / Field – Date`, a labelled date field (Starts At and Ends At in
 * Edit Recurring Cost, Period From and Period To in Cost Breakdown, Release
 * Date in Create Announcement). It is FormField around a DateInput, which
 * takes a typed or pasted `yyyy-mm-dd` and opens the Calendar, as Figma's
 * description pairs them.
 *
 * Figma → code:
 * - _Form Label's Label and Required → `label`, `required`.
 * - _Date Input's Value and State → the DateInput: `value` / `defaultValue` /
 *   `onValueChange` as `yyyy-mm-dd` (Filled), `placeholder` (Default),
 *   focus (Focus), the calendar showing (Open), `disabled`. Error is `error`
 *   (below). `min`, `max` and `hint` go to the DateInput too.
 * - Show Helper + Helper → `helper`; the error message in the Helper → `error`,
 *   which also makes the field `aria-invalid`.
 * - Typed text that isn't a date (checked on blur, Enter or opening the
 *   calendar) shows the field's own error, "Enter a date as yyyy-mm-dd.",
 *   in the Helper's place, until the text is fixed, cleared or replaced by a
 *   pick. While it shows, it takes the place of `error`: it says what is
 *   wrong with the text in the field now.
 * - A typed date outside `min` / `max` shows which dates the field takes
 *   instead: "Enter a date from 2026-01-01 to 2026-12-31.", "… on or after
 *   2026-01-01." or "… on or before 2026-12-14."
 *
 * Every other prop goes to the DateInput, and so does the ref (its input).
 * `name` submits the date as `yyyy-mm-dd`. `id` is the input's (the label
 * points at it); `className` styles the field. `required` shows the marker
 * and sets `aria-required`; check it on submit.
 *
 * The bindings are FormField's and DateInput's. Where code departs from
 * Figma, the reason is in docs/figma-sync.md ("DateField").
 */
export interface DateFieldProps
  extends
    Omit<DateInputProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {}

/** The field's own message for typed text that isn't a date. */
const FORMAT_ERROR = 'Enter a date as yyyy-mm-dd.';

/** The field's own message for a typed date outside `min` / `max`. */
function rangeError(min?: string, max?: string) {
  if (min && max) return `Enter a date from ${min} to ${max}.`;
  if (min) return `Enter a date on or after ${min}.`;
  return `Enter a date on or before ${max}.`;
}

export const DateField = React.forwardRef<HTMLInputElement, DateFieldProps>(function DateField(
  { label, required, helper, error, action, id, className, onInvalidChange, ...dateInput },
  ref,
) {
  const [invalidReason, setInvalidReason] = React.useState<DateInputInvalidReason | null>(null);
  const typedError =
    invalidReason === 'format' ? FORMAT_ERROR : invalidReason === 'range' ? rangeError(dateInput.min, dateInput.max) : null;
  return (
    <FormField
      label={label}
      required={required}
      helper={helper}
      error={typedError ?? error}
      action={action}
      htmlFor={id}
      className={className}
    >
      <DateInput
        ref={ref}
        {...dateInput}
        onInvalidChange={(invalid, reason) => {
          setInvalidReason(invalid ? (reason ?? 'format') : null);
          if (reason) onInvalidChange?.(invalid, reason);
          else onInvalidChange?.(invalid);
        }}
      />
    </FormField>
  );
});
DateField.displayName = 'DateField';
