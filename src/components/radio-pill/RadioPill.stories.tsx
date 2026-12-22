import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { RadioPill } from './RadioPill';

const meta = {
  title: 'Components/RadioPill',
  component: RadioPill,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, **Radio buttons**, `.method`): one choice as a pill, for 2 to 6 short ' +
          'options in a row. Use it through `RadioGroup variant="pill"`, which adds the label, helper and error. It ' +
          'is a `<label>` around a hidden native radio, so the keyboard, the form value and the name are the ' +
          'browser’s. Chip’s look at 44px: the chosen pill fills with the inverted neutral.',
      },
    },
  },
  args: { label: 'SEPA', name: 'method', value: 'sepa', onChange: fn() },
} satisfies Meta<typeof RadioPill>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A token's computed colour in the current theme. Measure before waitFor, never inside it. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** A click on the pill chooses it: the label names the radio. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const radio = canvas.getByRole('radio', { name: 'SEPA' });
    await expect(radio).not.toBeChecked();
    await userEvent.click(canvas.getByText('SEPA'));
    await expect(radio).toBeChecked();
    await expect(args.onChange).toHaveBeenCalled();
  },
};

const METHODS = ['Wire transfer', 'YourSafe', 'SEPA', 'ACH', 'Credit card'];

/** The hidden radio still takes keyboard focus; the ring goes round the pill. */
export const Keyboard: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {METHODS.map((m) => (
        <RadioPill key={m} name="method" value={m} label={m} defaultChecked={m === 'SEPA'} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const focused = tokenColour('stroke-focused');
    await userEvent.tab();
    const sepa = canvas.getByRole('radio', { name: 'SEPA' });
    await expect(sepa).toHaveFocus();
    await waitFor(() => {
      const style = getComputedStyle(sepa.closest('label')!);
      expect(style.outlineStyle).toBe('solid');
      expect(style.outlineColor).toBe(focused);
      expect(style.outlineOffset).toBe('2px');
    });
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'ACH' })).toBeChecked();
  },
};

/* ── Every state, in Light and Dark ───────────────────────────────────── */

const STATES = [
  { state: 'Default', props: {} },
  { state: 'Hover', props: {} },
  { state: 'Checked', props: { defaultChecked: true } },
  { state: 'Error', props: { 'aria-invalid': true } },
  { state: 'Disabled', props: { disabled: true } },
  { state: 'Disabled checked', props: { disabled: true, defaultChecked: true } },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-wrap gap-2">
      {STATES.map(({ state, props }) => (
        <RadioPill key={state} name={state} value={state} label={state} data-state={state} {...props} />
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: { rootSelector: 'body', hover: ['label:has(> [data-state="Hover"])'] },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const c = (t: string) => tokenColour(t);
    const expected: Record<string, [border: string, fill: string, text: string]> = {
      Default: [c('neutral-outline-border-default'), c('surface-elevated'), c('text-primary')],
      Hover: [c('stroke-brand-strong'), c('surface-elevated'), c('text-primary')],
      Checked: [c('neutral-inverted-surface-default'), c('neutral-inverted-surface-default'), c('neutral-inverted-content-default')],
      Error: [c('accent-critical-outline-border-default'), c('surface-elevated'), c('text-primary')],
      Disabled: [c('neutral-outline-border-disabled'), c('neutral-tonal-surface-disabled'), c('text-disabled')],
      'Disabled checked': [
        c('neutral-filled-surface-disabled'),
        c('neutral-filled-surface-disabled'),
        c('neutral-filled-content-disabled'),
      ],
    };
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const pill = canvasElement.querySelector(`[data-state="${state}"]`)!.closest('label')!;
          const style = getComputedStyle(pill);
          const [border, fill, text] = expected[state];
          expect([state, style.borderTopColor, style.backgroundColor, style.color]).toEqual([state, border, fill, text]);
          // 44 high, a full radius, 16px each side, Label/sm-semibold.
          expect(pill.getBoundingClientRect().height).toBe(44);
          expect(style.paddingLeft).toBe('16px');
          expect(style.fontSize).toBe('14px');
          expect(style.fontWeight).toBe('600');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
