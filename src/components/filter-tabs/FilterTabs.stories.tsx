import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { FilterTab, FilterTabs } from './FilterTabs';

const STATUSES = [
  { value: 'all', label: 'All', count: 124 },
  { value: 'pending', label: 'Pending', count: 18 },
  { value: 'to-be-paid', label: 'To be paid', count: 9 },
  { value: 'paid', label: 'Paid', count: 81 },
  { value: 'rejected', label: 'Rejected', count: 12 },
  { value: 'payment-rejected', label: 'Payment rejected', count: 4 },
];

const meta = {
  title: 'Components/FilterTabs',
  component: FilterTabs,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, the status row above Costs and Disputes): pressed buttons with the ' +
          'underline look, each with a count. They filter the list below; for tabs that swap panels, use UnderlineTabs.',
      },
    },
  },
  args: { 'aria-label': 'Filter by status', onSelectedChange: fn(), children: null },
  render: (args) => (
    <FilterTabs {...args}>
      {STATUSES.map((s) => (
        <FilterTab key={s.value} value={s.value} count={s.count}>
          {s.label}
        </FilterTab>
      ))}
    </FilterTabs>
  ),
} satisfies Meta<typeof FilterTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** All is pressed at first; clicking another presses it instead. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Filter by status' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'All 124' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Pending 18' }));
    await expect(canvas.getByRole('button', { name: 'Pending 18' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('button', { name: 'All 124' })).toHaveAttribute('aria-pressed', 'false');
    await expect(args.onSelectedChange).toHaveBeenCalledWith('pending');
  },
};

/** Every tab is a button in the tab order; Enter or Space presses it. */
export const Keyboard: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Pending 18' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('button', { name: 'Pending 18' })).toHaveAttribute('aria-pressed', 'true');
  },
};

/** Controlled, as above Costs: the parent keeps the status and filters with it. */
export const Controlled: Story = {
  render: function Render(args) {
    const [status, setStatus] = React.useState('to-be-paid');
    return (
      <div className="flex flex-col gap-3">
        <FilterTabs {...args} selected={status} onSelectedChange={setStatus}>
          {STATUSES.map((s) => (
            <FilterTab key={s.value} value={s.value} count={s.count}>
              {s.label}
            </FilterTab>
          ))}
        </FilterTabs>
        <p className="text-body-sm-regular text-text-secondary" data-testid="value">
          Showing {STATUSES.find((s) => s.value === status)?.label.toLowerCase()} costs
        </p>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Payment rejected 4' }));
    await expect(canvas.getByTestId('value')).toHaveTextContent('Showing payment rejected costs');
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

const STATES = ['Pressed', 'Rest', 'Hover', 'Focus'] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a tab.
    <div className="pointer-events-none">
      <FilterTabs aria-label="States" defaultSelected="Pressed">
        {STATES.map((state, i) => (
          <FilterTab key={state} value={state} data-state={state} count={i * 7}>
            {state}
          </FilterTab>
        ))}
      </FilterTabs>
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: { rootSelector: 'body', hover: ['[data-state="Hover"]'], focusVisible: ['[data-state="Focus"]'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const line = tokenColour('stroke-subtle');
    const subtle = tokenColour('text-subtle');
    const primary = tokenColour('text-primary');
    const brandText = tokenColour('text-brand-strong');
    const bar = tokenColour('stroke-brand-strong');
    const countFill = tokenColour('neutral-tonal-surface-default');
    const ring = tokenColour('stroke-focused');
    await waitFor(
      () => {
        const group = canvasElement.querySelector<HTMLElement>('[role="group"]')!;
        expect(getComputedStyle(group).borderBottomColor).toBe(line);
        for (const state of STATES) {
          const tab = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const s = getComputedStyle(tab);
          const after = getComputedStyle(tab, '::after');
          expect(tab.getBoundingClientRect().height).toBe(44);
          expect(s.fontSize).toBe('14px');
          if (state === 'Pressed') {
            expect(tab).toHaveAttribute('aria-pressed', 'true');
            expect(s.color).toBe(brandText);
            expect(after.backgroundColor).toBe(bar);
          } else {
            expect(s.color).toBe(state === 'Hover' ? primary : subtle);
            expect(after.backgroundColor).toBe('rgba(0, 0, 0, 0)');
          }
          if (state === 'Focus') {
            expect(s.outlineStyle).toBe('solid');
            expect(s.outlineColor).toBe(ring);
          } else expect(s.outlineStyle).toBe('none');
          const count = tab.querySelector('span')!;
          expect(count.getBoundingClientRect().height).toBe(20);
          expect(getComputedStyle(count).backgroundColor).toBe(countFill);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
