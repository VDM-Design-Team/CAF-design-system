import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../button';
import { CodeInput } from './CodeInput';
import { CodeInputField } from './CodeInputField';

const meta = {
  title: 'Components/CodeInput',
  component: CodeInput,
  parameters: {
    docs: {
      description: {
        component:
          'A one-time code in separate boxes, from the new CAF design (Dec 2026): the partner portal’s “Enter ' +
          'your code” step. One native input (`inputMode="numeric"`, `autoComplete="one-time-code"`) lies ' +
          'invisible over the boxes, so typing, pasting the whole code and the phone’s code suggestion all work; ' +
          'only digits are kept, up to `length` (default 6). The box the next digit goes in shows the focus ring ' +
          'and a caret. `aria-invalid` (or an `error` on CodeInputField) rings every box in red; `disabled` is ' +
          'the locked look for a code that expired or was tried too often. `onComplete` fires when the last ' +
          'digit goes in.',
      },
    },
  },
  args: { 'aria-label': 'Sign-in code', onValueChange: fn(), onComplete: fn() },
  decorators: [
    (Story) => (
      <div className="w-sm max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CodeInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const boxes = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-box]')];
const shown = (root: HTMLElement) =>
  boxes(root)
    .map((b) => b.textContent)
    .join('');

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

/** Type the code: each digit fills the next box, and `onComplete` fires with the whole code. */
export const Playground: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox', { name: 'Sign-in code' });
    await expect(input).toHaveAttribute('inputmode', 'numeric');
    await expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    await expect(boxes(canvasElement)).toHaveLength(6);
    await userEvent.click(input);
    await userEvent.keyboard('48291');
    await expect(shown(canvasElement)).toBe('48291');
    await expect(args.onComplete).not.toHaveBeenCalled();
    await userEvent.keyboard('3');
    await expect(input).toHaveValue('482913');
    await expect(args.onValueChange).toHaveBeenLastCalledWith('482913');
    await expect(args.onComplete).toHaveBeenCalledTimes(1);
    await expect(args.onComplete).toHaveBeenCalledWith('482913');
    // A seventh digit is ignored; Backspace takes the last one off.
    await userEvent.keyboard('7');
    await expect(input).toHaveValue('482913');
    await userEvent.keyboard('{Backspace}');
    await expect(shown(canvasElement)).toBe('48291');
  },
};

/** Pasting the whole code from the email fills every box; spaces and dashes are dropped. */
export const Paste: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox', { name: 'Sign-in code' });
    await userEvent.click(input);
    await userEvent.paste('482 913');
    await expect(input).toHaveValue('482913');
    await expect(shown(canvasElement)).toBe('482913');
    await expect(args.onComplete).toHaveBeenCalledWith('482913');
  },
};

/** A whole code pasted over a wrong or half-typed one replaces it, and `onComplete` fires again. */
export const PasteOverACode: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox', { name: 'Sign-in code' });
    await userEvent.click(input);
    await userEvent.keyboard('551209');
    await expect(args.onComplete).toHaveBeenLastCalledWith('551209');
    await userEvent.paste('482 913');
    await expect(input).toHaveValue('482913');
    await expect(shown(canvasElement)).toBe('482913');
    await expect(args.onComplete).toHaveBeenCalledTimes(2);
    await expect(args.onComplete).toHaveBeenLastCalledWith('482913');
    // Half a code typed, then the whole code pasted.
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    await expect(input).toHaveValue('48');
    await userEvent.paste('482913');
    await expect(input).toHaveValue('482913');
    // Part of a code pasted still goes in after the digits there.
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}');
    await userEvent.paste('91');
    await expect(input).toHaveValue('48291');
  },
};

/** Only digits go in. */
export const DigitsOnly: Story = {
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox', { name: 'Sign-in code' });
    await userEvent.click(input);
    await userEvent.keyboard('4a-8 b2');
    await expect(input).toHaveValue('482');
    await expect(shown(canvasElement)).toBe('482');
  },
};

/** `length` sets the number of boxes: here four. */
export const FourDigits: Story = {
  args: { length: 4, defaultValue: '12' },
  play: async ({ canvas, canvasElement }) => {
    await expect(boxes(canvasElement)).toHaveLength(4);
    const input = canvas.getByRole('textbox', { name: 'Sign-in code' });
    await userEvent.click(input);
    await userEvent.keyboard('345');
    await expect(input).toHaveValue('1234');
  },
};

/** CodeInputField: the label names it and the helper describes it. */
export const Field: Story = {
  render: (args) => (
    <CodeInputField
      {...args}
      aria-label={undefined}
      label="Sign-in code"
      helper="You can paste the whole code. It expires 10 minutes after we send it."
    />
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('Sign-in code');
    await expect(input).toHaveAccessibleDescription(
      'You can paste the whole code. It expires 10 minutes after we send it.',
    );
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  },
};

/** An `error` takes the helper's place, and every box takes the critical ring. */
export const WithError: Story = {
  name: 'Error',
  render: (args) => (
    <CodeInputField
      {...args}
      aria-label={undefined}
      label="Sign-in code"
      defaultValue="551209"
      error="That code isn’t right or has expired. Request a new one."
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByLabelText('Sign-in code');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('That code isn’t right or has expired. Request a new one.');
    await expect(canvasElement.querySelector('[data-invalid]')).not.toBeNull();
  },
};

/** Locked (`disabled`): the code expired or was tried too often. Nothing can be typed. */
export const Locked: Story = {
  args: { defaultValue: '482913', disabled: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Sign-in code' });
    await expect(input).toBeDisabled();
    await userEvent.type(input, '1');
    await expect(input).toHaveValue('482913');
  },
};

/** In a card that is itself a Tailwind `group`, focus on another control leaves the boxes unfocused. */
export const InAGroupCard: Story = {
  args: { defaultValue: '482' },
  render: (args) => (
    <div className="group flex flex-col gap-4">
      <CodeInput {...args} />
      <Button variant="outlined">Resend code</Button>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const field = tokenColour('stroke-field');
    const caret = () => getComputedStyle(canvasElement.querySelector('[data-caret]')!).display;
    await userEvent.click(canvas.getByRole('textbox', { name: 'Sign-in code' }));
    await expect(caret()).toBe('block');
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Resend code' })).toHaveFocus();
    await expect(caret()).toBe('none');
    const active = canvasElement.querySelector<HTMLElement>('[data-active]')!;
    await waitFor(() => expect(getComputedStyle(active).boxShadow).toContain(`${field} 0px 0px 0px 1px inset`));
  },
};

/** In a form, `name` submits the code. */
export const SubmitsWithForm: Story = {
  args: { name: 'code', defaultValue: '482913' },
  render: (args) => {
    const [sent, setSent] = useState('');
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get('code')));
        }}
      >
        <CodeInput {...args} />
        <Button type="submit">Sign in</Button>
        <output>{sent && `Sent: ${sent}`}</output>
      </form>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Sent: 482913');
  },
};

/* The sign-in step: the right code is 482913; any other full code is wrong. */
function SignInDemo() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  if (done) return <p role="status">You’re signed in.</p>;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length < 6) setError('Enter all 6 digits of your code.');
        else if (code !== '482913') {
          setError('That code isn’t right or has expired. Request a new one.');
          setCode('');
        } else setDone(true);
      }}
    >
      <CodeInputField
        label="Sign-in code"
        helper="You can paste the whole code. It expires 10 minutes after we send it."
        error={error || undefined}
        value={code}
        onValueChange={(next) => {
          setCode(next);
          if (error) setError('');
        }}
      />
      <Button type="submit" block>
        Sign in
      </Button>
    </form>
  );
}

/** The partner portal's sign-in step: a short or wrong code shows the error; the right one signs in. */
export const SignIn: Story = {
  render: () => <SignInDemo />,
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('Sign-in code');
    const signIn = canvas.getByRole('button', { name: 'Sign in' });
    await userEvent.click(input);
    await userEvent.keyboard('482');
    await userEvent.click(signIn);
    await expect(input).toHaveAccessibleDescription('Enter all 6 digits of your code.');
    await userEvent.click(input);
    await userEvent.keyboard('000');
    await expect(input).toHaveAccessibleDescription(
      'You can paste the whole code. It expires 10 minutes after we send it.',
    );
    await userEvent.click(signIn);
    await expect(input).toHaveAccessibleDescription('That code isn’t right or has expired. Request a new one.');
    await expect(input).toHaveValue('');
    await userEvent.click(input);
    await userEvent.paste('482913');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('You’re signed in.');
  },
};

/* ── Every state, in Light and Dark ──────────────────────────────────────
   Each box's fill, ring and digits against their tokens, and where the focus
   ring and caret sit. Focus is forced with the pseudo-states addon (focus
   within the wrapper) and checked in afterEach. */

const STATES = [
  { state: 'Empty', props: {} },
  { state: 'Partly filled', props: { defaultValue: '482' } },
  { state: 'Focus, empty', props: {}, focus: true },
  { state: 'Focus, partly filled', props: { defaultValue: '482' }, focus: true },
  { state: 'Focus, full', props: { defaultValue: '482913' }, focus: true },
  { state: 'Error', props: { defaultValue: '551209', 'aria-invalid': true } },
  { state: 'Locked', props: { defaultValue: '482913', disabled: true, 'aria-invalid': true } },
] as const;

const FORCED_FOCUS = { focusWithin: ['.group\\/code:has(> [data-focus])'] };

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex w-fit flex-col gap-4 rounded-12 bg-surface-elevated p-4">
      {STATES.map(({ state, props, ...rest }) => (
        <div key={state} className="flex w-sm flex-col gap-2" data-state={state}>
          <span className="text-caption-md-medium text-text-secondary">{state}</span>
          <CodeInput aria-label={state} {...props} data-focus={'focus' in rest || undefined} />
        </div>
      ))}
    </div>
  ),
  decorators: [(Story) => <Story />],
  // The forced focus is also set as a story global: otherwise the addon keeps the
  // last story's pseudo global for the first render and only swaps it in after a
  // re-render, which a slow runner can check before (and see no focus).
  globals: { theme, pseudo: FORCED_FOCUS },
  parameters: {
    controls: { disable: true },
    pseudo: { rootSelector: 'body', ...FORCED_FOCUS },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on STORY_RENDERED.
  afterEach: async ({ canvasElement }) => {
    const want = {
      fill: tokenColour('surface-elevated-secondary'),
      field: tokenColour('stroke-field'),
      focused: tokenColour('stroke-focused'),
      critical: tokenColour('accent-critical-outline-border-default'),
      primary: tokenColour('text-primary'),
      subtle: tokenColour('text-subtle'),
      disabledFill: tokenColour('neutral-tonal-surface-disabled'),
      disabledBorder: tokenColour('neutral-outline-border-disabled'),
    };
    const ring = (colour: string, width: number) => `${colour} 0px 0px 0px ${width}px inset`;
    await waitFor(
      () => {
        for (const { state, props, ...rest } of STATES) {
          const cell = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const wrapper = cell.querySelector<HTMLElement>('.group\\/code')!;
          expect(getComputedStyle(wrapper).columnGap).toBe('8px');
          const value = 'defaultValue' in props ? props.defaultValue : '';
          const focused = 'focus' in rest;
          const active = Math.min(value.length, 5);
          boxes(cell).forEach((b, i) => {
            const style = getComputedStyle(b);
            expect(b.getBoundingClientRect().height).toBe(48);
            expect(style.borderRadius).toBe('8px');
            expect(style.fontSize).toBe('24px');
            expect(style.fontWeight).toBe('600');
            expect(style.fontVariantNumeric).toBe('tabular-nums');
            expect(b.textContent).toBe(value[i] ?? '');
            const ringWant =
              state === 'Locked'
                ? ring(want.disabledBorder, 1)
                : state === 'Error'
                  ? ring(want.critical, 2)
                  : focused && i === active
                    ? ring(want.focused, 2)
                    : ring(want.field, 1);
            expect(style.boxShadow).toContain(ringWant);
            expect(style.backgroundColor).toBe(state === 'Locked' ? want.disabledFill : want.fill);
            expect(style.color).toBe(state === 'Locked' ? want.subtle : want.primary);
            // The caret: in the next empty box, only while focused.
            const caret = b.querySelector<HTMLElement>('[data-caret]');
            const caretShown = !!caret && getComputedStyle(caret).display !== 'none';
            expect(caretShown).toBe(focused && i === value.length);
            if (caretShown) {
              expect(caret!.getBoundingClientRect().height).toBe(24);
              expect(getComputedStyle(caret!).backgroundColor).toBe(want.focused);
            }
          });
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
