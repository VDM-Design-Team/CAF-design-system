import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Icon } from '../icon';
import { PaginationItem } from './PaginationItem';

const meta = {
  title: 'Components/PaginationItem',
  component: PaginationItem,
  parameters: {
    docs: {
      description: {
        component:
          'One control in the pager, from the new CAF design: a page number, or Previous / Next (`nav`, with a ' +
          'border). 36 high (44 on a touch screen), radius 8, 14px semibold; the brand tint on hover. `selected` is ' +
          'the current page (`aria-current="page"`, the primary fill); `disabled` is Previous on the first page. Use ' +
          'it through Pagination, which also draws the … gap.',
      },
    },
  },
  args: { children: '2', 'aria-label': 'Page 2', onClick: fn() },
} satisfies Meta<typeof PaginationItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Page 2' }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

/* ── Every state, in Light and Dark ────────────────────────────────────────
   A page number at rest and on hover, the current page, and Previous at rest,
   on hover and disabled, each checked against its tokens. Hover is forced
   with storybook-addon-pseudo-states and checked in afterEach. */

const STATES = [
  { state: 'Default', label: '2', name: 'Page 2', props: {}, text: 'text-primary', fill: null, ring: null },
  { state: 'Hover', label: '3', name: 'Page 3', props: {}, text: 'text-primary', fill: 'action-secondary-surface-hover', ring: null },
  { state: 'Selected', label: '1', name: 'Page 1', props: { selected: true }, text: 'action-primary-content-default', fill: 'action-primary-surface-default', ring: null },
  { state: 'Nav', label: 'Next', name: 'Next page', props: { nav: true }, text: 'text-primary', fill: null, ring: 'stroke-default' },
  { state: 'Nav hover', label: 'Next', name: 'Next page, hovered', props: { nav: true }, text: 'text-primary', fill: 'action-secondary-surface-hover', ring: 'stroke-default' },
  { state: 'Nav disabled', label: 'Previous', name: 'Previous page', props: { nav: true, disabled: true }, text: 'text-disabled', fill: null, ring: 'stroke-subtle' },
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
    <div className="flex items-end gap-6">
      {STATES.map(({ state, label, name, props }) => (
        <div key={state} className="flex flex-col items-center gap-2">
          <span className="text-caption-md-medium text-text-secondary">{state}</span>
          {/* The name includes the visible words, as Pagination's do (axe: label-content-name-mismatch). */}
          <PaginationItem
            {...props}
            aria-label={name}
            data-state={state}
            data-pseudo={state.endsWith('Hover') || state.endsWith('hover') ? 'hover' : undefined}
            className="transition-none"
          >
            {state === 'Nav disabled' && <Icon name="chevron-left" size={16} />}
            {label}
            {state.startsWith('Nav') && state !== 'Nav disabled' && <Icon name="chevron-right" size={16} />}
          </PaginationItem>
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: { rootSelector: 'body', hover: ['[data-pseudo="hover"]'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = STATES.map(({ state, text, fill, ring }) => ({
      state,
      text: tokenColour(text),
      fill: fill ? tokenColour(fill) : 'rgba(0, 0, 0, 0)',
      ring: ring ? tokenColour(ring) : null,
    }));
    await waitFor(
      () => {
        for (const { state, text, fill, ring } of want) {
          const item = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const style = getComputedStyle(item);
          expect(style.color).toBe(text);
          expect(style.backgroundColor).toBe(fill);
          if (ring) expect(style.boxShadow).toContain(`${ring} 0px 0px 0px 1px inset`);
          else expect(style.boxShadow).toBe('none');
          // 36 high, at least 36 wide, radius 8, Body/sm-semibold with tabular figures.
          const box = item.getBoundingClientRect();
          expect(box.height).toBe(36);
          expect(box.width).toBeGreaterThanOrEqual(36);
          expect(style.borderRadius).toBe('8px');
          expect([style.fontSize, style.fontWeight]).toEqual(['14px', '600']);
          expect(style.fontVariantNumeric).toBe('tabular-nums');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
