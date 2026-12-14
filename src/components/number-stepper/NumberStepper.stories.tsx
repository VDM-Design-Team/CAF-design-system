import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../button';
import { NumberStepper } from './NumberStepper';

const meta = {
  title: 'Components/NumberStepper',
  component: NumberStepper,
  parameters: {
    docs: {
      description: {
        component:
          'A whole number with − and + either side, from the new CAF design (Dec 2026): Create cost’s Repeat ' +
          'schedule (“Repeat every 3 months”). A WAI-ARIA spinbutton: ↑ / ↓ step, Page Up / Page Down step by ten, ' +
          'Home / End go to `min` / `max`. Typed text is checked on blur and Enter: a number is kept within ' +
          '`min` / `max`, empty clears it, anything else goes back. − and + are disabled at `min` / `max`; they ' +
          'aren’t tab stops and keep focus where it is. `value` / `defaultValue` / `onValueChange` hold the number ' +
          '(`null` for none); `name` submits it.',
      },
    },
  },
  args: { 'aria-label': 'Repeat every', defaultValue: 3, min: 1, max: 12, onValueChange: fn() },
  decorators: [
    (Story) => (
      <div className="w-48">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NumberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;
const field = (canvas: Canvas) => canvas.getByRole('spinbutton', { name: 'Repeat every' });
const minus = (canvas: Canvas) => canvas.getByRole('button', { name: 'Decrease' });
const plus = (canvas: Canvas) => canvas.getByRole('button', { name: 'Increase' });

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

/** − and + step by one and report the new number. The field is a spinbutton with its range. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const input = field(canvas);
    await expect(input).toHaveValue('3');
    await expect(input).toHaveAttribute('aria-valuenow', '3');
    await expect(input).toHaveAttribute('aria-valuemin', '1');
    await expect(input).toHaveAttribute('aria-valuemax', '12');
    await userEvent.click(plus(canvas));
    await expect(input).toHaveValue('4');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4);
    await userEvent.click(minus(canvas));
    await userEvent.click(minus(canvas));
    await expect(input).toHaveValue('2');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2);
    // The buttons aren't tab stops.
    await expect(minus(canvas)).toHaveAttribute('tabindex', '-1');
    await expect(plus(canvas)).toHaveAttribute('tabindex', '-1');
  },
};

/** At `min`, − is disabled; at `max`, + is. A step never goes past them. */
export const MinAndMax: Story = {
  args: { defaultValue: 2 },
  play: async ({ args, canvas }) => {
    await userEvent.click(minus(canvas));
    await expect(field(canvas)).toHaveValue('1');
    await expect(minus(canvas)).toBeDisabled();
    await expect(plus(canvas)).toBeEnabled();
    field(canvas).focus();
    await userEvent.keyboard('{End}');
    await expect(field(canvas)).toHaveValue('12');
    await expect(plus(canvas)).toBeDisabled();
    await userEvent.keyboard('{ArrowUp}');
    await expect(field(canvas)).toHaveValue('12');
    await expect(args.onValueChange).toHaveBeenCalledTimes(2);
  },
};

/** In the field: ↑ / ↓ by one, Page Up / Page Down by ten (kept in range), Home / End to the ends. */
export const Keyboard: Story = {
  args: { max: 99 },
  play: async ({ canvas }) => {
    const input = field(canvas);
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await expect(input).toHaveValue('5');
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveValue('4');
    await userEvent.keyboard('{PageUp}');
    await expect(input).toHaveValue('14');
    await userEvent.keyboard('{PageDown}{PageDown}');
    await expect(input).toHaveValue('1');
    await userEvent.keyboard('{End}');
    await expect(input).toHaveValue('99');
    await userEvent.keyboard('{Home}');
    await expect(input).toHaveValue('1');
    // Tab leaves for the next control: the buttons are skipped.
    await userEvent.tab();
    await expect(input).not.toHaveFocus();
  },
};

/**
 * Typing: checked on blur and Enter. A number outside the range is brought
 * into it; empty clears it; anything else goes back to the last number.
 */
export const Typing: Story = {
  play: async ({ args, canvas }) => {
    const input = field(canvas);
    await userEvent.clear(input);
    await userEvent.type(input, '7{Enter}');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(7);
    await userEvent.clear(input);
    await userEvent.type(input, '40');
    await userEvent.tab();
    await expect(input).toHaveValue('12');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(12);
    await userEvent.clear(input);
    await userEvent.type(input, 'abc');
    await userEvent.tab();
    await expect(input).toHaveValue('12');
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(input).toHaveValue('');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null);
    await expect(input).not.toHaveAttribute('aria-valuenow');
    // From none, + starts at min.
    await userEvent.click(plus(canvas));
    await expect(input).toHaveValue('1');
  },
};

/** Controlled: `value` from outside shows as it is; a step goes to `onValueChange`. */
export const Controlled: Story = {
  render: function Render(args) {
    const [value, setValue] = useState<number | null>(6);
    return (
      <div className="flex flex-col items-start gap-3">
        <NumberStepper
          {...args}
          value={value}
          onValueChange={(next) => {
            args.onValueChange?.(next);
            setValue(next);
          }}
        />
        <Button variant="outlined" onClick={() => setValue(1)}>
          Reset
        </Button>
      </div>
    );
  },
  play: async ({ args, canvas }) => {
    await expect(field(canvas)).toHaveValue('6');
    await userEvent.click(plus(canvas));
    await expect(field(canvas)).toHaveValue('7');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(field(canvas)).toHaveValue('1');
    await expect(minus(canvas)).toBeDisabled();
    await expect(args.onValueChange).toHaveBeenCalledTimes(1);
  },
};

/** Disabled: the field and both buttons. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toBeDisabled();
    await expect(minus(canvas)).toBeDisabled();
    await expect(plus(canvas)).toBeDisabled();
  },
};

/** Read-only: the number can be focused and read, but no key or button changes it. */
export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ args, canvas }) => {
    const input = field(canvas);
    await expect(minus(canvas)).toBeDisabled();
    await expect(plus(canvas)).toBeDisabled();
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{PageDown}{Home}{End}');
    await expect(input).toHaveValue('3');
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
};

/** With a `name`, a form submits the number as text. */
export const SubmitsWithForm: Story = {
  render: function Render(args) {
    const [submitted, setSubmitted] = useState<string | null>(null);
    return (
      <form
        className="flex flex-col items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(String(new FormData(event.currentTarget).get('every')));
        }}
      >
        <NumberStepper {...args} name="every" />
        <Button type="submit">Save</Button>
        <p role="status">{submitted === null ? '' : `Submitted: ${submitted}`}</p>
      </form>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(plus(canvas));
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Submitted: 4');
  },
};

/* ── Every state, in Light and Dark ──────────────────────────────────────
   The field's ring and the buttons' fill, text and border, against their
   tokens. Hover (on +) and Focus are forced with the pseudo-states addon and
   checked in afterEach. */

const STATES = [
  { state: 'Default', props: { defaultValue: 3 } },
  { state: 'Empty', props: { defaultValue: null } },
  { state: 'Hover', props: { defaultValue: 3 } },
  { state: 'Focus', props: { defaultValue: 3 } },
  { state: 'At min', props: { defaultValue: 1 } },
  { state: 'Error', props: { defaultValue: 3, 'aria-invalid': true } },
  { state: 'Disabled', props: { defaultValue: 3, disabled: true } },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex w-fit flex-col gap-4 rounded-12 bg-surface-elevated p-4">
      {STATES.map(({ state, props }) => (
        <div key={state} className="flex w-48 flex-col gap-2" data-state={state}>
          <span className="text-caption-md-medium text-text-secondary">{state}</span>
          <NumberStepper
            aria-label={state}
            min={1}
            max={12}
            {...props}
            data-pseudo={state === 'Focus' ? 'focus' : undefined}
          />
        </div>
      ))}
    </div>
  ),
  decorators: [(Story) => <Story />],
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-state="Hover"] button[aria-label="Increase"]'],
      focus: ['[data-pseudo="focus"]'],
    },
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
      tint: tokenColour('action-secondary-surface-hover'),
      primary: tokenColour('text-primary'),
      subtle: tokenColour('text-subtle'),
      disabledFill: tokenColour('neutral-tonal-surface-disabled'),
      disabledText: tokenColour('text-disabled'),
      disabledBorder: tokenColour('neutral-outline-border-disabled'),
    };
    const ring = (colour: string, width: number) => `${colour} 0px 0px 0px ${width}px inset`;
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const cell = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const input = cell.querySelector<HTMLInputElement>('input')!;
          const [dec, inc] = cell.querySelectorAll<HTMLButtonElement>('button');
          const box = (dec.parentElement as HTMLElement).getBoundingClientRect();
          expect(box.height).toBe(40);
          expect(dec.getBoundingClientRect().width).toBe(44);
          expect(inc.getBoundingClientRect().width).toBe(44);
          const style = getComputedStyle(input);
          expect(style.textAlign).toBe('center');
          expect(style.fontVariantNumeric).toBe('tabular-nums');
          expect(style.borderRadius).toBe('0px');
          expect(getComputedStyle(dec).borderTopLeftRadius).toBe('8px');
          expect(getComputedStyle(inc).borderTopRightRadius).toBe('8px');
          const ringWant =
            state === 'Focus'
              ? ring(want.focused, 2)
              : state === 'Error'
                ? ring(want.critical, 2)
                : state === 'Disabled'
                  ? ring(want.disabledBorder, 1)
                  : ring(want.field, 1);
          expect(style.boxShadow).toContain(ringWant);
          for (const button of [dec, inc]) {
            const b = getComputedStyle(button);
            const off = button.disabled;
            const hovered = state === 'Hover' && button === inc;
            expect(b.backgroundColor).toBe(off ? want.disabledFill : hovered ? want.tint : want.fill);
            expect(b.color).toBe(off ? want.disabledText : want.primary);
            expect(b.borderTopColor).toBe(state === 'Disabled' ? want.disabledBorder : want.field);
          }
        }
      },
      { timeout: 3000 },
    );
    const at = (state: string) => canvasElement.querySelector(`[data-state="${state}"]`)!;
    await expect(at('At min').querySelector('button[aria-label="Decrease"]')).toBeDisabled();
    await expect(at('Default').querySelector('button[aria-label="Decrease"]')).toBeEnabled();
    await expect(at('Empty').querySelector('input')).toHaveValue('');
    await expect(getComputedStyle(at('Empty').querySelector('input')!).color).toBe(tokenColour('text-primary'));
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
