import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { TabItem } from '../tab-item';
import { UnderlineTabs } from './UnderlineTabs';

const SECTIONS = [
  { value: 'details', label: 'Details' },
  { value: 'breakdown', label: 'Breakdown', count: 2 },
  { value: 'invoices', label: 'Invoices', count: 1 },
  { value: 'activity', label: 'Activity' },
];

const meta = {
  title: 'Components/UnderlineTabs',
  component: UnderlineTabs,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, cost detail): tabs whose selected tab has a brand underline. A ' +
          'TabItem’s `count` adds a number after its label. For status filters above a list, use FilterTabs.',
      },
    },
  },
  args: { 'aria-label': 'Cost sections', onSelectedChange: fn(), children: null },
  render: function Render(args) {
    const [section, setSection] = React.useState('details');
    return (
      <div className="flex flex-col">
        <UnderlineTabs
          {...args}
          selected={section}
          onSelectedChange={(value) => {
            setSection(value);
            args.onSelectedChange?.(value);
          }}
        >
          {SECTIONS.map((s) => (
            <TabItem key={s.value} value={s.value} id={`tab-${s.value}`} aria-controls="cost-panel" count={s.count}>
              {s.label}
            </TabItem>
          ))}
        </UnderlineTabs>
        <div
          id="cost-panel"
          role="tabpanel"
          aria-labelledby={`tab-${section}`}
          className="pt-6 text-body-sm-regular text-text-secondary"
        >
          {SECTIONS.find((s) => s.value === section)?.label} of cost #1042
        </div>
      </div>
    );
  },
} satisfies Meta<typeof UnderlineTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Cost detail's tabs: clicking one selects it and shows its panel. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('tablist', { name: 'Cost sections' })).toBeInTheDocument();
    await expect(canvas.getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true');
    // The count is part of the tab's name.
    await userEvent.click(canvas.getByRole('tab', { name: 'Breakdown 2' }));
    await expect(canvas.getByRole('tab', { name: 'Breakdown 2' })).toHaveAttribute('aria-selected', 'true');
    await expect(args.onSelectedChange).toHaveBeenCalledWith('breakdown');
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Breakdown of cost #1042');
  },
};

/** ← / → move and select (wrapping), Home / End go to the ends; only the selected tab is in the tab order. */
export const Keyboard: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('tab', { name: 'Details' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Home}');
    await expect(canvas.getByRole('tab', { name: 'Details' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'Breakdown 2' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tab', { name: 'Invoices 1' })).toHaveAttribute('tabindex', '-1');
  },
};

/** In a narrow space the row scrolls sideways instead of wrapping. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist');
    await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    const first = canvas.getByRole('tab', { name: 'Details' }).getBoundingClientRect();
    const last = canvas.getByRole('tab', { name: 'Activity' }).getBoundingClientRect();
    await expect(last.top).toBe(first.top);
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

const STATES = ['Selected', 'Rest', 'Hover', 'Focus'] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a tab.
    <div className="pointer-events-none">
      <UnderlineTabs aria-label="States" defaultSelected="Selected">
        {STATES.map((state, i) => (
          <TabItem key={state} value={state} data-state={state} count={i % 2 === 0 ? 12 : undefined}>
            {state}
          </TabItem>
        ))}
      </UnderlineTabs>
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
    const countText = tokenColour('neutral-tonal-content-default');
    const ring = tokenColour('stroke-focused');
    await waitFor(
      () => {
        const list = canvasElement.querySelector<HTMLElement>('[role="tablist"]')!;
        expect(getComputedStyle(list).borderBottomColor).toBe(line);
        expect(getComputedStyle(list).borderBottomWidth).toBe('1px');
        for (const state of STATES) {
          const tab = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const s = getComputedStyle(tab);
          const after = getComputedStyle(tab, '::after');
          // 44 high, 12px sides, Label/sm-semibold.
          expect(tab.getBoundingClientRect().height).toBe(44);
          expect(s.paddingLeft).toBe('12px');
          expect(s.fontSize).toBe('14px');
          expect(s.fontWeight).toBe('600');
          if (state === 'Selected') {
            expect(s.color).toBe(brandText);
            expect(after.backgroundColor).toBe(bar);
            expect(after.height).toBe('2px');
          } else {
            expect(s.color).toBe(state === 'Hover' ? primary : subtle);
            expect(after.backgroundColor).toBe('rgba(0, 0, 0, 0)');
          }
          if (state === 'Focus') {
            expect(s.outlineStyle).toBe('solid');
            expect(s.outlineColor).toBe(ring);
          } else expect(s.outlineStyle).toBe('none');
          // The count: a 20px neutral.tonal pill, Caption/md-bold, 6px after the label.
          const count = tab.querySelector('span');
          if (count) {
            const c = getComputedStyle(count);
            expect(count.getBoundingClientRect().height).toBe(20);
            expect(c.backgroundColor).toBe(countFill);
            expect(c.color).toBe(countText);
            expect(c.fontSize).toBe('12px');
            expect(c.fontWeight).toBe('700');
          }
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
