import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { ProgressTracker, type ProgressStep } from './ProgressTracker';

const meta = {
  title: 'Components/ProgressTracker',
  component: ProgressTracker,
  parameters: {
    docs: {
      description: {
        component:
          'Where something is in a fixed series of steps, from the new CAF design (Dec 2026): the partner ' +
          'portal’s cost page (“Where it is”). Each step is `done`, `current`, `waiting`, `stopped` or `todo`. ' +
          'A row of equal steps joined by lines; in a container narrower than 576px (phones) the steps stack. ' +
          '`orientation` fixes either. An ordered list: the step where things are is `aria-current="step"`, ' +
          'and each step’s state is read before its title.',
      },
    },
  },
  args: {
    'aria-label': 'Cost progress',
    steps: [
      { title: 'Submitted', description: 'Nov 10', state: 'done' },
      { title: 'Approved', description: 'Nov 12', state: 'done' },
      { title: 'Paid', description: 'Scheduled for Nov 25', state: 'current' },
    ],
  },
  decorators: [
    (Story) => (
      <div className="w-3xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressTracker>;

export default meta;
type Story = StoryObj<typeof meta>;

const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLLIElement>('li')];
const rect = (el: Element) => el.getBoundingClientRect();
const part = (li: HTMLElement, name: string) => li.querySelector<HTMLElement>(`[data-${name}]`);

/** An ordered list: the step where things are is `aria-current="step"`, and each state is read before its title. */
export const Playground: Story = {
  play: async ({ canvas, canvasElement }) => {
    const list = canvas.getByRole('list', { name: 'Cost progress' });
    await expect(list.tagName).toBe('OL');
    const steps = canvas.getAllByRole('listitem');
    // What's read: the state, the title and the note (the marker is aria-hidden).
    const read = (li: HTMLElement) => `${part(li, 'title')!.textContent}${part(li, 'description')?.textContent ?? ''}`;
    await expect(steps.map(read)).toEqual([
      'Done: SubmittedNov 10',
      'Done: ApprovedNov 12',
      'In progress: PaidScheduled for Nov 25',
    ]);
    await expect(steps[2]).toHaveAttribute('aria-current', 'step');
    await expect(steps[0]).not.toHaveAttribute('aria-current');
    // Done markers show a check; the current one its number.
    await expect(part(items(canvasElement)[0], 'marker')!.querySelector('svg')).not.toBeNull();
    await expect(part(items(canvasElement)[2], 'marker')).toHaveTextContent('3');
  },
};

/** The design's cost cases, as the portal shows them. */
const COSTS: Array<{ name: string; steps: ProgressStep[] }> = [
  {
    name: 'Awaiting approval',
    steps: [
      { title: 'Submitted', description: 'Nov 18', state: 'done' },
      { title: 'Approved', description: 'Waiting on Valuechain', state: 'waiting' },
      { title: 'Paid', state: 'todo' },
    ],
  },
  {
    name: 'Approved',
    steps: [
      { title: 'Submitted', description: 'Nov 10', state: 'done' },
      { title: 'Approved', description: 'Nov 12', state: 'done' },
      { title: 'Paid', description: 'Scheduled for Nov 25', state: 'current' },
    ],
  },
  {
    name: 'Paid',
    steps: [
      { title: 'Submitted', description: 'Oct 27', state: 'done' },
      { title: 'Approved', description: 'Oct 29', state: 'done' },
      { title: 'Paid', description: 'Nov 4', state: 'done' },
    ],
  },
  {
    name: 'Not approved',
    steps: [
      { title: 'Submitted', description: 'Oct 9', state: 'done' },
      { title: 'Not approved', description: 'Declined Oct 11', state: 'stopped' },
      { title: 'Paid', state: 'todo' },
    ],
  },
  {
    name: 'Payment failed',
    steps: [
      { title: 'Submitted', description: 'Sep 22', state: 'done' },
      { title: 'Approved', description: 'Sep 24', state: 'done' },
      { title: 'Payment failed', description: 'Bank returned it Oct 2', state: 'stopped' },
    ],
  },
];

export const CostStates: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {COSTS.map(({ name, steps }) => (
        <section key={name} className="flex flex-col gap-3">
          <h3 className="text-label-sm-semibold text-text-secondary">{name}</h3>
          <ProgressTracker aria-label={`${name}: cost progress`} steps={steps} />
        </section>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const failed = canvas.getByRole('list', { name: 'Payment failed: cost progress' });
    const current = failed.querySelector('[aria-current="step"]')!;
    await expect(current).toHaveTextContent('Stopped: Payment failed');
    const paid = canvas.getByRole('list', { name: 'Paid: cost progress' });
    await expect(paid.querySelector('[aria-current]')).toBeNull();
  },
};

/** A row: equal steps, each line running from 8px after one marker to 8px before the next, through their middle. */
export const Horizontal: Story = {
  args: { orientation: 'horizontal' },
  play: async ({ canvasElement }) => {
    const lis = items(canvasElement);
    const markers = lis.map((li) => rect(part(li, 'marker')!));
    await expect(new Set(markers.map((m) => m.top)).size).toBe(1);
    await expect(Math.abs(rect(lis[0]).width - rect(lis[1]).width)).toBeLessThan(1);
    for (const i of [0, 1]) {
      const line = rect(part(lis[i], 'line')!);
      expect(line.height).toBe(2);
      expect(line.left - markers[i].right).toBeCloseTo(8, 0);
      expect(markers[i + 1].left - line.right).toBeCloseTo(8, 0);
      expect(line.top + 1).toBeCloseTo(markers[i].top + 16, 0);
    }
    await expect(part(lis[2], 'line')).toBeNull();
  },
};

/** A column: markers above one another, joined by short lines; each title beside its marker. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
  play: async ({ canvasElement }) => {
    const lis = items(canvasElement);
    const markers = lis.map((li) => rect(part(li, 'marker')!));
    await expect(new Set(markers.map((m) => m.left)).size).toBe(1);
    for (const i of [0, 1]) {
      const line = rect(part(lis[i], 'line')!);
      expect(line.width).toBe(2);
      expect(line.left + 1).toBeCloseTo(markers[i].left + 16, 0);
      expect(line.top - markers[i].bottom).toBeCloseTo(4, 0);
      expect(markers[i + 1].top - line.bottom).toBeCloseTo(4, 0);
    }
    // The title sits beside the marker, centred on its first line.
    const title = rect(part(lis[0], 'title')!);
    await expect(title.left).toBeGreaterThan(markers[0].right);
  },
};

/** In a flex row (or a grid) the tracker still takes the width it's given, and lays out as a row. */
export const InAFlexRow: Story = {
  render: (args) => (
    <div className="flex items-start gap-4">
      <ProgressTracker {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const ol = canvasElement.querySelector('ol')!;
    await expect(rect(ol.parentElement!).width).toBe(rect(ol.parentElement!.parentElement!).width);
    const markers = items(canvasElement).map((li) => rect(part(li, 'marker')!));
    await expect(new Set(markers.map((m) => m.top)).size).toBe(1);
  },
};

/** `auto` (default) on a phone: the container is narrower than 576px, so the steps stack. */
export const Phone: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { chromatic: { viewports: [320] } },
  decorators: [
    (Story) => (
      <div className="w-80 max-w-full">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const lis = items(canvasElement);
    const markers = lis.map((li) => rect(part(li, 'marker')!));
    await expect(new Set(markers.map((m) => m.left)).size).toBe(1);
    await expect(markers[1].top).toBeGreaterThan(markers[0].bottom);
    await expect(rect(part(lis[0], 'line')!).width).toBe(2);
  },
};

/* ── Every state, in Light and Dark ──────────────────────────────────────
   Each marker's fill, ring, halo and content, each title's colour and each
   line's colour, against their tokens. */

const ALL: ProgressStep[] = [
  { title: 'Done', description: 'Nov 10', state: 'done' },
  { title: 'Current', description: 'Today', state: 'current' },
  { title: 'Waiting', description: 'On the bank', state: 'waiting' },
  { title: 'Stopped', description: 'Declined', state: 'stopped' },
  { title: 'To do', state: 'todo' },
];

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
  args: { steps: ALL, 'aria-label': 'Every state' },
  render: (args) => (
    <div className="flex w-3xl max-w-full flex-col gap-8 rounded-12 bg-surface-elevated p-6">
      <ProgressTracker {...args} orientation="horizontal" />
      <ProgressTracker {...args} aria-label="Every state, vertical" orientation="vertical" />
    </div>
  ),
  decorators: [(Story) => <Story />],
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const brand = tokenColour('action-primary-surface-default');
    const onBrand = tokenColour('action-primary-content-default');
    const halo = tokenColour('surface-brand-faint');
    const raised = tokenColour('surface-elevated');
    const warnFill = tokenColour('accent-warning-tonal-surface-default');
    const warnText = tokenColour('accent-warning-tonal-content-default');
    const warnBorder = tokenColour('accent-warning-outline-border-default');
    const warnTitle = tokenColour('accent-warning-outline-content-default');
    const stopFill = tokenColour('accent-critical-filled-surface-default');
    const onStop = tokenColour('accent-critical-filled-content-default');
    const stopTitle = tokenColour('accent-critical-outline-content-default');
    const rest = tokenColour('stroke-default');
    const primary = tokenColour('text-primary');
    const subtle = tokenColour('text-subtle');
    const brandText = tokenColour('text-brand-medium');
    const want = {
      done: { fill: brand, text: onBrand, ring: brand, halo: null, title: primary },
      current: { fill: raised, text: brandText, ring: brand, halo, title: primary },
      waiting: { fill: warnFill, text: warnText, ring: warnBorder, halo: warnFill, title: warnTitle },
      stopped: { fill: stopFill, text: onStop, ring: stopFill, halo: null, title: stopTitle },
      todo: { fill: raised, text: subtle, ring: rest, halo: null, title: subtle },
    } as const;
    await waitFor(() => {
      for (const list of canvasElement.querySelectorAll('ol')) {
        items(list as HTMLElement).forEach((li, i) => {
          const state = ALL[i].state;
          const w = want[state];
          const marker = part(li, 'marker')!;
          const m = getComputedStyle(marker);
          expect(rect(marker).width).toBe(32);
          expect(rect(marker).height).toBe(32);
          expect(m.backgroundColor).toBe(w.fill);
          expect(m.color).toBe(w.text);
          expect(m.boxShadow).toContain(`${w.ring} 0px 0px 0px 2px inset`);
          if (w.halo) expect(m.boxShadow).toContain(`${w.halo} 0px 0px 0px 4px`);
          else expect(m.boxShadow).not.toMatch(/0px 0px 0px 4px(?! inset)/);
          const title = getComputedStyle(part(li, 'title')!);
          expect(title.color).toBe(w.title);
          expect(title.fontSize).toBe('14px');
          expect(title.fontWeight).toBe('700');
          const line = part(li, 'line');
          if (line) expect(getComputedStyle(line).backgroundColor).toBe(state === 'done' ? brand : rest);
          const description = part(li, 'description');
          if (description) expect(getComputedStyle(description).color).toBe(subtle);
        });
      }
    });
    const current = canvasElement.querySelectorAll('[aria-current="step"]');
    // Current, Waiting and Stopped, in both lists.
    await expect(current).toHaveLength(6);
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
