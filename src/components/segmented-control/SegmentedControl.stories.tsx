import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Icon } from '../icon';
import { SegmentedControl, SegmentedControlItem } from './SegmentedControl';

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, “Segmented control and tabs”): toggle buttons on a pill track that set ' +
          'one value, like All / Recurring / Single above Costs. It looks like Tabs, but it is a `role="group"` of ' +
          '`aria-pressed` buttons, not a tab list: use Tabs when each choice shows its own panel.',
      },
    },
  },
  args: { 'aria-label': 'Cost type', onSelectedChange: fn(), children: null },
  render: (args) => (
    <SegmentedControl {...args}>
      <SegmentedControlItem value="all">All</SegmentedControlItem>
      <SegmentedControlItem value="recurring">Recurring</SegmentedControlItem>
      <SegmentedControlItem value="single">Single</SegmentedControlItem>
    </SegmentedControl>
  ),
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The first segment is pressed; clicking another presses it and reports its value. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const group = canvas.getByRole('group', { name: 'Cost type' });
    await expect(group).toBeInTheDocument();
    const all = canvas.getByRole('button', { name: 'All' });
    const recurring = canvas.getByRole('button', { name: 'Recurring' });
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(recurring);
    await expect(recurring).toHaveAttribute('aria-pressed', 'true');
    await expect(all).toHaveAttribute('aria-pressed', 'false');
    await expect(args.onSelectedChange).toHaveBeenCalledWith('recurring');
  },
};

/** Every segment is in the tab order; Space presses the focused one. */
export const Keyboard: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'All' })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Recurring' })).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(args.onSelectedChange).toHaveBeenCalledWith('recurring');
  },
};

/** Controlled, as Exports' file type filter: the parent keeps the value. */
export const Controlled: Story = {
  render: function Render(args) {
    const [type, setType] = React.useState('csv');
    return (
      <div className="flex flex-col gap-2">
        <SegmentedControl {...args} aria-label="File type" selected={type} onSelectedChange={setType}>
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="csv">CSV</SegmentedControlItem>
          <SegmentedControlItem value="zip">ZIP</SegmentedControlItem>
        </SegmentedControl>
        <p className="text-body-sm-regular text-text-secondary" data-testid="value">
          Showing: {type}
        </p>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'CSV' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'ZIP' }));
    await expect(canvas.getByTestId('value')).toHaveTextContent('Showing: zip');
  },
};

/** With a leading icon, as the dispute composer's Reply / Internal note. */
export const WithIcons: Story = {
  render: (args) => (
    <SegmentedControl {...args} aria-label="Message type">
      <SegmentedControlItem value="reply">
        <Icon name="reply" size={16} />
        Reply to partner
      </SegmentedControlItem>
      <SegmentedControlItem value="note">
        <Icon name="edit" size={16} />
        Internal note
      </SegmentedControlItem>
    </SegmentedControl>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Reply to partner' })).toHaveAttribute('aria-pressed', 'true');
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

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a segment.
    <div className="pointer-events-none flex flex-col gap-4">
      <SegmentedControl aria-label="Cost type, rest" data-state="rest" defaultSelected="all">
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="recurring">Recurring</SegmentedControlItem>
        <SegmentedControlItem value="single">Single</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl aria-label="Cost type, hover" data-state="hover" defaultSelected="all">
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="recurring" data-pseudo="hover">
          Recurring
        </SegmentedControlItem>
        <SegmentedControlItem value="single" data-pseudo="focus">
          Single
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: { rootSelector: 'body', hover: ['[data-pseudo="hover"]'], focusVisible: ['[data-pseudo="focus"]'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const track = tokenColour('neutral-segmented-surface-default');
    const pill = tokenColour('neutral-segmented-surface-selected');
    const on = tokenColour('neutral-segmented-content-selected');
    const off = tokenColour('neutral-segmented-content-default');
    const ring = tokenColour('stroke-focused');
    await waitFor(
      () => {
        for (const group of canvasElement.querySelectorAll<HTMLElement>('[role="group"]')) {
          // The track: 40 high, a pill, 4px in.
          const box = group.getBoundingClientRect();
          expect(box.height).toBe(40);
          const style = getComputedStyle(group);
          expect(style.backgroundColor).toBe(track);
          expect(style.paddingLeft).toBe('4px');
          for (const segment of group.querySelectorAll<HTMLElement>('button')) {
            const s = getComputedStyle(segment);
            expect(segment.getBoundingClientRect().height).toBe(32);
            expect(s.fontSize).toBe('14px');
            expect(s.fontWeight).toBe('600');
            const pressed = segment.getAttribute('aria-pressed') === 'true';
            const hovered = segment.dataset.pseudo === 'hover';
            expect(s.backgroundColor).toBe(pressed ? pill : 'rgba(0, 0, 0, 0)');
            expect(s.color).toBe(pressed || hovered ? on : off);
            if (segment.dataset.pseudo === 'focus') {
              expect(s.outlineStyle).toBe('solid');
              expect(s.outlineColor).toBe(ring);
            }
          }
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
