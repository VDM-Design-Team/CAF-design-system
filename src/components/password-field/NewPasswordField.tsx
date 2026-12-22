import * as React from 'react';
import { cn } from '../../lib/cn';
import { FormField } from '../form-field';
import { Icon } from '../icon';
import { PasswordInput } from './PasswordField';
import { PasswordStrength, checkPassword, type PasswordStrengthProps } from './PasswordStrength';

/**
 * NewPasswordField — the new CAF design's new-password pattern (Reset
 * password, Settings → Password): a new password with its PasswordStrength
 * box, then a confirm field.
 *
 * - One eye button, on the new password, shows and hides both ("Show
 *   passwords"), so they can be compared.
 * - The new password gets the green check once it meets the rules
 *   (`checkPassword(value).valid`), and is described by the strength box.
 * - The confirm field says "Passwords match" in green, with a check, once it
 *   equals the new password (a polite status, so it is heard once).
 * - Errors are yours to decide and word: `error` and `confirmError` show
 *   under their fields, as on any field. The design shows them after a field
 *   is left or the form is sent: "Enter a new password.", "Add 2 more of the
 *   character types below.", "This doesn't match the new password yet. Check
 *   for a typo."
 *
 * Both inputs are `autoComplete="new-password"`. Values are controlled
 * (`value` / `onValueChange`, `confirmValue` / `onConfirmValueChange`) or not
 * (`defaultValue`, `defaultConfirmValue`); `name` and `confirmName` name them
 * in a form. The ref goes to the new password's input.
 */
export interface NewPasswordFieldProps {
  /** Default "New password". */
  label?: React.ReactNode;
  /** Default "Confirm new password". */
  confirmLabel?: React.ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  confirmValue?: string;
  defaultConfirmValue?: string;
  onConfirmValueChange?: (value: string) => void;
  /** The new password's error message. */
  error?: React.ReactNode;
  /** The confirm field's error message. It hides "Passwords match". */
  confirmError?: React.ReactNode;
  /** Default "password". */
  name?: string;
  /** Default "password_confirmation". */
  confirmName?: string;
  required?: boolean;
  disabled?: boolean;
  /** The confirm input's ref. */
  confirmRef?: React.Ref<HTMLInputElement>;
  /** Default "Passwords match". */
  matchLabel?: React.ReactNode;
  /** The strength box's rules and words. */
  strength?: Pick<PasswordStrengthProps, 'minLength' | 'minTypes' | 'labels'>;
  className?: string;
}

const shows = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

function useControllable(value: string | undefined, defaultValue: string, onChange?: (value: string) => void) {
  const [own, setOwn] = React.useState(defaultValue);
  const current = value ?? own;
  const set = (next: string) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

export const NewPasswordField = React.forwardRef<HTMLInputElement, NewPasswordFieldProps>(function NewPasswordField(
  {
    label = 'New password',
    confirmLabel = 'Confirm new password',
    value: valueProp,
    defaultValue = '',
    onValueChange,
    confirmValue: confirmProp,
    defaultConfirmValue = '',
    onConfirmValueChange,
    error,
    confirmError,
    name = 'password',
    confirmName = 'password_confirmation',
    required,
    disabled,
    confirmRef,
    matchLabel = 'Passwords match',
    strength = {},
    className,
  },
  ref,
) {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const [confirm, setConfirm] = useControllable(confirmProp, defaultConfirmValue, onConfirmValueChange);
  const [visible, setVisible] = React.useState(false);
  const strengthId = `${React.useId()}-strength`;
  const valid = checkPassword(value, strength).valid;
  const match = !!value && confirm === value && !shows(confirmError);
  const invalid = shows(error);

  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-5', className)}>
      {/* The strength box goes under the field, so the field's error stays right under the input. */}
      <div className="flex flex-col gap-3">
        <FormField label={label} required={required} error={error}>
          <PasswordInput
            ref={ref}
            name={name}
            autoComplete="new-password"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={disabled}
            visible={visible}
            onVisibleChange={setVisible}
            toggleLabels={{ show: 'Show passwords', hide: 'Hide passwords' }}
            status={invalid ? 'invalid' : valid ? 'valid' : undefined}
            aria-describedby={strengthId}
          />
        </FormField>
        <PasswordStrength id={strengthId} value={value} {...strength} />
      </div>
      <FormField label={confirmLabel} required={required} error={confirmError}>
        <PasswordInput
          ref={confirmRef}
          name={confirmName}
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          disabled={disabled}
          visible={visible}
          toggle={false}
          status={shows(confirmError) ? 'invalid' : match ? 'valid' : undefined}
        />
        {/* Always in the page, so the words are announced when they appear. */}
        <p
          role="status"
          data-match=""
          className={cn(
            'flex items-start gap-1.5 text-caption-md-semibold text-accent-success-tonal-content-default',
            match ? 'mt-2' : 'sr-only',
          )}
        >
          {match && (
            <>
              <Icon name="success-filled" size={16} />
              <span>{matchLabel}</span>
            </>
          )}
        </p>
      </FormField>
    </div>
  );
});
NewPasswordField.displayName = 'NewPasswordField';
