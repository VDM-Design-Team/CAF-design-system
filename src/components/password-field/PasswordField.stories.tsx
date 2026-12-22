import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '../button';
import { NewPasswordField } from './NewPasswordField';
import { PasswordField } from './PasswordField';
import { PasswordStrength, checkPassword } from './PasswordStrength';

const meta = {
  title: 'Components/PasswordField',
  component: PasswordField,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Sign in, Reset password, Settings). **PasswordField** is a labelled password ' +
          'input with an eye button that shows and hides what was typed, and a “Caps Lock is on” warning while it ' +
          'has focus; it takes TextField’s `label`, `required`, `helper`, `error`, `action` and `valid`. ' +
          '**NewPasswordField** is the new-password pattern: the new password with a **PasswordStrength** box ' +
          '(meter and rules), a confirm field that says when they match, and one eye button for both. ' +
          '`checkPassword(value)` runs the same rules for your own validation.',
      },
    },
  },
  args: { label: 'Password', name: 'password', autoComplete: 'current-password', onChange: fn() },
  argTypes: {
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    valid: { control: 'boolean' },
    helper: { control: 'text' },
    error: { control: 'text' },
  },
} satisfies Meta<typeof PasswordField>;

export default meta;
type Story = StoryObj<typeof meta>;

/* Width decorators: a single field at 384, the new-password form at the design's 448 (two columns of rules). */
const width = (className: string): Decorator[] => [
  (Story) => (
    <div className={`${className} max-w-full`}>
      <Story />
    </div>
  ),
];

/* A token's computed colour in the current theme. Measure before waitFor, never inside it:
   the probe is a DOM mutation, and waitFor reruns its callback on every mutation. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}
const insetStroke = (colour: string, width: 1 | 2) => `${colour} 0px 0px 0px ${width}px inset`;

/** Type, then show and hide it. The eye button says what it will do, and the caret stays in the input. */
export const Playground: Story = {
  decorators: width('w-96'),
  play: async ({ canvas, args }) => {
    const input = canvas.getByLabelText('Password');
    await userEvent.type(input, 'Budget2026!');
    await expect(args.onChange).toHaveBeenCalled();
    await expect(input).toHaveAttribute('type', 'password');
    await expect(input).toHaveAttribute('autocomplete', 'current-password');
    const eye = canvas.getByRole('button', { name: 'Show password' });
    await userEvent.click(eye);
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveValue('Budget2026!');
    await expect(input).toHaveFocus();
    // Shown, it's a text input: still no spellcheck, autocapitalisation or autocorrect.
    await expect(input).toHaveAttribute('spellcheck', 'false');
    await expect(input).toHaveAttribute('autocapitalize', 'none');
    await expect(input).toHaveAttribute('autocorrect', 'off');
    await userEvent.click(canvas.getByRole('button', { name: 'Hide password' }));
    await expect(input).toHaveAttribute('type', 'password');
    // Tab order: the input, then the eye button.
    input.focus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Show password' })).toHaveFocus();
  },
};

/** "Caps Lock is on" shows under the field from the first key pressed with Caps Lock on, and goes when it's off or the field loses focus. */
export const CapsLock: Story = {
  decorators: width('w-96'),
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const input = canvas.getByLabelText('Password');
    const warning = canvasWarning(canvas.getByLabelText('Password'));
    await expect(warning).toHaveAttribute('aria-live', 'polite');
    await expect(warning).toHaveTextContent('');
    await user.click(input);
    await user.keyboard('{CapsLock}b');
    await expect(warning).toHaveTextContent('Caps Lock is on');
    await expect(getComputedStyle(warning).color).toBe(tokenColour('accent-warning-tonal-content-default'));
    await expect(warning.querySelector('svg')).not.toBeNull();
    await user.keyboard('{CapsLock}c');
    await expect(warning).toHaveTextContent('');
    await user.keyboard('{CapsLock}d');
    await expect(warning).toHaveTextContent('Caps Lock is on');
    await user.tab();
    await expect(warning).toHaveTextContent('');
    await user.keyboard('{CapsLock}');
  },
};
const canvasWarning = (input: HTMLElement) =>
  input.closest('.relative')!.parentElement!.querySelector<HTMLElement>('[data-caps-lock]')!;

/** Sign in: "Forgot password?" beside the label (`action`), and the error under the field. */
export const SignIn: Story = {
  decorators: width('w-96'),
  args: {
    action: (
      <a href="#forgot" className="ml-auto text-caption-md-semibold text-text-brand-medium">
        Forgot password?
      </a>
    ),
    error: 'That email and password don’t match. Check them, or reset your password.',
    defaultValue: 'budget2026',
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('Password');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(
      'That email and password don’t match. Check them, or reset your password.',
    );
    await expect(canvas.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
  },
};

/** The new-password pattern: rules met → green check; the confirm field says when they match; one eye button shows both. */
export const NewPassword: Story = {
  decorators: width('w-md'),
  render: () => <NewPasswordField />,
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('New password');
    const confirm = canvas.getByLabelText('Confirm new password');
    await expect(input).toHaveAttribute('autocomplete', 'new-password');
    await expect(confirm).toHaveAttribute('autocomplete', 'new-password');
    await expect(input).toHaveAttribute('name', 'password');
    await expect(confirm).toHaveAttribute('name', 'password_confirmation');
    // The rules describe the input.
    await expect(input).toHaveAccessibleDescription(/8 or more characters \(not yet\)/);
    const box = canvas.getByText('Plus at least 3 of these:').closest<HTMLElement>('[data-strength]')!;
    await expect(box.dataset.strength).toBe('none');

    await userEvent.type(input, 'budget');
    await expect(box.dataset.strength).toBe('weak');
    await expect(input.parentElement!.querySelector('[data-field-status]')).toBeNull();
    await userEvent.type(input, '2026');
    // Lowercase, number, 8+: 3 rules, medium, not yet valid (two types).
    await expect(box.dataset.strength).toBe('medium');
    await expect(input.parentElement!.querySelector('[data-field-status]')).toBeNull();
    await userEvent.clear(input);
    await userEvent.type(input, 'Budget2026');
    // Three types and the length: valid, so the green check shows.
    await expect(input.parentElement!.querySelector('[data-field-status]')).toHaveAttribute(
      'data-field-status',
      'valid',
    );
    await expect(canvas.getByText('Number').closest('li')).toHaveAttribute('data-met', 'true');
    await expect(canvas.getByText(/Special character/).closest('li')).not.toHaveAttribute('data-met');

    // Only one eye button, and it shows both.
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
    const status = canvas.getByRole('status');
    await userEvent.type(confirm, 'Budget2025');
    await expect(status).toHaveTextContent('');
    await userEvent.clear(confirm);
    await userEvent.type(confirm, 'Budget2026');
    await expect(status).toHaveTextContent('Passwords match');
    await userEvent.click(canvas.getByRole('button', { name: 'Show passwords' }));
    await expect(input).toHaveAttribute('type', 'text');
    await expect(confirm).toHaveAttribute('type', 'text');
    await userEvent.click(canvas.getByRole('button', { name: 'Hide passwords' }));
    await expect(confirm).toHaveAttribute('type', 'password');
  },
};

/** The design's Reset password form: errors show on submit (and after a field is left), and focus goes to the first field with one. */
export const ResetPasswordForm: Story = {
  decorators: width('w-md'),
  render: function Render() {
    const [value, setValue] = useState('');
    const [confirm, setConfirm] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [saved, setSaved] = useState(false);
    const passwordRef = useRef<HTMLInputElement>(null);
    const confirmRef = useRef<HTMLInputElement>(null);
    const check = checkPassword(value);
    const typesMissing = Math.max(0, 3 - Object.values(check.types).filter(Boolean).length);
    const error = !submitted
      ? undefined
      : !value
        ? 'Enter a new password.'
        : !check.length
          ? `Passwords need at least 8 characters. Add ${8 - value.length} more.`
          : !check.valid
            ? `Add ${typesMissing} more of the character types below.`
            : undefined;
    const confirmError = !submitted
      ? undefined
      : !confirm
        ? 'Type the new password again to confirm it.'
        : confirm !== value
          ? 'This doesn’t match the new password yet. Check for a typo.'
          : undefined;
    return (
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          const check = checkPassword(value);
          if (!check.valid) return passwordRef.current?.focus();
          if (confirm !== value) return confirmRef.current?.focus();
          setSaved(true);
        }}
      >
        <NewPasswordField
          ref={passwordRef}
          confirmRef={confirmRef}
          value={value}
          onValueChange={setValue}
          confirmValue={confirm}
          onConfirmValueChange={setConfirm}
          error={error}
          confirmError={confirmError}
        />
        <Button type="submit">Reset password</Button>
        {saved && <p role="alert">Password updated</p>}
      </form>
    );
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('New password');
    const confirm = canvas.getByLabelText('Confirm new password');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset password' }));
    await expect(input).toHaveFocus();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(/^Enter a new password\./);
    await userEvent.type(input, 'budget2026');
    await expect(input).toHaveAccessibleDescription(/^Add 1 more of the character types below\./);
    await userEvent.click(canvas.getByRole('button', { name: 'Reset password' }));
    await expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, 'Budget2026');
    await expect(input).not.toHaveAttribute('aria-invalid');
    await userEvent.type(confirm, 'Budget2025');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset password' }));
    await expect(confirm).toHaveFocus();
    await expect(confirm).toHaveAccessibleDescription('This doesn’t match the new password yet. Check for a typo.');
    await userEvent.clear(confirm);
    await userEvent.type(confirm, 'Budget2026');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset password' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Password updated');
  },
};

/* ── Every state, in Light and Dark ──────────────────────────────────────
   The field's states (with the eye button and status icon placed against
   the input), then the strength box at each level, checked against tokens. */

const FIELD_STATES = [
  { state: 'Empty', props: {} },
  { state: 'Filled', props: { defaultValue: 'Budget2026!' } },
  { state: 'Shown', props: { defaultValue: 'Budget2026!', defaultVisible: true } },
  { state: 'Error', props: { defaultValue: 'budget', error: 'That password isn’t right.' } },
  { state: 'Valid', props: { defaultValue: 'Budget2026!', valid: true } },
  { state: 'Disabled', props: { defaultValue: 'Budget2026!', disabled: true } },
] as const;

const LEVELS = [
  { value: '', strength: 'none', on: 0 },
  { value: 'budget', strength: 'weak', on: 1 },
  { value: 'Budget2026', strength: 'medium', on: 4 },
  { value: 'Budget2026!', strength: 'strong', on: 5 },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex w-4xl max-w-full flex-wrap gap-6 rounded-12 bg-surface-elevated p-4">
      <div className="flex w-80 flex-col gap-5">
        {FIELD_STATES.map(({ state, props }) => (
          <div key={state} data-state={state}>
            <PasswordField label={state} {...props} />
          </div>
        ))}
      </div>
      <div className="flex w-md flex-col gap-4">
        {LEVELS.map(({ value, strength }) => (
          <PasswordStrength key={strength} value={value} />
        ))}
      </div>
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = {
      field: tokenColour('stroke-field'),
      critical: tokenColour('accent-critical-outline-border-default'),
      criticalText: tokenColour('accent-critical-tonal-content-default'),
      successBorder: tokenColour('accent-success-outline-border-default'),
      successText: tokenColour('accent-success-tonal-content-default'),
      warningBorder: tokenColour('accent-warning-outline-border-default'),
      warningText: tokenColour('accent-warning-tonal-content-default'),
      secondary: tokenColour('text-secondary'),
      glyph: tokenColour('text-secondary'),
      disabledGlyph: tokenColour('text-disabled'),
      off: tokenColour('stroke-subtle'),
      box: tokenColour('surface-base'),
    };
    await waitFor(() => {
      for (const { state, props } of FIELD_STATES) {
        const cell = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
        const input = cell.querySelector('input')!;
        const eye = cell.querySelector<HTMLButtonElement>('[data-password-toggle]')!;
        const status = cell.querySelector<HTMLElement>('[data-field-status]');
        const [box, eyeBox] = [input.getBoundingClientRect(), eye.getBoundingClientRect()];
        // The eye button: 32 square, 4px inside the field's end, centred on it.
        expect(eyeBox.width).toBe(32);
        expect(eyeBox.height).toBe(32);
        expect(box.right - eyeBox.right).toBe(4);
        expect(eyeBox.top - box.top).toBe(4);
        expect(eye.querySelector('svg')!.getBoundingClientRect().width).toBe(16);
        expect(input.type).toBe('defaultVisible' in props ? 'text' : 'password');
        expect(eye).toHaveAccessibleName('defaultVisible' in props ? 'Hide password' : 'Show password');
        expect(getComputedStyle(eye).color).toBe('disabled' in props ? want.disabledGlyph : want.glyph);
        expect(eye.disabled).toBe('disabled' in props);
        const expected = 'error' in props ? 'invalid' : 'valid' in props ? 'valid' : undefined;
        if (expected) {
          // The status icon: 16, 40px from the end (just before the eye button), centred; the text stops before both.
          expect(status!.dataset.fieldStatus).toBe(expected);
          const glyph = status!.getBoundingClientRect();
          expect(box.right - glyph.right).toBe(40);
          expect(glyph.width).toBe(16);
          expect(Math.abs(glyph.top + glyph.height / 2 - (box.top + box.height / 2))).toBeLessThan(1);
          expect(getComputedStyle(status!).color).toBe(expected === 'invalid' ? want.criticalText : want.successText);
          expect(getComputedStyle(input).paddingRight).toBe('64px');
        } else {
          expect(status).toBeNull();
          expect(getComputedStyle(input).paddingRight).toBe('40px');
        }
        expect(getComputedStyle(input).boxShadow).toContain(
          expected === 'invalid'
            ? insetStroke(want.critical, 2)
            : expected === 'valid'
              ? insetStroke(want.successBorder, 1)
              : 'disabled' in props
                ? ''
                : insetStroke(want.field, 1),
        );
      }

      const boxes = [...canvasElement.querySelectorAll<HTMLElement>('[data-strength]')];
      expect(boxes).toHaveLength(LEVELS.length);
      boxes.forEach((box, i) => {
        const { strength, on } = LEVELS[i];
        expect(box.dataset.strength).toBe(strength);
        const style = getComputedStyle(box);
        expect(style.backgroundColor).toBe(want.box);
        expect(style.borderRadius).toBe('12px');
        expect(style.paddingTop).toBe('12px');
        expect(style.paddingLeft).toBe('16px');
        const colour = { none: want.off, weak: want.critical, medium: want.warningBorder, strong: want.successBorder }[
          strength
        ];
        const segments = [...box.querySelectorAll<HTMLElement>('[data-segment]')];
        expect(segments).toHaveLength(5);
        segments.forEach((segment, j) => {
          expect(segment.getBoundingClientRect().height).toBe(6);
          expect(getComputedStyle(segment).backgroundColor).toBe(j < on ? colour : want.off);
        });
        const label = box.querySelector<HTMLElement>('[data-strength-label]')!;
        expect(label.textContent).toBe(
          { none: 'Strength', weak: 'Weak', medium: 'Medium', strong: 'Strong' }[strength],
        );
        expect(getComputedStyle(label).color).toBe(
          { none: want.secondary, weak: want.criticalText, medium: want.warningText, strong: want.successText }[
            strength
          ],
        );
        expect(getComputedStyle(label).fontSize).toBe('12px');
        // Each rule: green with a filled check when met, text.secondary with an empty circle when not.
        for (const rule of box.querySelectorAll<HTMLElement>('[data-rule]')) {
          expect(getComputedStyle(rule).color).toBe(rule.dataset.met ? want.successText : want.secondary);
          expect(rule.querySelector('svg')!.getBoundingClientRect().width).toBe(16);
        }
        // 416px wide or more: the rules in two columns; narrower (the test browser is 414 wide), one.
        const list = box.querySelector('ul')!;
        expect(getComputedStyle(list).gridTemplateColumns.split(' ')).toHaveLength(
          box.getBoundingClientRect().width >= 416 ? 2 : 1,
        );
      });
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/** PasswordStrength on its own in a flex row (or a grid) still takes the width it's given. */
export const StrengthInAFlexRow: Story = {
  decorators: width('w-md'),
  render: () => (
    <div className="flex items-start gap-4">
      <PasswordStrength value="Budget2026" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-strength]')!;
    await expect(box.getBoundingClientRect().width).toBe(box.parentElement!.getBoundingClientRect().width);
    const list = box.querySelector('ul')!;
    await waitFor(() => expect(getComputedStyle(list).gridTemplateColumns.split(' ')).toHaveLength(2));
  },
};

/** On a phone the rules stack in one column. */
export const Phone: Story = {
  render: () => <NewPasswordField defaultValue="Budget2026" />,
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  // Chromatic doesn't read the viewport global: it snapshots at this width instead (and so does test:static).
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector('[data-strength] ul')!;
    await waitFor(() => expect(getComputedStyle(list).gridTemplateColumns.split(' ')).toHaveLength(1));
  },
};
