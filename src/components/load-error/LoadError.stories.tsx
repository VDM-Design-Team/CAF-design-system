import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '../button';
import { LoadError } from './LoadError';

const meta = {
  title: 'Components/LoadError',
  component: LoadError,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, **Table controls**, `.load-err`): what a list, table or panel shows in ' +
          'place of its content when it failed to load. EmptyState’s sibling. `title` says what failed, `description` ' +
          'why and what to do; `status` and `reference` add “Error 503 · Reference CAF-7Q2X-COST” for support. ' +
          '`onRetry` shows Try again (busy while `retrying`), and `actions` adds your own, such as Contact support. ' +
          'The title is a paragraph, as on EmptyState. The text is `role="alert"`, with the buttons outside it. It ' +
          'centres itself in the space it is given, at most 512 wide.',
      },
    },
  },
  args: {
    title: 'We couldn’t load drafts',
    description:
      'CAF didn’t get a response from the server. Check your connection, then try again. If it keeps happening, contact support.',
    status: 503,
    reference: 'CAF-7Q2X-COST',
    onRetry: fn(),
    retrying: false,
    actions: (
      <Button variant="outlined" href="#support">
        Contact support
      </Button>
    ),
  },
  argTypes: {
    actions: { control: false },
  },
} satisfies Meta<typeof LoadError>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A token's computed colour in the current theme. Measure before waitFor, never inside it. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** Try again calls `onRetry`. The reference and status sit on one line under the text. The text is the alert; the buttons are outside it. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const alert = canvas.getByRole('alert');
    await expect(alert).toHaveTextContent('We couldn’t load drafts');
    await expect(canvas.queryByRole('heading')).toBeNull();
    await expect(alert).toHaveTextContent('Error 503·Reference CAF-7Q2X-COST');
    await expect(alert.querySelector('button, a')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
    await expect(canvas.getByRole('link', { name: 'Contact support' })).toHaveAttribute('href', '#support');
  },
};

/** Only a title and Try again: no description, details or extra actions. */
export const Minimal: Story = {
  args: { description: undefined, status: undefined, reference: undefined, actions: undefined },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('We couldn’t load drafts');
    await expect(canvasElement.querySelector('code')).toBeNull();
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
  },
};

/** While `retrying`, Try again is busy: a spinner and “Trying again…”, and clicks are ignored. */
export const Retrying: Story = {
  args: { retrying: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button', { name: /Trying again/ });
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    await expect(args.onRetry).not.toHaveBeenCalled();
  },
};

/* ── In a table card ────────────────────────────────────────────────────── */

function DraftsCard() {
  const [state, setState] = useState<'failed' | 'retrying' | 'loaded'>('failed');
  return (
    <div className="overflow-hidden rounded-12 bg-surface-elevated inset-ring inset-ring-neutral-outline-border-default">
      {state === 'loaded' ? (
        <p className="p-6 text-body-sm-regular text-text-primary">3 drafts</p>
      ) : (
        <LoadError
          title="We couldn’t load drafts"
          description="CAF didn’t get a response from the server. Check your connection, then try again."
          status={503}
          reference="CAF-7Q2X-COST"
          retrying={state === 'retrying'}
          onRetry={() => {
            setState('retrying');
            setTimeout(() => setState('loaded'), 300);
          }}
          actions={
            <Button variant="outlined" href="#support">
              Contact support
            </Button>
          }
        />
      )}
    </div>
  );
}

/** A list that fails to load swaps the whole card for the load error; Try again loads it. */
export const InACard: Story = {
  render: () => <DraftsCard />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(canvas.getByRole('button', { name: /Trying again/ })).toHaveAttribute('aria-busy', 'true');
    await expect(await canvas.findByText('3 drafts')).toBeInTheDocument();
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

/* ── Every state, in Light and Dark ───────────────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: (args) => (
    <div className="grid grid-cols-2 gap-6">
      <div className="rounded-12 bg-surface-elevated inset-ring inset-ring-neutral-outline-border-default">
        <LoadError {...args} data-state="Default" />
      </div>
      <div className="rounded-12 bg-surface-elevated inset-ring inset-ring-neutral-outline-border-default">
        <LoadError {...args} retrying data-state="Retrying" />
      </div>
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const tileSurface = tokenColour('accent-critical-tonal-surface-default');
    const tileContent = tokenColour('accent-critical-tonal-content-default');
    const primary = tokenColour('text-primary');
    const subtle = tokenColour('text-subtle');
    const refSurface = tokenColour('neutral-tonal-surface-default');
    const refContent = tokenColour('neutral-tonal-content-default');
    await waitFor(() => {
      for (const state of ['Default', 'Retrying']) {
        const root = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
        const [tile, message, actions] = [...root.children] as HTMLElement[];
        const [title, description, details] = [...message.children] as HTMLElement[];
        expect(message.getAttribute('role')).toBe('alert');
        const code = details.querySelector('code')!;
        // 48 top and bottom, 24 sides; items 12 apart.
        expect([getComputedStyle(root).paddingTop, getComputedStyle(root).paddingLeft]).toEqual(['48px', '24px']);
        expect(getComputedStyle(root).rowGap).toBe('12px');
        // The tile: 48, round, the critical tonal pair, a 24px icon.
        expect(tile.getBoundingClientRect().width).toBe(48);
        expect(getComputedStyle(tile).borderRadius).not.toBe('0px');
        expect(getComputedStyle(tile).backgroundColor).toBe(tileSurface);
        expect(getComputedStyle(tile).color).toBe(tileContent);
        expect(tile.querySelector('svg')!.getBoundingClientRect().width).toBe(24);
        // Title/md-semibold in text.primary; Body/sm-regular and Caption/md in text.subtle.
        expect([getComputedStyle(title).fontSize, getComputedStyle(title).fontWeight, getComputedStyle(title).color]).toEqual(['20px', '600', primary]);
        expect([getComputedStyle(description).fontSize, getComputedStyle(description).color]).toEqual(['14px', subtle]);
        expect([getComputedStyle(details).fontSize, getComputedStyle(details).color]).toEqual(['12px', subtle]);
        // The reference: the neutral tonal pair, radius 4, monospace.
        expect([getComputedStyle(code).backgroundColor, getComputedStyle(code).color]).toEqual([refSurface, refContent]);
        expect(getComputedStyle(code).borderRadius).toBe('4px');
        expect(getComputedStyle(code).fontFamily).toMatch(/mono/i);
        // Actions 8px further down (20 from the details) and 8 apart.
        expect(actions.getBoundingClientRect().top - details.getBoundingClientRect().bottom).toBe(20);
        expect(getComputedStyle(actions).columnGap).toBe('8px');
      }
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
