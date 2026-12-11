import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { RadioCard } from './RadioCard';

const meta = {
  title: 'Components/RadioCard',
  component: RadioCard,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, **Radio buttons**, `.rcard`): one choice as a card, for options that ' +
          'each need a sentence. Use it through `RadioGroup variant="card"`, which adds the label, helper, error and ' +
          'the grid. A click anywhere on the card chooses it. `label` names the radio; `description` and `badge` ' +
          '(a Tag, such as "Suggested") describe it.',
      },
    },
  },
  args: {
    label: 'Payment details are wrong',
    description: 'The bank account or name we use is out of date.',
    badge: 'Suggested',
    name: 'reason',
    value: 'details',
    onChange: fn(),
  },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta<typeof RadioCard>;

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

/** The title names the radio; the description and the badge describe it. A click on the sentence chooses it. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const radio = canvas.getByRole('radio', { name: 'Payment details are wrong' });
    await expect(radio).toHaveAccessibleDescription('The bank account or name we use is out of date. Suggested');
    await userEvent.click(canvas.getByText('The bank account or name we use is out of date.'));
    await expect(radio).toBeChecked();
    await expect(args.onChange).toHaveBeenCalled();
  },
};

/** Without a description or a badge, the card is the title alone. */
export const TitleOnly: Story = {
  args: { label: 'Something else', description: undefined, badge: undefined },
  play: async ({ canvas }) => {
    const radio = canvas.getByRole('radio', { name: 'Something else' });
    await expect(radio).not.toHaveAttribute('aria-describedby');
  },
};

/* ── Every state, in Light and Dark ───────────────────────────────────── */

const STATES = [
  { state: 'Default', props: {} },
  { state: 'Hover', props: {} },
  { state: 'Checked', props: { defaultChecked: true } },
  { state: 'Error', props: { 'aria-invalid': true } },
  { state: 'Disabled', props: { disabled: true } },
] as const;

/* The stroke drawn inside the edge (Tailwind's inset-ring), as computed box-shadow text. */
const insetStroke = (colour: string, width: 1 | 2) => `${colour} 0px 0px 0px ${width}px inset`;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="grid w-full max-w-2xl grid-cols-2 gap-3">
      {STATES.map(({ state, props }) => (
        <RadioCard
          key={state}
          name={state}
          value={state}
          label={state}
          description="Explains the option in a sentence."
          badge={state === 'Default' ? 'Suggested' : undefined}
          data-state={state}
          {...props}
        />
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: { rootSelector: 'body', hover: ['label:has([data-state="Hover"])'] },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const c = (t: string) => tokenColour(t);
    const expected: Record<string, [stroke: string, fill: string, title: string]> = {
      Default: [insetStroke(c('neutral-outline-border-default'), 1), c('surface-elevated'), c('text-primary')],
      Hover: [insetStroke(c('stroke-brand-strong'), 1), c('surface-elevated'), c('text-primary')],
      Checked: [insetStroke(c('stroke-focused'), 2), c('surface-brand-faint'), c('text-primary')],
      Error: [insetStroke(c('accent-critical-outline-border-default'), 1), c('surface-elevated'), c('text-primary')],
      Disabled: [insetStroke(c('neutral-outline-border-disabled'), 1), c('neutral-tonal-surface-disabled'), c('text-disabled')],
    };
    const secondary = c('text-secondary');
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const card = canvasElement.querySelector(`[data-state="${state}"]`)!.closest('label')!;
          const style = getComputedStyle(card);
          const [stroke, fill, title] = expected[state];
          const input = card.querySelector('input')!;
          const titleEl = document.getElementById(input.getAttribute('aria-labelledby')!)!;
          const descEl = document.getElementById(input.getAttribute('aria-describedby')!.split(' ')[0])!;
          expect([state, style.boxShadow.includes(stroke), style.backgroundColor]).toEqual([state, true, fill]);
          expect(getComputedStyle(titleEl).color).toBe(title);
          expect(getComputedStyle(titleEl).fontWeight).toBe('600');
          if (state !== 'Disabled') expect(getComputedStyle(descEl).color).toBe(secondary);
          // Radius 12, 16px across and 12px down; the radio 12px before the text.
          expect(style.borderRadius).toBe('12px');
          expect([style.paddingLeft, style.paddingTop]).toEqual(['16px', '12px']);
          const radio = input.parentElement!;
          expect(titleEl.getBoundingClientRect().left - radio.getBoundingClientRect().right).toBe(12);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/** On a narrow card the badge drops under the title instead of squeezing the text. */
export const NarrowWithBadge: Story = {
  decorators: [(Story) => <div className="w-64">{Story()}</div>],
  play: async ({ canvas }) => {
    const title = canvas.getByText('Payment details are wrong');
    const badge = canvas.getByText('Suggested');
    const description = canvas.getByText('The bank account or name we use is out of date.');
    // The description keeps the card's text width: wider than the title's line minus the badge.
    await expect(description.getBoundingClientRect().width).toBeGreaterThan(160);
    await expect(badge.getBoundingClientRect().top).toBeGreaterThanOrEqual(title.getBoundingClientRect().top);
  },
};
