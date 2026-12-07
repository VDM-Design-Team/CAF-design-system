import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { FilterPopover } from './FilterPopover';

const METHODS = ['Wire transfer', 'YourSafe', 'SEPA', 'ACH', 'Credit card'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'RON', 'HUF', 'PHP'];

const meta = {
  title: 'Components/FilterPopover',
  component: FilterPopover,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, the Costs filter row): a FilterChip that opens a single choice. Pick a ' +
          'radio, then Apply sets the filter; Clear empties the choice until Apply; Escape keeps the filter as it was. ' +
          'The chip’s × clears the filter at once.',
      },
    },
  },
  args: { label: 'Payment method', options: METHODS, onValueChange: fn(), onOpenChange: fn() },
  decorators: [
    (Story) => (
      // Room for the panel under the chip.
      <div className="pb-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FilterPopover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The add-filter pill opens the choice; Apply sets it, closes the panel and puts focus back on the chip. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Payment method' }));
    const panel = canvas.getByRole('dialog', { name: 'Payment method filter' });
    await expect(panel).toBeVisible();
    // Focus starts on the first radio when nothing is applied.
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Wire transfer' })).toHaveFocus());
    await userEvent.click(canvas.getByRole('radio', { name: 'SEPA' }));
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(args.onValueChange).toHaveBeenCalledWith('SEPA');
    await expect(canvas.queryByRole('dialog')).toBeNull();
    const chip = canvas.getByRole('button', { name: 'Payment method: SEPA' });
    await waitFor(() => expect(chip).toHaveFocus());
  },
};

/** Applied: the panel opens on the applied choice. Escape closes it and leaves the filter as it was. */
export const EscapeKeepsTheFilter: Story = {
  args: { defaultValue: 'ACH' },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Payment method: ACH' }));
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'ACH' })).toHaveFocus());
    await userEvent.click(canvas.getByRole('radio', { name: 'YourSafe' }));
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(args.onValueChange).not.toHaveBeenCalled();
    // Reopened, the panel starts from the applied choice again.
    await userEvent.click(canvas.getByRole('button', { name: 'Payment method: ACH' }));
    await expect(canvas.getByRole('radio', { name: 'ACH' })).toBeChecked();
  },
};

/** Clear empties the choice; Apply then removes the filter and the chip turns back into the add pill. */
export const ClearThenApply: Story = {
  args: { defaultValue: 'SEPA' },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Payment method: SEPA' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(canvas.getByRole('radio', { name: 'SEPA' })).not.toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(args.onValueChange).toHaveBeenCalledWith(null);
    await expect(canvas.getByRole('button', { name: 'Payment method' })).toBeInTheDocument();
  },
};

/** The chip’s × clears the applied filter without opening the panel. */
export const ClearFromTheChip: Story = {
  args: { defaultValue: 'SEPA' },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear payment method filter' }));
    await expect(args.onValueChange).toHaveBeenCalledWith(null);
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Payment method' })).toHaveFocus();
  },
};

/** A filter row, as above Costs: the parent keeps each choice. */
export const FilterRow: Story = {
  render: function Render() {
    const [method, setMethod] = React.useState<string | null>('SEPA');
    const [currency, setCurrency] = React.useState<string | null>(null);
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <FilterPopover label="Payment method" options={METHODS} value={method} onValueChange={setMethod} />
          <FilterPopover label="Currency" options={CURRENCIES} value={currency} onValueChange={setCurrency} />
        </div>
        <p className="text-body-sm-regular text-text-secondary" data-testid="summary">
          {[method, currency].filter(Boolean).join(', ') || 'No filters'}
        </p>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Currency' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'EUR' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(canvas.getByTestId('summary')).toHaveTextContent('SEPA, EUR');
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

/* ── The open panel, in Light and Dark ────────────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a row.
    <div className="pointer-events-none flex flex-wrap items-start gap-64">
      <div data-state="Nothing applied, row hover">
        <FilterPopover label="Payment method" options={METHODS} defaultOpen />
      </div>
      <div data-state="Applied">
        <FilterPopover label="Currency" options={CURRENCIES.slice(0, 4)} defaultValue="EUR" defaultOpen />
      </div>
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: { rootSelector: 'body', hover: ['[data-state="Nothing applied, row hover"] label:nth-of-type(3)'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const subtle = tokenColour('text-subtle');
    const tint = tokenColour('surface-brand-faint');
    const divider = tokenColour('stroke-subtle');
    const elevated = tokenColour('surface-elevated');
    await waitFor(
      () => {
        for (const cell of canvasElement.querySelectorAll<HTMLElement>('[data-state]')) {
          const panel = cell.querySelector<HTMLElement>('[role="dialog"]')!;
          const p = getComputedStyle(panel);
          // The panel: 256 wide, radius 12, 12px padding, surface.elevated.
          expect(panel.getBoundingClientRect().width).toBe(256);
          expect(p.borderTopLeftRadius).toBe('12px');
          expect(p.paddingTop).toBe('12px');
          expect(p.backgroundColor).toBe(elevated);
          // The heading: 12/700, upper case, text.subtle.
          const legend = getComputedStyle(panel.querySelector('legend')!);
          expect(legend.fontSize).toBe('12px');
          expect(legend.fontWeight).toBe('700');
          expect(legend.textTransform).toBe('uppercase');
          expect(legend.color).toBe(subtle);
          // Rows: 36 high, radius 8; only the hovered one is tinted.
          const rows = Array.from(panel.querySelectorAll('label'));
          rows.forEach((row, i) => {
            expect(row.getBoundingClientRect().height).toBe(36);
            const hovered = cell.dataset.state === 'Nothing applied, row hover' && i === 2;
            expect(getComputedStyle(row).backgroundColor).toBe(hovered ? tint : 'rgba(0, 0, 0, 0)');
          });
          // The footer: a stroke.subtle divider, then Clear and Apply, 32 high, 6px apart.
          const footer = panel.lastElementChild as HTMLElement;
          expect(getComputedStyle(footer).borderTopColor).toBe(divider);
          const [clear, apply] = Array.from(footer.querySelectorAll('button'));
          expect(clear.getBoundingClientRect().height).toBe(32);
          expect(apply.getBoundingClientRect().left - clear.getBoundingClientRect().right).toBe(6);
          // The applied choice is checked when the panel opens.
          const checked = panel.querySelector<HTMLInputElement>('input:checked');
          expect(checked?.value ?? null).toBe(cell.dataset.state === 'Applied' ? 'EUR' : null);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
