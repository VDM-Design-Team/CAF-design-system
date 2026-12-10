import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Chip, ChipGroup } from './Chip';

const METHODS = ['All', 'SEPA', 'Wire transfer', 'ACH', 'Credit card', 'YourSafe'];

const meta = {
  title: 'Components/Chip',
  component: ChipGroup,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, Partners): pill buttons that filter a list by one choice. A Chip is an ' +
          '`aria-pressed` button; ChipGroup presses one at a time and wraps. For a filter that opens a popover and ' +
          'shows its value, use FilterChip.',
      },
    },
  },
  args: { 'aria-label': 'Payment method', onSelectedChange: fn(), children: null },
  render: (args) => (
    <ChipGroup {...args}>
      {METHODS.map((m) => (
        <Chip key={m} value={m}>
          {m}
        </Chip>
      ))}
    </ChipGroup>
  ),
} satisfies Meta<typeof ChipGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The first chip is pressed; clicking another presses it instead. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Payment method' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'ACH' }));
    await expect(canvas.getByRole('button', { name: 'ACH' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    await expect(args.onSelectedChange).toHaveBeenCalledWith('ACH');
  },
};

/** Controlled: the parent keeps the choice and filters with it. */
export const Controlled: Story = {
  render: function Render(args) {
    const [method, setMethod] = React.useState('SEPA');
    return (
      <div className="flex flex-col gap-2">
        <ChipGroup {...args} selected={method} onSelectedChange={setMethod}>
          {METHODS.map((m) => (
            <Chip key={m} value={m}>
              {m}
            </Chip>
          ))}
        </ChipGroup>
        <p className="text-body-sm-regular text-text-secondary" data-testid="value">
          Partners paid by {method}
        </p>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'YourSafe' }));
    await expect(canvas.getByTestId('value')).toHaveTextContent('Partners paid by YourSafe');
  },
};

/** The chips wrap onto a second row in a narrow space. */
export const Wrapping: Story = {
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const all = canvas.getByRole('button', { name: 'All' }).getBoundingClientRect();
    const last = canvas.getByRole('button', { name: 'YourSafe' }).getBoundingClientRect();
    await expect(last.top).toBeGreaterThan(all.top);
  },
};

/** A Chip on its own takes `pressed`. */
export const Standalone: Story = {
  render: () => (
    <div className="flex gap-1.5">
      <Chip pressed>Pressed</Chip>
      <Chip>Not pressed</Chip>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Pressed' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('button', { name: 'Not pressed' })).toHaveAttribute('aria-pressed', 'false');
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
  { state: 'Rest', pressed: false },
  { state: 'Hover', pressed: false, pseudo: 'hover' },
  { state: 'Focus', pressed: false, pseudo: 'focus' },
  { state: 'Pressed', pressed: true },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a chip.
    <div className="pointer-events-none flex flex-wrap gap-1.5">
      {STATES.map((cell) => (
        <Chip key={cell.state} pressed={cell.pressed} data-state={cell.state} data-pseudo={'pseudo' in cell ? cell.pseudo : undefined}>
          {cell.state}
        </Chip>
      ))}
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
    const border = tokenColour('neutral-outline-border-default');
    const brand = tokenColour('stroke-brand-strong');
    const fill = tokenColour('surface-elevated');
    const label = tokenColour('text-primary');
    const invFill = tokenColour('neutral-inverted-surface-default');
    const invLabel = tokenColour('neutral-inverted-content-default');
    const ring = tokenColour('stroke-focused');
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const chip = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const s = getComputedStyle(chip);
          // 32 high, a pill, 12px sides, Label/sm-semibold.
          expect(chip.getBoundingClientRect().height).toBe(32);
          expect(s.paddingLeft).toBe('12px');
          expect(s.fontSize).toBe('14px');
          expect(s.fontWeight).toBe('600');
          if (state === 'Pressed') {
            expect(s.backgroundColor).toBe(invFill);
            expect(s.borderTopColor).toBe(invFill);
            expect(s.color).toBe(invLabel);
            continue;
          }
          expect(s.backgroundColor).toBe(fill);
          expect(s.color).toBe(label);
          expect(s.borderTopColor).toBe(state === 'Hover' ? brand : border);
          if (state === 'Focus') {
            expect(s.outlineStyle).toBe('solid');
            expect(s.outlineColor).toBe(ring);
          } else expect(s.outlineStyle).toBe('none');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
