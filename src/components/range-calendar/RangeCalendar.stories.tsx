import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { RangeCalendar } from './RangeCalendar';

/* The design's frame: November 2026, 9–16 November picked, today Monday 23 November. */
const NOV_9 = new Date(2026, 10, 9);
const NOV_16 = new Date(2026, 10, 16);
const NOV_23 = new Date(2026, 10, 23);

const meta = {
  title: 'Components/RangeCalendar',
  component: RangeCalendar,
  parameters: {
    // Dates aren't editable as controls: Storybook's date control sends a number.
    controls: { exclude: ['value', 'defaultValue', 'month', 'defaultMonth', 'today', 'min', 'max', 'presets'] },
    docs: {
      description: {
        component:
          'Picks a period (the Period and Created filters), restyled to the new CAF design (Dec 2026): a presets ' +
          'column (Today, Yesterday, Last 7 days, Last 30 days, This month, Last month), one month, and the range ' +
          'written out underneath (“Nov 9 – 16, 2026”). A preset sets the range at once and is pressed while it ' +
          'matches. Picking days takes two, in either order; `onChange` gets `{ start, end }`, and Escape drops a ' +
          'half-picked range. The ends are Selected, the days between the brand tint, joined to the ends. The days ' +
          'are one tab stop, with the Calendar’s keys. The panel only; FilterDateRange puts it in a Popover.',
      },
    },
  },
  args: { defaultValue: { start: NOV_9, end: NOV_16 }, today: NOV_23, onChange: fn(), onMonthChange: fn() },
} satisfies Meta<typeof RangeCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;
const day = (canvas: Canvas, name: string) => canvas.getByRole('button', { name });
const selected = (canvas: Canvas, name: string) =>
  day(canvas, name).closest('[role="gridcell"]')!.getAttribute('aria-selected');
const preset = (canvas: Canvas, name: string) => canvas.getByRole('button', { name });
const summary = (canvasElement: HTMLElement) => canvasElement.querySelector('[aria-live="polite"]:not([id])')!;

/**
 * Two days make a range, in either order. The first is shown Selected on its
 * own, and the footer asks for the last day; Escape drops it, and the last
 * range comes back.
 */
export const Playground: Story = {
  args: { defaultValue: null },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(summary(canvasElement)).toHaveTextContent('No dates picked');
    await userEvent.click(day(canvas, 'Thursday 12 November 2026'));
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(selected(canvas, 'Thursday 12 November 2026')).toBe('true');
    await expect(summary(canvasElement)).toHaveTextContent('Pick the last day');

    /* An earlier second day becomes the start. */
    await userEvent.click(day(canvas, 'Monday 9 November 2026'));
    await expect(args.onChange).toHaveBeenLastCalledWith({ start: NOV_9, end: new Date(2026, 10, 12) });
    for (const d of ['Monday 9', 'Tuesday 10', 'Wednesday 11', 'Thursday 12']) {
      await expect(selected(canvas, `${d} November 2026`)).toBe('true');
    }
    await expect(selected(canvas, 'Friday 13 November 2026')).toBe('false');
    await expect(summary(canvasElement)).toHaveTextContent('Nov 9 – 12, 2026');

    /* Escape drops a half-picked range. */
    await userEvent.click(day(canvas, 'Friday 20 November 2026'));
    await userEvent.keyboard('{Escape}');
    await expect(selected(canvas, 'Friday 20 November 2026')).toBe('false');
    await expect(selected(canvas, 'Monday 9 November 2026')).toBe('true');
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

/**
 * A preset sets the range at once, counted from `today`, shows its month and
 * is pressed while the range matches it. "Last month" is the whole of
 * October; "This month" runs from the 1st to today.
 */
export const Presets: Story = {
  args: { defaultValue: null },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByRole('group', { name: 'Presets' })).toBeInTheDocument();
    for (const name of ['Today', 'Yesterday', 'Last 7 days', 'Last 30 days', 'This month', 'Last month']) {
      await expect(preset(canvas, name)).toHaveAttribute('aria-pressed', 'false');
    }

    await userEvent.click(preset(canvas, 'Last 7 days'));
    await expect(args.onChange).toHaveBeenLastCalledWith({ start: new Date(2026, 10, 17), end: NOV_23 });
    await expect(preset(canvas, 'Last 7 days')).toHaveAttribute('aria-pressed', 'true');
    await expect(summary(canvasElement)).toHaveTextContent('Nov 17 – 23, 2026');

    await userEvent.click(preset(canvas, 'Last month'));
    await expect(args.onChange).toHaveBeenLastCalledWith({ start: new Date(2026, 9, 1), end: new Date(2026, 9, 31) });
    await expect(canvas.getByRole('grid', { name: 'October 2026' })).toBeInTheDocument();
    await expect(preset(canvas, 'Last 7 days')).toHaveAttribute('aria-pressed', 'false');
    await expect(preset(canvas, 'Last month')).toHaveAttribute('aria-pressed', 'true');
    await expect(summary(canvasElement)).toHaveTextContent('Oct 1 – 31, 2026');

    await userEvent.click(preset(canvas, 'Last 30 days'));
    await expect(summary(canvasElement)).toHaveTextContent('Oct 25 – Nov 23, 2026');
    await expect(canvas.getByRole('grid', { name: 'November 2026' })).toBeInTheDocument();

    await userEvent.click(preset(canvas, 'Yesterday'));
    await expect(summary(canvasElement)).toHaveTextContent('Nov 22, 2026');
  },
};

/** A preset that reaches outside `min` / `max` is disabled. */
export const PresetsOutsideMinMax: Story = {
  args: { defaultValue: null, min: new Date(2026, 10, 1) },
  play: async ({ canvas }) => {
    await expect(preset(canvas, 'Last month')).toBeDisabled();
    await expect(preset(canvas, 'Last 30 days')).toBeDisabled();
    await expect(preset(canvas, 'Last 7 days')).toBeEnabled();
    await expect(day(canvas, 'Saturday 31 October 2026')).toBeDisabled();
  },
};

/* ── The design's frame, in Light and Dark ──────────────────────────────── */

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
/* The box-shadow that utility classes compose to (see Calendar's stories). */
function utilityShadow(className: string) {
  const probe = document.createElement('div');
  probe.className = className;
  document.body.append(probe);
  const value = getComputedStyle(probe).boxShadow;
  probe.remove();
  return value;
}

const frame = (theme: 'light' | 'dark'): Story => ({
  name: `November 2026 — ${theme === 'light' ? 'Light' : 'Dark'}`,
  args: { defaultValue: { start: new Date(2026, 10, 17), end: NOV_23 } },
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark story would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvas, canvasElement }) => {
    const want = {
      panel: tokenColour('surface-elevated'),
      shadow: utilityShadow('shadow-elevation-3 inset-ring inset-ring-stroke-subtle'),
      primary: tokenColour('text-primary'),
      line: tokenColour('stroke-subtle'),
      selectedFill: tokenColour('action-primary-surface-default'),
      selectedText: tokenColour('action-primary-content-default'),
      tint: tokenColour('action-secondary-surface-selected'),
      brand: tokenColour('action-secondary-content-selected'),
    };
    const panel = canvasElement.querySelector<HTMLElement>('[role="group"]')!;
    const presets = canvas.getByRole('group', { name: 'Presets' });
    const pressed = preset(canvas, 'Last 7 days');
    const plainPreset = preset(canvas, 'Today');
    const [start, end] = [day(canvas, 'Tuesday 17 November 2026'), day(canvas, 'Monday 23 November 2026')];
    const between = [day(canvas, 'Wednesday 18 November 2026'), day(canvas, 'Sunday 22 November 2026')];
    await waitFor(() => {
      const p = getComputedStyle(panel);
      expect(p.backgroundColor).toBe(want.panel);
      expect(p.boxShadow).toBe(want.shadow);
      expect(p.borderRadius).toBe('16px');
      expect(p.padding).toBe('12px');
      const col = getComputedStyle(presets);
      expect(col.borderRightColor).toBe(want.line);
      expect(col.borderRightWidth).toBe('1px');
      expect(getComputedStyle(pressed).backgroundColor).toBe(want.tint);
      expect(getComputedStyle(pressed).color).toBe(want.brand);
      expect(getComputedStyle(plainPreset).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(getComputedStyle(plainPreset).color).toBe(want.primary);
      for (const d of [start, end]) {
        expect(getComputedStyle(d).backgroundColor).toBe(want.selectedFill);
        expect(getComputedStyle(d).color).toBe(want.selectedText);
      }
      // The ends join the tint: square on their inner side.
      expect(getComputedStyle(start).borderTopRightRadius).toBe('0px');
      expect(getComputedStyle(start).borderTopLeftRadius).toBe('8px');
      expect(getComputedStyle(end).borderTopLeftRadius).toBe('0px');
      for (const d of between) {
        expect(getComputedStyle(d).backgroundColor).toBe(want.tint);
        expect(getComputedStyle(d).color).toBe(want.primary);
        expect(getComputedStyle(d).borderRadius).toBe('0px');
      }
    });

    /* 12 padding, a 128 presets column (its line and 12 padding inside), 12 apart, a 280 month: 444 wide. */
    await expect(panel.getBoundingClientRect().width).toBe(444);
    await expect(pressed.getBoundingClientRect().height).toBe(32);
    await expect(between[0].getBoundingClientRect().left - start.getBoundingClientRect().right).toBe(0);
    await expect(summary(canvasElement)).toHaveTextContent('Nov 17 – 23, 2026');
    await expect(end).toHaveAttribute('aria-current', 'date');
  },
});

export const NovemberLight = frame('light');
export const NovemberDark = frame('dark');

/** With `onClear`, the footer has a Clear button: it drops the range, or a half-picked one. */
export const WithClear: Story = {
  args: { onClear: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    const clear = canvas.getByRole('button', { name: 'Clear' });
    await userEvent.click(day(canvas, 'Friday 20 November 2026'));
    await expect(summary(canvasElement)).toHaveTextContent('Pick the last day');
    await userEvent.click(clear);
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    await expect(summary(canvasElement)).toHaveTextContent('No dates picked');
    await expect(canvasElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
    await expect(clear.getBoundingClientRect().height).toBe(32);
  },
};

/* ── On a phone ────────────────────────────────────────────────────────── */

/* Switching stories in Storybook resizes the canvas while the next story already runs: wait for its width. */
const phoneCanvas = () => waitFor(() => expect(window.matchMedia('(max-width: 639px)').matches).toBe(true));

/** Below 640px the presets wrap above the month, and the calendar is 304 wide. */
export const Mobile: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true }, chromatic: { viewports: [320] } },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvas, canvasElement }) => {
    await phoneCanvas();
    const panel = canvasElement.querySelector<HTMLElement>('[role="group"]')!;
    const presets = canvas.getByRole('group', { name: 'Presets' });
    await expect(panel.getBoundingClientRect().width).toBe(304);
    await expect(presets.getBoundingClientRect().width).toBe(280);
    await expect(getComputedStyle(presets).borderRightWidth).toBe('0px');
    await expect(getComputedStyle(presets).borderBottomWidth).toBe('1px');
    await expect(canvas.getByRole('grid').getBoundingClientRect().top).toBeGreaterThan(
      presets.getBoundingClientRect().bottom,
    );
  },
};

/* ── Keyboard ──────────────────────────────────────────────────────────── */

/**
 * The presets are buttons in the tab order, then ‹ and ›, then the days as
 * one tab stop, on the range's start. Page Up / Page Down page the month.
 * Enter picks, twice.
 */
export const Keyboard: Story = {
  parameters: { controls: { disable: true } },
  play: async ({ args, canvas, canvasElement }) => {
    const focusIs = (name: string) => waitFor(() => expect(day(canvas, name)).toHaveFocus());

    await expect(canvasElement.querySelectorAll('[role="gridcell"] button[tabindex="0"]')).toHaveLength(1);
    await expect(day(canvas, 'Monday 9 November 2026')).toHaveAttribute('tabindex', '0');
    /* Six presets, ‹, ›, then the days. */
    for (let i = 0; i < 9; i++) await userEvent.tab();
    await focusIs('Monday 9 November 2026');

    await userEvent.keyboard('{PageDown}');
    await focusIs('Wednesday 9 December 2026');
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1));
    await userEvent.keyboard('{PageUp}{Home}');
    await focusIs('Monday 9 November 2026');

    /* Enter picks the start, the arrows move, Space picks the end. */
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await focusIs('Wednesday 11 November 2026');
    await userEvent.keyboard('[Space]');
    await expect(args.onChange).toHaveBeenCalledWith({ start: NOV_9, end: new Date(2026, 10, 11) });
    await expect(selected(canvas, 'Tuesday 10 November 2026')).toBe('true');
  },
};

/** ‹ and › page the month, by one. */
export const PagingWithTheButtons: Story = {
  parameters: { controls: { disable: true } },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next month' }));
    await expect(canvas.getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1));
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }));
    await expect(canvas.getByRole('grid', { name: 'October 2026' })).toBeInTheDocument();
  },
};
