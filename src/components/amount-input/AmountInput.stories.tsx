import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { AmountInput } from './AmountInput';

const meta = {
  title: 'Components/AmountInput',
  component: AmountInput,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, “Amount”): a TextInput with the currency code before the number, in tabular ' +
          'figures, with the decimal keypad on phones. The value is the text as typed; format and parse it in the form. ' +
          'Screen readers hear the currency as the input’s description. AmountField puts a label, helper and error round it.',
      },
    },
  },
  args: { 'aria-label': 'Amount you received', currency: 'EUR', placeholder: '0.00', onChange: fn() },
  argTypes: {
    currency: { control: 'inline-radio', options: ['EUR', 'USD', 'GBP', 'CHF'] },
    disabled: { control: 'boolean' },
    'aria-invalid': { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AmountInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Typing an amount; the currency is the input's description, and phones get the decimal keypad. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Amount you received' });
    await expect(input).toHaveAccessibleDescription('EUR');
    await expect(input).toHaveAttribute('inputmode', 'decimal');
    await userEvent.type(input, '1,450.00');
    await expect(input).toHaveValue('1,450.00');
    await expect(args.onChange).toHaveBeenCalled();
  },
};

/** Another currency, and a description of your own: both are read. */
export const WithDescription: Story = {
  args: { currency: 'USD', defaultValue: '980.00', 'aria-describedby': 'amount-note' },
  render: (args) => (
    <div className="flex flex-col gap-2">
      <AmountInput {...args} />
      <p id="amount-note" className="text-body-sm-regular text-text-subtle">
        Paid by ACH.
      </p>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Amount you received' })).toHaveAccessibleDescription(
      'USD Paid by ACH.',
    );
  },
};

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

/* ── Every state, in Light and Dark ───────────────────────────────────── */

const STATES = [
  { state: 'Empty', props: {} },
  { state: 'Filled', props: { defaultValue: '1,450.00' } },
  { state: 'Focus', props: { defaultValue: '1,450.00' } },
  { state: 'Error', props: { defaultValue: '14,500.00', 'aria-invalid': true } },
  { state: 'Disabled', props: { defaultValue: '1,450.00', disabled: true } },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-col gap-4">
      {STATES.map(({ state, props }) => (
        <div key={state} className="flex flex-col gap-2" data-state={state}>
          <span className="text-caption-md-medium text-text-secondary">{state}</span>
          <AmountInput
            {...props}
            currency="EUR"
            placeholder="0.00"
            aria-label={`Amount, ${state}`}
            data-pseudo={state === 'Focus' ? 'focus' : undefined}
          />
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: { rootSelector: 'body', focus: ['[data-pseudo="focus"]'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced Focus on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const subtle = tokenColour('text-subtle');
    const disabled = tokenColour('text-disabled');
    const focused = tokenColour('stroke-focused');
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const cell = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const input = cell.querySelector('input')!;
          const currency = input.previousElementSibling as HTMLElement;
          const field = input.getBoundingClientRect();
          const code = currency.getBoundingClientRect();
          // TextInput's box; the number starts 48px in, in tabular figures.
          expect(field.height).toBe(40);
          const style = getComputedStyle(input);
          expect(style.paddingLeft).toBe('48px');
          expect(style.fontVariantNumeric).toBe('tabular-nums');
          // The code: 12px from the edge, centred, 14/600, ending before the number.
          expect(currency).toHaveTextContent('EUR');
          expect(code.left - field.left).toBe(12);
          expect(Math.abs(code.top + code.height / 2 - (field.top + field.height / 2))).toBeLessThanOrEqual(0.5);
          expect(code.right).toBeLessThan(field.left + 48);
          const codeStyle = getComputedStyle(currency);
          expect(codeStyle.fontSize).toBe('14px');
          expect(codeStyle.fontWeight).toBe('600');
          expect(codeStyle.color).toBe(state === 'Disabled' ? disabled : subtle);
          if (state === 'Focus') expect(style.boxShadow).toContain(`${focused} 0px 0px 0px 2px inset`);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
