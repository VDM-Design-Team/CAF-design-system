import * as React from 'react';
import { cn } from '../../lib/cn';
import { FormField, FormFieldStatusIcon, type FormFieldProps } from '../form-field';
import { Icon } from '../icon';
import { IconButton } from '../icon-button';
import { TextInput, type TextInputProps } from '../text-input';

/**
 * PasswordInput — a TextInput for passwords, from the new CAF design (Sign
 * in, Reset password, Settings): the field with an eye button at its end that
 * shows and hides what was typed, and a Caps Lock warning under it.
 *
 * - The eye button (IconButton, 32) sits 4px inside the field's end. It
 *   switches the input between `type="password"` and `type="text"`, and its
 *   name says what it will do: "Show password", then "Hide password".
 *   `visible` / `defaultVisible` / `onVisibleChange` control it (NewPasswordField
 *   shares one between two inputs); `toggle={false}` drops it.
 * - Caps Lock: while the input has focus and Caps Lock is on, "Caps Lock is
 *   on" shows under it, in the warning colour after a warning icon. It is read
 *   from the key events, so it shows from the first key pressed. The line is a
 *   polite live region, so a screen reader hears it once.
 * - Shown or not, the input is never spellchecked, autocapitalised or
 *   autocorrected (`spellCheck`, `autoCapitalize`, `autoCorrect` off): once
 *   shown it is a text input, and a phone would capitalise "budget2026" to
 *   "Budget2026" or a spelling service read it.
 * - `status`: the alert or check at the end (PasswordField sets it from
 *   `error` / `valid`), placed before the eye button.
 *
 * Every other prop goes to the `<input>`, and so does the ref. Inside a
 * FormField (PasswordField is one) it is labelled and described by the field.
 *
 * Snapped from the design: the eye button is 32 with a 16px glyph (design: 36
 * with 20, in a 40 field) so it keeps 4px of field around it, as IconButton's
 * in-field size; the warning is Caption/md-semibold (12px; design 13px).
 */
export interface PasswordInputProps extends Omit<TextInputProps, 'type'> {
  /** Shows what was typed (controlled). */
  visible?: boolean;
  /** Shows what was typed at first (uncontrolled). Default false. */
  defaultVisible?: boolean;
  /** Called with the new value when the eye button is pressed. */
  onVisibleChange?: (visible: boolean) => void;
  /** The eye button. Default true. */
  toggle?: boolean;
  /** The words on the eye button, shown and hidden. Default "Show password" / "Hide password". */
  toggleLabels?: { show: string; hide: string };
  /** The status icon at the field's end. */
  status?: 'invalid' | 'valid';
  /** The Caps Lock warning's words. Default "Caps Lock is on". */
  capsLockLabel?: React.ReactNode;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  {
    visible: visibleProp,
    defaultVisible = false,
    onVisibleChange,
    toggle = true,
    toggleLabels = { show: 'Show password', hide: 'Hide password' },
    status,
    capsLockLabel = 'Caps Lock is on',
    className,
    disabled,
    onKeyDown,
    onKeyUp,
    onBlur,
    ...input
  },
  ref,
) {
  const [ownVisible, setOwnVisible] = React.useState(defaultVisible);
  const visible = visibleProp ?? ownVisible;
  const [capsLock, setCapsLock] = React.useState(false);
  const readCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // getModifierState is missing on some synthetic events (autofill): keep the last state then.
    if (typeof event.getModifierState === 'function') setCapsLock(event.getModifierState('CapsLock'));
  };
  const setVisible = () => {
    if (visibleProp === undefined) setOwnVisible(!visible);
    onVisibleChange?.(!visible);
  };

  return (
    <>
      <div className="relative">
        <TextInput
          ref={ref}
          type={visible ? 'text' : 'password'}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          disabled={disabled}
          className={cn(
            // Room at the end: the eye button (4 + 32 + 4), then the status icon (16 + 8).
            toggle && (status ? 'pr-16' : 'pr-10'),
            !toggle && status && 'pr-10',
            status === 'valid' && 'not-focus:inset-ring-accent-success-outline-border-default',
            className,
          )}
          onKeyDown={(event) => {
            readCapsLock(event);
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            readCapsLock(event);
            onKeyUp?.(event);
          }}
          onBlur={(event) => {
            setCapsLock(false);
            onBlur?.(event);
          }}
          {...input}
        />
        {/* FormFieldStatusIcon's alert or check, moved before the eye button when there is one. */}
        {status &&
          (toggle ? (
            <span
              aria-hidden="true"
              data-field-status={status}
              className={cn(
                'pointer-events-none absolute top-1/2 right-10 flex -translate-y-1/2',
                status === 'invalid'
                  ? 'text-accent-critical-tonal-content-default'
                  : 'text-accent-success-tonal-content-default',
              )}
            >
              <Icon name={status === 'invalid' ? 'alert-filled' : 'success-filled'} size={16} />
            </span>
          ) : (
            <FormFieldStatusIcon state={status} />
          ))}
        {toggle && (
          <IconButton
            data-password-toggle=""
            icon={visible ? 'hide' : 'show'}
            label={visible ? toggleLabels.hide : toggleLabels.show}
            size={32}
            disabled={disabled}
            onClick={setVisible}
            // Pressing it keeps the caret in the input: the button doesn't take focus from a mouse.
            onMouseDown={(event) => event.preventDefault()}
            className="absolute top-1 right-1"
          />
        )}
      </div>
      <p
        aria-live="polite"
        data-caps-lock=""
        className={cn(
          'flex items-center gap-1.5 text-caption-md-semibold text-accent-warning-tonal-content-default',
          capsLock ? 'mt-2' : 'sr-only',
        )}
      >
        {capsLock && (
          <>
            <Icon name="warning" size={16} />
            <span>{capsLockLabel}</span>
          </>
        )}
      </p>
    </>
  );
});
PasswordInput.displayName = 'PasswordInput';

/**
 * PasswordField — a labelled PasswordInput (Sign in's Password, Settings'
 * Current password). It is FormField around a PasswordInput, as TextField is
 * around a TextInput: `label`, `required`, `helper`, `error` (the alert icon
 * and the message, and `aria-invalid`), `action` (Sign in's "Forgot
 * password?" beside the label) and `valid` (a green border and a check: only
 * where the value passed a real check, as a new password's rules).
 *
 * Every other prop goes to the PasswordInput and its `<input>`, and so does
 * the ref. Give it the right `autoComplete`: `current-password` to sign in,
 * `new-password` to set one.
 */
export interface PasswordFieldProps
  extends
    Omit<PasswordInputProps, 'className' | 'status'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {
  /** The value passed its check: a green border and a check icon. `error` wins over it. */
  valid?: boolean;
}

const shows = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

export const PasswordField = React.forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
  { label, required, helper, error, action, id, className, valid = false, ...input },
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
      <PasswordInput ref={ref} status={shows(error) ? 'invalid' : valid ? 'valid' : undefined} {...input} />
    </FormField>
  );
});
PasswordField.displayName = 'PasswordField';
