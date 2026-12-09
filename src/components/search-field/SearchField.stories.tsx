import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { SearchField } from './SearchField';

const meta = {
  title: 'Components/SearchField',
  component: SearchField,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, “Search with clear”): a TextInput with a leading magnifying glass and a ' +
          'clear (×) button that shows while there is a query. The × or Escape empties the box, fires `onChange` with "" ' +
          'and calls `onClear`. `label` names it; there is no visible label. Set its width with `className`.',
      },
    },
  },
  args: { label: 'Search costs', placeholder: 'Search by cost, invoice or ID', onChange: fn(), onClear: fn() },
  argTypes: { disabled: { control: 'boolean' } },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Typing shows the ×; pressing it empties the box and keeps focus there. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole('searchbox', { name: 'Search costs' });
    await expect(canvas.queryByRole('button', { name: 'Clear search' })).toBeNull();
    await userEvent.type(box, 'INV-2041');
    await expect(box).toHaveValue('INV-2041');
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
    await expect(box).toHaveValue('');
    await expect(box).toHaveFocus();
    await expect(args.onClear).toHaveBeenCalledOnce();
    await expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ target: box }));
    await expect(canvas.queryByRole('button', { name: 'Clear search' })).toBeNull();
  },
};

/** Escape empties a box that has a query, as a native search field does. */
export const EscapeClears: Story = {
  args: { defaultValue: 'Acme' },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole('searchbox', { name: 'Search costs' });
    await userEvent.click(box);
    await userEvent.keyboard('{Escape}');
    await expect(box).toHaveValue('');
    await expect(args.onClear).toHaveBeenCalledOnce();
  },
};

/** Controlled: the × fires `onChange` with "", so the parent's state empties too. */
export const Controlled: Story = {
  render: function Render(args) {
    const [query, setQuery] = React.useState('Wire transfer');
    return (
      <div className="flex flex-col gap-2">
        <SearchField {...args} value={query} onChange={(event) => setQuery(event.target.value)} />
        <p className="text-body-sm-regular text-text-secondary" data-testid="query">
          Query: “{query}”
        </p>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
    await expect(canvas.getByTestId('query')).toHaveTextContent('Query: “”');
  },
};

/** Disabled: no ×, and the icon in text.disabled. */
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Acme' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('searchbox', { name: 'Search costs' })).toBeDisabled();
    await expect(canvas.queryByRole('button', { name: 'Clear search' })).toBeNull();
    await expect(getComputedStyle(canvasElement.querySelector('svg')!).color).toBe(tokenColour('text-disabled'));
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
  { state: 'Empty', props: {} },
  { state: 'Filled', props: { defaultValue: 'INV-2041' } },
  { state: 'Clear hover', props: { defaultValue: 'INV-2041' }, pseudo: 'hover' },
  { state: 'Clear focus', props: { defaultValue: 'INV-2041' }, pseudo: 'focus-visible' },
  { state: 'Disabled', props: { defaultValue: 'INV-2041', disabled: true } },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a cell.
    <div className="pointer-events-none flex flex-col gap-4">
      {STATES.map((cell) => (
        <div key={cell.state} className="flex flex-col gap-2" data-state={cell.state}>
          <span className="text-caption-md-medium text-text-secondary">{cell.state}</span>
          <SearchField
            {...cell.props}
            label={`Search, ${cell.state}`}
            placeholder="Search by cost, invoice or ID"
            clearLabel={'pseudo' in cell ? `Clear, ${cell.state}` : undefined}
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
      hover: ['[aria-label="Clear, Clear hover"]'],
      focusVisible: ['[aria-label="Clear, Clear focus"]'],
    },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const subtle = tokenColour('text-subtle');
    const primary = tokenColour('text-primary');
    const disabled = tokenColour('text-disabled');
    const hoverFill = tokenColour('action-secondary-surface-hover');
    const ring = tokenColour('stroke-focused');
    await waitFor(
      () => {
        for (const { state } of STATES) {
          const cell = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const input = cell.querySelector('input')!;
          const icon = cell.querySelector('svg')!;
          const field = input.getBoundingClientRect();
          // The box: TextInput's 40px; the text starts 36px in, 8px after the icon.
          expect(field.height).toBe(40);
          expect(getComputedStyle(input).paddingLeft).toBe('36px');
          // The icon: 16px, 12px from the edge, centred; text.subtle (text.disabled when disabled).
          const glyph = icon.getBoundingClientRect();
          expect(glyph.width).toBe(16);
          expect(glyph.left - field.left).toBe(12);
          expect(glyph.top - field.top).toBe(12);
          expect(getComputedStyle(icon).color).toBe(state === 'Disabled' ? disabled : subtle);
          const clear = cell.querySelector('button');
          if (state === 'Empty' || state === 'Disabled') {
            expect(clear).toBeNull();
            continue;
          }
          // The ×: 28px, radius 6, 6px from the right edge; room left for it.
          expect(getComputedStyle(input).paddingRight).toBe('36px');
          const box = clear!.getBoundingClientRect();
          expect(box.width).toBe(28);
          expect(box.height).toBe(28);
          expect(field.right - box.right).toBe(6);
          expect(box.top - field.top).toBe(6);
          const style = getComputedStyle(clear!);
          expect(style.borderTopLeftRadius).toBe('6px');
          expect(clear!.querySelector('svg')!.getBoundingClientRect().width).toBe(16);
          const hovered = state === 'Clear hover';
          expect(style.color).toBe(hovered ? primary : subtle);
          expect(style.backgroundColor).toBe(hovered ? hoverFill : 'rgba(0, 0, 0, 0)');
          if (state === 'Clear focus') {
            expect(style.outlineStyle).toBe('solid');
            expect(style.outlineWidth).toBe('2px');
            expect(style.outlineColor).toBe(ring);
          } else expect(style.outlineStyle).toBe('none');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
