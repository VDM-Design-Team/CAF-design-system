import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { FilterChip } from './FilterChip';

const meta = {
  title: 'Components/FilterChip',
  component: FilterChip,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, “Filter chip”): one filter above a list. Without a `value` it is the ' +
          'dashed “add filter” pill; with one it shows “Label: value” in the brand tint and a clear (×) button. ' +
          'Open your popover from `onClick`.',
      },
    },
  },
  args: { label: 'Payment method', onClick: fn(), onClear: fn() },
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No value: the add-filter pill. It is one button, named by its label. */
export const Empty: Story = {
  play: async ({ args, canvas }) => {
    const chip = canvas.getByRole('button', { name: 'Payment method' });
    await userEvent.click(chip);
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(canvas.queryByRole('button', { name: /Clear/ })).toBeNull();
  },
};

/** Applied: “Payment method: SEPA” and a clear button. */
export const Applied: Story = {
  args: { value: 'SEPA', 'aria-haspopup': 'dialog', 'aria-expanded': false },
  play: async ({ args, canvas }) => {
    const chip = canvas.getByRole('button', { name: 'Payment method: SEPA' });
    await expect(chip).toHaveAttribute('aria-haspopup', 'dialog');
    await userEvent.click(canvas.getByRole('button', { name: 'Clear payment method filter' }));
    await expect(args.onClear).toHaveBeenCalledOnce();
    await expect(chip).toHaveFocus();
  },
};

/** A filter row, as above Costs: clearing a chip turns it back into the add pill, and focus stays on it. */
export const FilterRow: Story = {
  render: function Render() {
    const [method, setMethod] = React.useState<string | undefined>('SEPA');
    const [currency, setCurrency] = React.useState<string | undefined>();
    return (
      <div className="flex flex-wrap gap-2">
        <FilterChip
          label="Payment method"
          value={method}
          onClick={() => setMethod('SEPA')}
          onClear={() => setMethod(undefined)}
        />
        <FilterChip label="Currency" value={currency} onClick={() => setCurrency('EUR')} onClear={() => setCurrency(undefined)} />
        <FilterChip label="Period" />
        <FilterChip label="Created" value="Oct 1 – Oct 31, 2026" />
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear payment method filter' }));
    const method = canvas.getByRole('button', { name: 'Payment method' });
    await expect(method).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Currency' }));
    await expect(canvas.getByRole('button', { name: 'Currency: EUR' })).toBeInTheDocument();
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
  { state: 'Empty' },
  { state: 'Empty hover', pseudo: 'hover' },
  { state: 'Applied', value: 'SEPA' },
  { state: 'Clear hover', value: 'EUR', pseudo: 'clear-hover' },
  { state: 'Clear focus', value: 'Oct 2026', pseudo: 'clear-focus' },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a chip.
    <div className="pointer-events-none flex flex-col items-start gap-3">
      {STATES.map((cell) => (
        <div key={cell.state} data-state={cell.state}>
          <FilterChip
            label={cell.state}
            value={'value' in cell ? cell.value : undefined}
            clearLabel={`Clear, ${cell.state}`}
            className={'pseudo' in cell && cell.pseudo === 'hover' ? 'pseudo-hover-target' : undefined}
          />
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: {
      rootSelector: 'body',
      hover: ['.pseudo-hover-target', '[aria-label="Clear, Clear hover"]'],
      focusVisible: ['[aria-label="Clear, Clear focus"]'],
    },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const field = tokenColour('stroke-field');
    const elevated = tokenColour('surface-elevated');
    const tint = tokenColour('surface-brand-faint');
    const tintLine = tokenColour('stroke-brand-medium');
    const brandText = tokenColour('text-brand-strong');
    const primary = tokenColour('text-primary');
    const clearHover = tokenColour('surface-brand-subtle');
    const ring = tokenColour('stroke-focused');
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const cell = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const pill = cell.firstElementChild as HTMLElement;
          const p = getComputedStyle(pill);
          expect(pill.getBoundingClientRect().height).toBe(40);
          const [chip, clear] = Array.from(pill.querySelectorAll('button'));
          expect(getComputedStyle(chip).fontSize).toBe('14px');
          if (state.startsWith('Empty')) {
            // The add pill: dashed stroke.field, a 16px add icon, text.primary; hover goes solid on surface.elevated.
            expect(clear).toBeUndefined();
            expect(chip.querySelector('svg')!.getBoundingClientRect().width).toBe(16);
            expect(p.borderTopColor).toBe(field);
            expect(getComputedStyle(chip).color).toBe(primary);
            const hovered = state === 'Empty hover';
            expect(p.borderTopStyle).toBe(hovered ? 'solid' : 'dashed');
            expect(p.backgroundColor).toBe(hovered ? elevated : 'rgba(0, 0, 0, 0)');
            continue;
          }
          // Applied: the brand tint, the label in text.brand.strong, the value bold in text.primary.
          expect(p.borderTopStyle).toBe('solid');
          expect(p.borderTopColor).toBe(tintLine);
          expect(p.backgroundColor).toBe(tint);
          const [key, value] = Array.from(chip.querySelectorAll('span > span')) as HTMLElement[];
          expect(getComputedStyle(key).color).toBe(brandText);
          expect(getComputedStyle(value).color).toBe(primary);
          expect(getComputedStyle(value).fontWeight).toBe('700');
          // The clear button: 32 round, 4px from the end, a 16px ×.
          const box = clear.getBoundingClientRect();
          expect(box.width).toBe(32);
          expect(box.height).toBe(32);
          expect(Math.round(pill.getBoundingClientRect().right - box.right)).toBe(5); // 4px margin + the 1px border
          expect(clear.querySelector('svg')!.getBoundingClientRect().width).toBe(16);
          const c = getComputedStyle(clear);
          expect(c.color).toBe(brandText);
          expect(c.backgroundColor).toBe(state === 'Clear hover' ? clearHover : 'rgba(0, 0, 0, 0)');
          if (state === 'Clear focus') {
            expect(c.outlineStyle).toBe('solid');
            expect(c.outlineColor).toBe(ring);
          } else expect(c.outlineStyle).toBe('none');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
