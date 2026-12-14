import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { DatePickerDay } from './DatePickerDay';

const meta = {
  title: 'Components/DatePickerDay',
  component: DatePickerDay,
  parameters: {
    docs: {
      description: {
        component:
          'One day in a calendar, 40 wide and 36 high, radius 8, restyled to the new CAF design (Dec 2026). ' +
          'Today is `today` (semibold, a 1px `stroke.focused` ring, `aria-current="date"`), Selected is ' +
          '`selected` (the `action.primary` fill, semibold; with `today`, the Today Mark), In Range is `inRange` (the brand tint, ' +
          'square), `rangeStart` / `rangeEnd` square a selected end’s inner side, Unavailable is `unavailable` ' +
          '(outside min / max: `aria-disabled`, `text.disabled`), Outside Month is `outsideMonth` (inactive, so ' +
          '`disabled`). Hover is the brand tint. Use it through Calendar or RangeCalendar.',
      },
    },
  },
  args: { children: '12', onClick: fn() },
} satisfies Meta<typeof DatePickerDay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: '12' }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

/* ── Every state, in Light and Dark ────────────────────────────────────────
   Each day on the calendar's surface, checked against its tokens: the label
   colour and weight, the fill, Today's ring and the corners. */

const R8 = '8px';
const STATES = [
  { state: 'Default', props: {}, bound: { text: 'text-primary', fill: null, ring: null, weight: '400', radius: [R8, R8] } },
  {
    state: 'Today',
    props: { today: true },
    bound: { text: 'text-primary', fill: null, ring: 'stroke-focused', weight: '600', radius: [R8, R8] },
  },
  {
    state: 'Selected',
    props: { selected: true },
    bound: {
      text: 'action-primary-content-default',
      fill: 'action-primary-surface-default',
      ring: null,
      weight: '600',
      radius: [R8, R8],
    },
  },
  {
    state: 'Today + Selected',
    props: { today: true, selected: true },
    bound: {
      text: 'action-primary-content-default',
      fill: 'action-primary-surface-default',
      ring: null,
      weight: '600',
      radius: [R8, R8],
    },
  },
  {
    state: 'Range start',
    props: { selected: true, rangeStart: true },
    bound: {
      text: 'action-primary-content-default',
      fill: 'action-primary-surface-default',
      ring: null,
      weight: '600',
      radius: [R8, '0px'],
    },
  },
  {
    state: 'In Range',
    props: { inRange: true },
    bound: { text: 'text-primary', fill: 'action-secondary-surface-selected', ring: null, weight: '400', radius: ['0px', '0px'] },
  },
  {
    state: 'Today, in range',
    props: { today: true, inRange: true },
    bound: {
      text: 'text-primary',
      fill: 'action-secondary-surface-selected',
      ring: 'stroke-focused',
      weight: '600',
      radius: ['0px', '0px'],
    },
  },
  {
    state: 'Range end',
    props: { selected: true, rangeEnd: true },
    bound: {
      text: 'action-primary-content-default',
      fill: 'action-primary-surface-default',
      ring: null,
      weight: '600',
      radius: ['0px', R8],
    },
  },
  {
    state: 'Unavailable',
    props: { unavailable: true },
    bound: { text: 'text-disabled', fill: null, ring: null, weight: '400', radius: [R8, R8] },
  },
  {
    state: 'Outside Month',
    props: { outsideMonth: true },
    bound: { text: 'text-disabled', fill: null, ring: null, weight: '400', radius: [R8, R8] },
  },
] as const;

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

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex w-fit items-end gap-4 rounded-16 bg-surface-elevated p-4">
      {STATES.map(({ state, props }) => (
        <div key={state} className="flex flex-col items-center gap-2">
          <span className="text-caption-md-medium text-text-secondary">{state}</span>
          <DatePickerDay {...props} data-state={state}>
            12
          </DatePickerDay>
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = STATES.map(({ state, bound }) => ({
      state,
      text: tokenColour(bound.text),
      fill: bound.fill ? tokenColour(bound.fill) : 'rgba(0, 0, 0, 0)',
      ring: bound.ring ? `${tokenColour(bound.ring)} 0px 0px 0px 1px inset` : null,
      weight: bound.weight,
      radius: bound.radius,
    }));
    await waitFor(() => {
      for (const { state, text, fill, ring, weight, radius } of want) {
        const day = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
        const style = getComputedStyle(day);
        expect(style.color).toBe(text);
        expect(style.backgroundColor).toBe(fill);
        expect(style.fontWeight).toBe(weight);
        expect(style.fontVariantNumeric).toBe('tabular-nums');
        if (ring) expect(style.boxShadow).toContain(ring);
        else expect(style.boxShadow).not.toContain('inset');
        // [left corners, right corners]
        expect([style.borderTopLeftRadius, style.borderTopRightRadius]).toEqual(radius);
        expect([style.borderBottomLeftRadius, style.borderBottomRightRadius]).toEqual(radius);
        const box = day.getBoundingClientRect();
        expect([box.width, box.height]).toEqual([40, 36]);
      }
    });
    const at = (state: string) => canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
    await expect(at('Today')).toHaveAttribute('aria-current', 'date');
    await expect(at('Today + Selected')).toHaveAttribute('aria-current', 'date');
    // The Today Mark: a 1px ring inset 2px, radius 4, in action.primary.content.default; only on Today + Selected.
    const mark = getComputedStyle(at('Today + Selected'), '::before');
    await expect([mark.position, mark.top, mark.left, mark.borderTopWidth, mark.borderRadius]).toEqual(['absolute', '2px', '2px', '1px', '4px']);
    await expect(mark.borderTopColor).toBe(tokenColour('action-primary-content-default'));
    await expect(getComputedStyle(at('Selected'), '::before').content).toBe('none');
    await expect(at('Outside Month')).toBeDisabled();
    await expect(at('Unavailable')).toBeEnabled();
    await expect(at('Unavailable')).toHaveAttribute('aria-disabled', 'true');
    await expect(at('Default')).toBeEnabled();
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/* Hover on an available day is the brand tint; an unavailable day keeps no fill. */
export const Hover: Story = {
  render: () => (
    <div className="flex w-fit gap-4 rounded-16 bg-surface-elevated p-4">
      <DatePickerDay data-state="Default" data-pseudo="hover" className="transition-none">
        12
      </DatePickerDay>
      <DatePickerDay unavailable data-state="Unavailable" data-pseudo="hover" className="transition-none">
        13
      </DatePickerDay>
    </div>
  ),
  parameters: { controls: { disable: true }, pseudo: { rootSelector: 'body', hover: ['[data-pseudo="hover"]'] } },
  afterEach: async ({ canvasElement }) => {
    const tint = tokenColour('action-secondary-surface-hover');
    await waitFor(() => {
      const at = (s: string) => getComputedStyle(canvasElement.querySelector<HTMLElement>(`[data-state="${s}"]`)!);
      expect(at('Default').backgroundColor).toBe(tint);
      expect(at('Unavailable').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });
  },
};
