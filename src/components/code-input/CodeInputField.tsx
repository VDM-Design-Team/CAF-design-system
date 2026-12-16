import * as React from 'react';
import { FormField, type FormFieldProps } from '../form-field';
import { CodeInput, type CodeInputProps } from './CodeInput';

/**
 * CodeInputField — a labelled CodeInput ("Sign-in code" on the partner
 * portal's sign-in): FormField around it, like NumberStepperField.
 *
 * - `label`, `required` → the label and its marker.
 * - `helper` → the message under it ("You can paste the whole code…");
 *   `error` → the message instead, and every box takes the critical ring.
 *
 * Every other prop, and the ref (the `<input>`), go to the CodeInput.
 * `id` is the input's (the label points at it); `className` styles the
 * field.
 */
export interface CodeInputFieldProps
  extends
    Omit<CodeInputProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {}

export const CodeInputField = React.forwardRef<HTMLInputElement, CodeInputFieldProps>(function CodeInputField(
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
      <CodeInput ref={ref} {...input} />
    </FormField>
  );
});
CodeInputField.displayName = 'CodeInputField';
