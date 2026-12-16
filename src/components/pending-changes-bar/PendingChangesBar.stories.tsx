import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Toggle } from '../toggle';
import { PendingChangesBar } from './PendingChangesBar';

const meta = {
  title: 'Components/PendingChangesBar',
  component: PendingChangesBar,
  parameters: {
    docs: {
      description: {
        component:
          'The bar that holds a page’s unsaved edits until they’re saved or discarded (new CAF design, Currencies): ' +
          '“3 unsaved changes”, Discard (`onDiscard`) and Save changes (`onSave`). It is `neutral.inverted`, dark in ' +
          'Light and light in Dark, with Elevation 3, and sits sticky 16px above the bottom of its scroll container, ' +
          'as wide as its column. The buttons wrap under the text when there’s no room.\n\n' +
          '`saving` shows “Saving…” with `aria-busy`, and neither button takes presses until it ends. With `count` ' +
          'under 1 the bar renders nothing. It is a region named “Unsaved changes”. Saving or discarding takes the ' +
          'bar away with the focus in it: move focus back to the page.',
      },
    },
  },
  args: { count: 3, onDiscard: fn(), onSave: fn() },
  decorators: [
    (Story) => (
      <div className="w-2xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PendingChangesBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Discard and Save call their handlers. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const bar = canvas.getByRole('region', { name: 'Unsaved changes' });
    await expect(bar).toHaveTextContent('3 unsaved changes');
    await userEvent.click(canvas.getByRole('button', { name: 'Discard' }));
    await expect(args.onDiscard).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(args.onSave).toHaveBeenCalledTimes(1);
  },
};

/** One change: “1 unsaved change”. */
export const OneChange: Story = {
  args: { count: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Unsaved changes' })).toHaveTextContent('1 unsaved change');
  },
};

/** While saving: “Saving…”, busy, and neither button takes a press (they keep focus). */
export const Saving: Story = {
  args: { saving: true },
  play: async ({ args, canvas }) => {
    const save = canvas.getByRole('button', { name: 'Saving…' });
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(save);
    await userEvent.click(canvas.getByRole('button', { name: 'Discard' }));
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(args.onDiscard).not.toHaveBeenCalled();
    save.focus();
    await expect(save).toHaveFocus();
  },
};

/** With nothing pending the bar renders nothing. */
export const NothingPending: Story = {
  args: { count: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region', { name: 'Unsaved changes' })).toBeNull();
  },
};

/* ── The Currencies list: switch, then save or discard ────────────────── */

const CURRENCIES = [
  { code: 'CHF', name: 'Swiss Franc', on: false },
  { code: 'CAD', name: 'Canadian Dollar', on: true },
  { code: 'JPY', name: 'Japanese Yen', on: false },
];

function CurrenciesList() {
  const [saved, setSaved] = React.useState(() => Object.fromEntries(CURRENCIES.map((c) => [c.code, c.on])));
  const [on, setOn] = React.useState(saved);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const heading = React.useRef<HTMLHeadingElement>(null);
  const changed = CURRENCIES.filter((c) => on[c.code] !== saved[c.code]).length;
  const done = (text: string) => {
    setMessage(text);
    heading.current?.focus();
  };
  return (
    // Room under the list for the sticky bar.
    <div className="flex flex-col gap-4 pb-20">
      <h2 ref={heading} tabIndex={-1} className="text-heading-sm-semibold text-text-primary outline-hidden">
        Currencies
      </h2>
      <ul className="flex flex-col gap-3">
        {CURRENCIES.map((c) => (
          <li key={c.code} className="flex items-center justify-between gap-4 text-body-sm-regular text-text-primary">
            <span>{c.name}</span>
            <Toggle
              aria-label={`${c.code} available on new costs`}
              checked={on[c.code]}
              disabled={saving}
              onChange={() => setOn({ ...on, [c.code]: !on[c.code] })}
            />
          </li>
        ))}
      </ul>
      <p role="status" className="text-caption-md-regular text-text-secondary">
        {message}
      </p>
      <PendingChangesBar
        count={changed}
        saving={saving}
        onDiscard={() => {
          setOn(saved);
          done('Changes discarded.');
        }}
        onSave={() => {
          setSaving(true);
          setTimeout(() => {
            setSaved(on);
            setSaving(false);
            done(changed === 1 ? '1 currency saved.' : `${changed} currencies saved.`);
          }, 300);
        }}
      />
    </div>
  );
}

/** Switches change the count; Save shows Saving… then the bar goes and focus moves to the heading. Discard puts them back. */
export const InAList: Story = {
  args: { count: 0 },
  render: () => <CurrenciesList />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas }) => {
    const bar = () => canvas.queryByRole('region', { name: 'Unsaved changes' });
    await expect(bar()).toBeNull();
    await userEvent.click(canvas.getByRole('switch', { name: 'CHF available on new costs' }));
    await expect(bar()).toHaveTextContent('1 unsaved change');
    await userEvent.click(canvas.getByRole('switch', { name: 'JPY available on new costs' }));
    await expect(bar()).toHaveTextContent('2 unsaved changes');

    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(canvas.getByRole('button', { name: 'Saving…' })).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(bar()).toBeNull());
    await expect(canvas.getByRole('status')).toHaveTextContent('2 currencies saved.');
    await expect(canvas.getByRole('heading', { name: 'Currencies' })).toHaveFocus();

    // Change one back, then Discard: the switch returns to its saved state.
    const cad = canvas.getByRole('switch', { name: 'CAD available on new costs' });
    await userEvent.click(cad);
    await expect(cad).not.toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Discard' }));
    await expect(cad).toBeChecked();
    await expect(bar()).toBeNull();
    await expect(canvas.getByRole('status')).toHaveTextContent('Changes discarded.');
  },
};

/* Storybook's own "Small mobile" viewport (320 × 568); Chromatic and test:static use chromatic.viewports. */
const MOBILE = { value: 'mobile1', isRotated: false } as const;

/** On a phone the buttons wrap onto a line of their own, under the text. */
export const Narrow: Story = {
  globals: { viewport: MOBILE },
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('region', { name: 'Unsaved changes' }).getBoundingClientRect();
    const text = canvas.getByText('3 unsaved changes').getBoundingClientRect();
    const save = canvas.getByRole('button', { name: 'Save changes' }).getBoundingClientRect();
    await expect(bar.right).toBeLessThanOrEqual(window.innerWidth);
    await expect(save.top).toBeGreaterThanOrEqual(text.bottom);
    await expect(save.right).toBeLessThanOrEqual(bar.right);
  },
};

/* ── States, in Light and Dark ────────────────────────────────────────────
   Hover and Focus are forced on one button with storybook-addon-pseudo-states. */

/* A utility's computed value: opacity modifiers compose with color-mix, so measure the class. */
function classValue(className: string, property: 'color' | 'backgroundColor' | 'boxShadow') {
  const probe = document.createElement('div');
  probe.className = className;
  document.body.append(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}

const STATES = [
  { key: 'default', heading: 'Default' },
  { key: 'discard-hover', heading: 'Discard, Hover' },
  { key: 'save-hover', heading: 'Save, Hover' },
  { key: 'save-focus', heading: 'Save, Focus' },
  { key: 'saving', heading: 'Saving' },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // No colour transition in the grid, so the check reads the end colour.
    <div className="flex flex-col gap-6 [&_button]:transition-none">
      {STATES.map(({ key, heading }) => (
        <div key={key} className="flex flex-col gap-2">
          <p className="text-caption-md-medium text-text-secondary">{heading}</p>
          {/* Static here, so the rows don't stack at the bottom. */}
          <PendingChangesBar
            count={3}
            saving={key === 'saving'}
            data-state={key}
            aria-label={`Unsaved changes, ${heading}`}
            className="static"
          />
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-state="discard-hover"] [data-pending-discard]', '[data-state="save-hover"] [data-pending-save]'],
      focusVisible: ['[data-state="save-focus"] [data-pending-save]'],
    },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = {
      fill: classValue('bg-neutral-inverted-surface-default', 'backgroundColor'),
      content: classValue('text-neutral-inverted-content-default', 'color'),
      contentFill: classValue('bg-neutral-inverted-content-default', 'backgroundColor'),
      surfaceText: classValue('text-neutral-inverted-surface-default', 'color'),
      hover: classValue('bg-neutral-inverted-content-default/10', 'backgroundColor'),
      saveHover: classValue('bg-neutral-inverted-content-default/90', 'backgroundColor'),
      dot: classValue('bg-accent-warning-filled-surface-default', 'backgroundColor'),
      shadow: classValue('shadow-elevation-3', 'boxShadow'),
      none: 'rgba(0, 0, 0, 0)',
    };
    await waitFor(
      () => {
        const bars = canvasElement.querySelectorAll<HTMLElement>('[data-state]');
        expect(bars).toHaveLength(STATES.length);
        for (const bar of bars) {
          const style = getComputedStyle(bar);
          const state = bar.dataset.state!;
          expect(style.backgroundColor).toBe(want.fill);
          expect(style.color).toBe(want.content);
          expect(style.boxShadow).toBe(want.shadow);
          expect(style.borderRadius).toBe('16px');
          expect([style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft]).toEqual([
            '8px',
            '8px',
            '8px',
            '20px',
          ]);
          expect(bar.getBoundingClientRect().height).toBe(56);
          const dot = bar.querySelector<HTMLElement>('[data-pending-dot]')!;
          expect(getComputedStyle(dot).backgroundColor).toBe(want.dot);
          expect(dot.getBoundingClientRect().width).toBe(8);
          const discard = bar.querySelector<HTMLElement>('[data-pending-discard]')!;
          const save = bar.querySelector<HTMLElement>('[data-pending-save]')!;
          for (const b of [discard, save]) {
            expect(b.getBoundingClientRect().height).toBe(40);
            expect(getComputedStyle(b).paddingLeft).toBe('16px');
            expect(getComputedStyle(b).fontWeight).toBe('600');
          }
          // Discard: the content colour, a 10% fill on Hover; at 50% while saving.
          expect(getComputedStyle(discard).color).toBe(want.content);
          expect(getComputedStyle(discard).backgroundColor).toBe(state === 'discard-hover' ? want.hover : want.none);
          expect(getComputedStyle(discard).opacity).toBe(state === 'saving' ? '0.5' : '1');
          // Save: filled in the content colour, its label in the surface colour; 90% on Hover.
          expect(getComputedStyle(save).color).toBe(want.surfaceText);
          expect(getComputedStyle(save).backgroundColor).toBe(state === 'save-hover' ? want.saveHover : want.contentFill);
          expect(save.textContent).toBe(state === 'saving' ? 'Saving…' : 'Save changes');
          if (state === 'save-focus') {
            expect(getComputedStyle(save).outlineColor).toBe(want.content);
            expect(getComputedStyle(save).outlineWidth).toBe('2px');
          }
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
