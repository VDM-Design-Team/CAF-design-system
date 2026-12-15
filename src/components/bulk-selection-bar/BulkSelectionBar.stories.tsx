import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';
import { Checkbox } from '../checkbox';
import { SideSheet } from '../side-sheet';
import { BulkSelectionBar, BulkSelectionBarAction } from './BulkSelectionBar';

const meta = {
  title: 'Components/BulkSelectionBar',
  component: BulkSelectionBar,
  parameters: {
    docs: {
      description: {
        component:
          'The pill that shows while table rows are selected (new CAF design, Costs): “3 selected”, the actions ' +
          'for them as `BulkSelectionBarAction` children, and an X that calls `onClear`. Esc inside the bar clears ' +
          'too. It is `neutral.inverted`, dark in Light and light in Dark, with Elevation 3, and sits sticky ' +
          '24px above the bottom of its scroll container, centred. When the actions don’t fit they scroll sideways ' +
          'between the count and the X.\n\n' +
          'An action’s `count` shows a badge when it applies to only some of the selection (“Approve 2” of 3), and ' +
          'screen readers hear “2 of 3”. `icon` puts a 16px glyph before the label. With `count` under 1 the bar ' +
          'renders nothing. It is a region named “Bulk actions”. When the selection clears, move focus back to the ' +
          'table (the select-all checkbox).',
      },
    },
  },
  args: { count: 3, onClear: fn() },
} satisfies Meta<typeof BulkSelectionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/* The Costs screen's actions: Approve applies to 2 of the 3 (the pending ones). */
const CostActions = ({ onAction = () => {} }: { onAction?: (name: string) => void }) => (
  <>
    <BulkSelectionBarAction count={2} onClick={() => onAction('Approve')}>
      Approve
    </BulkSelectionBarAction>
    <BulkSelectionBarAction onClick={() => onAction('Reject')}>Reject</BulkSelectionBarAction>
    <BulkSelectionBarAction onClick={() => onAction('Mark as paid')}>Mark as paid</BulkSelectionBarAction>
    <BulkSelectionBarAction icon="download" onClick={() => onAction('Export')}>
      Export
    </BulkSelectionBarAction>
  </>
);

/** The actions run, the X and Esc clear. */
export const Playground: Story = {
  render: (args) => (
    <BulkSelectionBar {...args}>
      <CostActions />
    </BulkSelectionBar>
  ),
  play: async ({ args, canvas }) => {
    const bar = canvas.getByRole('region', { name: 'Bulk actions' });
    await expect(bar).toHaveTextContent('3 selected');
    // The badge is hidden; screen readers hear "Approve, 2 of 3".
    await expect(canvas.getByRole('button', { name: /^Approve ?, 2 of 3$/ })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear selection' }));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    canvas.getByRole('button', { name: 'Reject' }).focus();
    await userEvent.keyboard('{Escape}');
    await expect(args.onClear).toHaveBeenCalledTimes(2);
  },
};

/** With nothing selected the bar renders nothing. */
export const NothingSelected: Story = {
  args: { count: 0 },
  render: (args) => (
    <BulkSelectionBar {...args}>
      <CostActions />
    </BulkSelectionBar>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
  },
};

/* ── A table with it: select rows, run an action, clear ───────────────── */

const COSTS = [
  { id: 1094, name: 'Brightdesk Studio', status: 'Pending' },
  { id: 1088, name: 'Cloudhost Ltd', status: 'To be paid' },
  { id: 1071, name: 'Northwind Logistics', status: 'Pending' },
  { id: 1049, name: 'Harbour Print', status: 'Paid' },
];

function CostsTable() {
  const [selected, setSelected] = React.useState<number[]>([]);
  const [last, setLast] = React.useState('');
  const all = React.useRef<HTMLInputElement>(null);
  const pending = selected.filter((id) => COSTS.find((c) => c.id === id)!.status === 'Pending').length;
  const clear = () => {
    setSelected([]);
    all.current?.focus();
  };
  return (
    // Room under the table for the sticky bar.
    <div className="flex w-2xl max-w-full flex-col gap-4 pb-20">
      <table className="w-full text-left text-body-sm-regular text-text-primary">
        <thead>
          <tr className="text-caption-md-medium text-text-secondary">
            <th scope="col" className="w-10 py-2">
              <Checkbox
                ref={all}
                aria-label="Select all costs"
                checked={selected.length === COSTS.length}
                indeterminate={selected.length > 0 && selected.length < COSTS.length}
                onChange={() => setSelected(selected.length === COSTS.length ? [] : COSTS.map((c) => c.id))}
              />
            </th>
            <th scope="col">Beneficiary</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {COSTS.map((cost) => (
            <tr key={cost.id} className="border-t border-stroke-subtle">
              <td className="py-3">
                <Checkbox
                  aria-label={`Select cost #${cost.id}`}
                  checked={selected.includes(cost.id)}
                  onChange={() =>
                    setSelected(
                      selected.includes(cost.id) ? selected.filter((id) => id !== cost.id) : [...selected, cost.id],
                    )
                  }
                />
              </td>
              <td>{cost.name}</td>
              <td>{cost.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status" className="text-caption-md-regular text-text-secondary">
        {last}
      </p>
      <BulkSelectionBar count={selected.length} onClear={clear}>
        <BulkSelectionBarAction
          count={pending < selected.length ? pending : undefined}
          disabled={pending === 0}
          onClick={() => setLast(`Approved ${pending}.`)}
        >
          Approve
        </BulkSelectionBarAction>
        <BulkSelectionBarAction onClick={() => setLast(`Rejected ${selected.length}.`)}>Reject</BulkSelectionBarAction>
        <BulkSelectionBarAction icon="download" onClick={() => setLast(`Exported ${selected.length}.`)}>
          Export
        </BulkSelectionBarAction>
      </BulkSelectionBar>
    </div>
  );
}

/** Pick rows: the bar appears, Approve counts the pending ones, Esc clears and focus goes back to “Select all”. */
export const InATable: Story = {
  args: { count: 0 },
  render: () => <CostsTable />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select cost #1094' }));
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select cost #1088' }));
    const bar = canvas.getByRole('region', { name: 'Bulk actions' });
    await expect(bar).toHaveTextContent('2 selected');
    await userEvent.click(canvas.getByRole('button', { name: /^Approve ?, 1 of 2$/ }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Approved 1.');
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    await expect(canvas.getByRole('checkbox', { name: 'Select all costs' })).toHaveFocus();
  },
};

function SheetDemo() {
  const [open, setOpen] = React.useState(true);
  const [count, setCount] = React.useState(3);
  const all = React.useRef<HTMLInputElement>(null);
  return (
    <SideSheet open={open} onClose={() => setOpen(false)} title="Linked costs">
      <div className="flex flex-col gap-6">
        <Checkbox
          ref={all}
          aria-label="Select all linked costs"
          checked={count === 3}
          indeterminate={count > 0 && count < 3}
          onChange={() => setCount(count ? 0 : 3)}
        />
        <BulkSelectionBar
          count={count}
          onClear={() => {
            setCount(0);
            all.current?.focus();
          }}
        >
          <BulkSelectionBarAction>Reject</BulkSelectionBarAction>
        </BulkSelectionBar>
      </div>
    </SideSheet>
  );
}

/** In a SideSheet, Esc in the bar clears the selection and leaves the sheet open; the next Esc closes it. */
export const InASheet: Story = {
  render: () => <SheetDemo />,
  parameters: { controls: { disable: true } },
  play: async () => {
    const sheet = await screen.findByRole('dialog', { name: 'Linked costs' });
    // The sheet takes focus once it's open (after play has started, in the static build): wait for it.
    await waitFor(() => expect(sheet).toHaveFocus());
    const reject = screen.getByRole('button', { name: 'Reject' });
    reject.focus();
    await expect(reject).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    await expect(sheet).toBeInTheDocument();
    await expect(screen.getByRole('checkbox', { name: 'Select all linked costs' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Linked costs' })).toBeNull());
  },
};

/** In a narrow column the actions scroll sideways between the count and the X, which stay in view. */
export const Narrow: Story = {
  render: (args) => (
    <div className="w-80">
      <BulkSelectionBar {...args} count={12}>
        <CostActions />
      </BulkSelectionBar>
    </div>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('region', { name: 'Bulk actions' });
    await expect(bar.getBoundingClientRect().width).toBeLessThanOrEqual(320);
    const actions = bar.querySelector<HTMLElement>('[data-bulk-actions]')!;
    await expect(actions.scrollWidth).toBeGreaterThan(actions.clientWidth);
    // The X is still inside the pill.
    const clear = canvas.getByRole('button', { name: 'Clear selection' }).getBoundingClientRect();
    await expect(clear.right).toBeLessThanOrEqual(bar.getBoundingClientRect().right);
  },
};

/* ── States, in Light and Dark ────────────────────────────────────────────
   Hover and Focus are forced on one action, the X, with storybook-addon-pseudo-states. */

/* A utility's computed value: opacity modifiers compose with color-mix, so measure the class. */
function classValue(className: string, property: 'color' | 'backgroundColor' | 'boxShadow' | 'outlineColor') {
  const probe = document.createElement('div');
  probe.className = className;
  document.body.append(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}

const STATES = [
  { key: 'default', heading: 'Default' },
  { key: 'action-hover', heading: 'Action, Hover' },
  { key: 'action-focus', heading: 'Action, Focus' },
  { key: 'clear-hover', heading: 'X, Hover' },
  { key: 'disabled', heading: 'Action, Disabled' },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  args: { count: 3 },
  render: () => (
    // No colour transition in the grid, so the check reads the end colour.
    <div className="flex flex-col gap-6 [&_button]:transition-none">
      {STATES.map(({ key, heading }) => (
        <div key={key} className="flex flex-col gap-2">
          <p className="text-caption-md-medium text-text-secondary">{heading}</p>
          {/* Static here, so the rows don't stack at the bottom. */}
          <BulkSelectionBar
            count={3}
            data-state={key}
            aria-label={`Bulk actions, ${heading}`}
            className="static mx-0"
            onClear={() => {}}
          >
            <BulkSelectionBarAction count={2} data-target={key.startsWith('action') ? '' : undefined}>
              Approve
            </BulkSelectionBarAction>
            <BulkSelectionBarAction disabled={key === 'disabled'}>Reject</BulkSelectionBarAction>
            <BulkSelectionBarAction icon="download">Export</BulkSelectionBarAction>
          </BulkSelectionBar>
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-state="action-hover"] [data-target]', '[data-state="clear-hover"] [data-bulk-clear]'],
      focusVisible: ['[data-state="action-focus"] [data-target]'],
    },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = {
      fill: classValue('bg-neutral-inverted-surface-default', 'backgroundColor'),
      content: classValue('text-neutral-inverted-content-default', 'color'),
      clear: classValue('text-neutral-inverted-content-default/80', 'color'),
      hover: classValue('bg-neutral-inverted-content-default/10', 'backgroundColor'),
      divider: classValue('bg-neutral-inverted-content-default/20', 'backgroundColor'),
      badge: classValue('bg-neutral-inverted-content-default/16', 'backgroundColor'),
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
          expect(style.paddingTop).toBe('6px');
          expect(style.paddingRight).toBe('6px');
          expect(style.paddingLeft).toBe('16px');
          expect(style.columnGap).toBe('4px');
          expect(bar.getBoundingClientRect().height).toBe(48);
          const divider = bar.querySelector<HTMLElement>('[data-bulk-divider]')!;
          expect(getComputedStyle(divider).backgroundColor).toBe(want.divider);
          expect(divider.getBoundingClientRect().height).toBe(20);
          const [approve, reject] = bar.querySelectorAll<HTMLElement>('[data-bulk-action]');
          expect(approve.getBoundingClientRect().height).toBe(36);
          expect(getComputedStyle(approve).paddingLeft).toBe('16px');
          expect(getComputedStyle(bar.querySelector('[data-bulk-action-count]')!).backgroundColor).toBe(want.badge);
          // The action: content colour, a 10% fill on Hover, a ring in the content colour on Focus.
          expect(getComputedStyle(approve).backgroundColor).toBe(state === 'action-hover' ? want.hover : want.none);
          expect(getComputedStyle(approve).color).toBe(want.content);
          if (state === 'action-focus') {
            expect(getComputedStyle(approve).outlineColor).toBe(want.content);
            expect(getComputedStyle(approve).outlineWidth).toBe('2px');
          }
          expect(getComputedStyle(reject).opacity).toBe(state === 'disabled' ? '0.5' : '1');
          // The X: the glyph at 80% until hovered, then full, on a 10% fill.
          const clear = bar.querySelector<HTMLElement>('[data-bulk-clear]')!;
          const hovered = state === 'clear-hover';
          expect(getComputedStyle(clear).color).toBe(hovered ? want.content : want.clear);
          expect(getComputedStyle(clear).backgroundColor).toBe(hovered ? want.hover : want.none);
          expect(clear.getBoundingClientRect().width).toBe(36);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
