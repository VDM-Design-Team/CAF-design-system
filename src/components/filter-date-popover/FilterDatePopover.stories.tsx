import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { FilterPopover } from '../filter-popover';
import type { DateRange } from '../range-calendar';
import { FilterDatePopover, FILTER_DATE_PRESETS } from './FilterDatePopover';

const nov = (day: number) => new Date(2026, 10, day);
const TODAY = nov(23);
const WEEK: DateRange = { start: nov(9), end: nov(16) };

const meta = {
  title: 'Components/FilterDatePopover',
  component: FilterDatePopover,
  parameters: {
    // Dates aren't editable as controls: Storybook's date control sends a number.
    controls: { exclude: ['value', 'defaultValue', 'today'] },
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, the Costs filter row): FilterPopover for dates (Period, Created). A ' +
          'FilterChip opens a range calendar. There is no Apply: a preset, or the second day picked, sets the filter ' +
          'and closes the panel. Clear in the footer clears it at once and leaves the panel open. Escape keeps the ' +
          'filter as it was. The chip’s × clears it without opening the panel.',
      },
    },
  },
  args: { label: 'Period', title: 'Cost period overlaps', today: TODAY, onValueChange: fn(), onOpenChange: fn() },
  decorators: [
    (Story) => (
      // Room for the panel under the chip.
      <div className="pb-128">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FilterDatePopover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two days, in either order, set the filter: the panel closes and focus goes back to the chip. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Period' }));
    await expect(canvas.getByRole('dialog', { name: 'Period filter' })).toBeVisible();
    // Nothing applied: focus starts on today.
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Monday 23 November 2026' })).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Monday 16 November 2026' }));
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Monday 9 November 2026' }));
    await expect(args.onValueChange).toHaveBeenCalledWith(WEEK);
    await expect(canvas.queryByRole('dialog')).toBeNull();
    const chip = canvas.getByRole('button', { name: 'Period: Nov 9 – 16, 2026' });
    await waitFor(() => expect(chip).toHaveFocus());
  },
};

/** A preset sets the filter at once. Months, quarters and the year are whole, past today too. */
export const Presets: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Period' }));
    await userEvent.click(canvas.getByRole('button', { name: 'This quarter' }));
    await expect(args.onValueChange).toHaveBeenLastCalledWith({
      start: new Date(2026, 9, 1),
      end: new Date(2026, 11, 31),
    });
    await expect(canvas.queryByRole('dialog')).toBeNull();

    // Reopened, the preset that matches is pressed.
    await userEvent.click(canvas.getByRole('button', { name: 'Period: Oct 1 – Dec 31, 2026' }));
    await expect(canvas.getByRole('button', { name: 'This quarter' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Escape}');

    const from = (today: Date) =>
      Object.fromEntries(
        FILTER_DATE_PRESETS.map(({ label, range }) => {
          const { start, end } = range(today);
          return [label, [start, end].map((d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`).join(' ')];
        }),
      );
    await expect(from(TODAY)).toEqual({
      Today: '2026-11-23 2026-11-23',
      Yesterday: '2026-11-22 2026-11-22',
      'Last 7 days': '2026-11-17 2026-11-23',
      'Last 30 days': '2026-10-25 2026-11-23',
      'This month': '2026-11-1 2026-11-30',
      'Last month': '2026-10-1 2026-10-31',
      'Next month': '2026-12-1 2026-12-31',
      'This quarter': '2026-10-1 2026-12-31',
      'Last quarter': '2026-7-1 2026-9-30',
      'This year': '2026-1-1 2026-12-31',
    });
    // Across a year's end, from the last day of a long month.
    await expect(from(new Date(2027, 0, 31))).toMatchObject({
      'Last month': '2026-12-1 2026-12-31',
      'Next month': '2027-2-1 2027-2-28',
      'Last quarter': '2026-10-1 2026-12-31',
    });
  },
};

/** Clear clears the filter at once and leaves the panel open, to pick another range. */
export const ClearInThePanel: Story = {
  args: { defaultValue: WEEK },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Period: Nov 9 – 16, 2026' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Monday 9 November 2026' })).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(args.onValueChange).toHaveBeenCalledWith(null);
    await expect(canvas.getByRole('dialog', { name: 'Period filter' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Period' })).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText('No dates picked')).toBeVisible();
    // Nothing left to clear: no second call.
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(args.onValueChange).toHaveBeenCalledTimes(1);
  },
};

/** Escape closes the panel, drops a half-picked range and leaves the filter as it was. */
export const EscapeKeepsTheFilter: Story = {
  args: { defaultValue: WEEK },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Period: Nov 9 – 16, 2026' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Friday 20 November 2026' }));
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Period: Nov 9 – 16, 2026' })).toHaveFocus());
  },
};

/** The chip’s × clears the filter without opening the panel. */
export const ClearFromTheChip: Story = {
  args: { defaultValue: WEEK },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear period filter' }));
    await expect(args.onValueChange).toHaveBeenCalledWith(null);
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Period' })).toHaveFocus();
  },
};

function Row() {
  const [currency, setCurrency] = React.useState<string | null>('EUR');
  const [period, setPeriod] = React.useState<DateRange | null>(null);
  const [created, setCreated] = React.useState<DateRange | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      <FilterPopover label="Currency" options={['USD', 'EUR', 'GBP']} value={currency} onValueChange={setCurrency} />
      <FilterDatePopover
        label="Period"
        title="Cost period overlaps"
        today={TODAY}
        value={period}
        onValueChange={setPeriod}
      />
      <FilterDatePopover
        label="Created"
        title="Submitted between"
        today={TODAY}
        value={created}
        onValueChange={setCreated}
      />
    </div>
  );
}

/** The Costs filter row: the parent keeps each filter. Opening one closes the other. */
export const FilterRow: Story = {
  render: () => <Row />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Period' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Created' }));
    await expect(canvas.getAllByRole('dialog')).toHaveLength(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Last 7 days' }));
    await expect(canvas.getByRole('button', { name: 'Created: Nov 17 – 23, 2026' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Period' })).toBeInTheDocument();
  },
};

/** On a phone the presets wrap above the month, and the panel stays inside the screen wherever its chip is. */
export const Mobile: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true }, chromatic: { viewports: [320] } },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  render: () => (
    <div className="p-4">
      <Row />
    </div>
  ),
  play: async ({ canvas }) => {
    // Switching stories in Storybook resizes the canvas while the next story already runs: wait for its width.
    await waitFor(() => expect(window.matchMedia('(max-width: 639px)').matches).toBe(true));
    for (const name of ['Period', 'Created']) {
      await userEvent.click(canvas.getByRole('button', { name }));
      const panel = canvas.getByRole('dialog', { name: `${name} filter` });
      await waitFor(() => {
        const box = panel.getBoundingClientRect();
        expect(box.width).toBe(304);
        // 304 on a screen of 320: 8 at each side.
        expect(box.left).toBeCloseTo(8, 0);
        expect(document.documentElement.clientWidth - box.right).toBeCloseTo(8, 0);
      });
    }
    await expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
  },
};

/** With its chip low on a phone's screen, opening shows the panel from its heading, not from the day in focus. */
export const MobileLowOnThePage: Story = {
  ...Mobile,
  render: () => (
    <div className="p-4 pt-64 pb-128">
      <Row />
    </div>
  ),
  play: async ({ canvas }) => {
    await waitFor(() => expect(window.matchMedia('(max-width: 639px)').matches).toBe(true));
    await userEvent.click(canvas.getByRole('button', { name: 'Period' }));
    const panel = canvas.getByRole('dialog', { name: 'Period filter' });
    await expect(panel).toHaveAccessibleDescription('Cost period overlaps');
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    // Two frames: the scroll, then Popover placing the panel again after it.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await waitFor(() => expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(-1));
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

const states = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover anything.
    <div className="pointer-events-none flex items-start gap-4">
      <div data-state="Nothing applied, Clear hover" className="w-md">
        <FilterDatePopover label="Created" title="Submitted between" today={TODAY} defaultOpen />
      </div>
      <div data-state="Applied" className="w-md">
        <FilterDatePopover
          label="Period"
          title="Cost period overlaps"
          today={TODAY}
          defaultValue={{ start: nov(17), end: TODAY }}
          defaultOpen
        />
      </div>
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: {
      rootSelector: 'body',
      hover: [
        '[data-state="Nothing applied, Clear hover"] [role="dialog"] > [role="group"] > :last-child > :last-child button',
      ],
    },
  },
  // The theme is set on <html>, so a Dark story would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const want = {
      subtle: tokenColour('text-subtle'),
      elevated: tokenColour('surface-elevated'),
      brand: tokenColour('action-secondary-content-default'),
      hover: tokenColour('action-secondary-surface-hover'),
      pressed: tokenColour('action-secondary-surface-selected'),
    };
    await waitFor(
      () => {
        for (const cell of canvasElement.querySelectorAll<HTMLElement>('[data-state]')) {
          const panel = cell.querySelector<HTMLElement>('[role="dialog"]')!;
          const p = getComputedStyle(panel);
          // One surface: the popover's. 12 padding, a 128 presets column, 12 apart, a 280 month.
          expect(panel.getBoundingClientRect().width).toBe(444);
          expect(p.borderTopLeftRadius).toBe('12px');
          expect(p.paddingTop).toBe('12px');
          expect(p.backgroundColor).toBe(want.elevated);
          const calendar = panel.querySelector<HTMLElement>(':scope > [role="group"]')!;
          expect(getComputedStyle(calendar).boxShadow).toBe('none');
          expect(getComputedStyle(calendar).paddingTop).toBe('0px');
          // The heading: 12/700, upper case, text.subtle.
          const heading = getComputedStyle(panel.querySelector('p')!);
          expect(heading.fontSize).toBe('12px');
          expect(heading.fontWeight).toBe('700');
          expect(heading.textTransform).toBe('uppercase');
          expect(heading.color).toBe(want.subtle);
          // Clear, in the brand colour, tinted on hover.
          const clear = Array.from(panel.querySelectorAll('button')).find((b) => b.textContent === 'Clear')!;
          expect(getComputedStyle(clear).color).toBe(want.brand);
          expect(getComputedStyle(clear).backgroundColor).toBe(
            cell.dataset.state === 'Applied' ? 'rgba(0, 0, 0, 0)' : want.hover,
          );
          // The preset that matches the range is pressed.
          const pressed = Array.from(panel.querySelectorAll('[aria-pressed="true"]'));
          expect(pressed.map((b) => b.textContent)).toEqual(cell.dataset.state === 'Applied' ? ['Last 7 days'] : []);
          for (const b of pressed) expect(getComputedStyle(b).backgroundColor).toBe(want.pressed);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = states('light');
export const StatesDark = states('dark');
