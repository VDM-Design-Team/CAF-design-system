import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Breadcrumb, BreadcrumbLink, BreadcrumbPage } from './Breadcrumb';

const meta = {
  title: 'Components/Breadcrumb',
  component: Breadcrumb,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, Components board): the trail above a detail page’s title. ' +
          '`Breadcrumb` is a `<nav aria-label="Breadcrumb">` with an ordered list; a chevron goes between its ' +
          'steps. `BreadcrumbLink` is a step back (`as` takes a router’s `Link`); `BreadcrumbPage` is the page ' +
          'you are on (`aria-current="page"`).',
      },
    },
  },
  args: { children: null },
  render: () => (
    <Breadcrumb>
      <BreadcrumbLink href="#disputes">Disputes</BreadcrumbLink>
      <BreadcrumbPage>DSP-1042</BreadcrumbPage>
    </Breadcrumb>
  ),
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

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

/** The dispute detail's trail: a link back to Disputes, then the current dispute. */
export const Playground: Story = {
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    const items = within(nav).getAllByRole('listitem');
    await expect(items).toHaveLength(2);
    await expect(canvas.getByRole('link', { name: 'Disputes' })).toHaveAttribute('href', '#disputes');
    const page = canvas.getByText('DSP-1042');
    await expect(page).toHaveAttribute('aria-current', 'page');
    await expect(page.closest('a')).toBeNull();
    // One chevron, between the two steps, hidden from screen readers.
    const chevrons = nav.querySelectorAll('svg');
    await expect(chevrons).toHaveLength(1);
    await expect(chevrons[0].getBoundingClientRect().width).toBe(16);
    await expect(items[1]).toContainElement(chevrons[0] as unknown as HTMLElement);
  },
};

/* A stand-in for a router's Link: it renders an <a> and marks itself. */
const RouterLink = React.forwardRef<HTMLAnchorElement, { to: string; children: React.ReactNode }>(
  function RouterLink({ to, children, ...props }, ref) {
    return (
      <a ref={ref} href={to} data-router-link="" {...props}>
        {children}
      </a>
    );
  },
);

/** Three steps, with a router's `Link` through `as`; the first step is plain text, as on the Components board. */
export const WithRouterLink: Story = {
  render: () => (
    <Breadcrumb>
      <span>Admin</span>
      <BreadcrumbLink as={RouterLink} to="/costs">
        Costs
      </BreadcrumbLink>
      <BreadcrumbPage>Cost #4821</BreadcrumbPage>
    </Breadcrumb>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'Costs' });
    await expect(link).toHaveAttribute('data-router-link');
    await expect(link).toHaveAttribute('href', '/costs');
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await userEvent.tab();
    await expect(link).toHaveFocus();
  },
};

/** A long trail wraps onto a second line instead of running off a phone's screen. */
export const LongTrail: Story = {
  render: () => (
    <div className="w-64">
      <Breadcrumb>
        <BreadcrumbLink href="#costs">Costs</BreadcrumbLink>
        <BreadcrumbLink href="#recurring">Recurring costs</BreadcrumbLink>
        <BreadcrumbPage>Office rent, Manila — quarterly</BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const nav = canvas.getByRole('navigation');
    await expect(nav.getBoundingClientRect().height).toBeGreaterThan(20);
    await expect(nav.scrollWidth).toBeLessThanOrEqual(canvasElement.querySelector('.w-64')!.clientWidth);
  },
};

/* ── Rest, Hover and Focus, in Light and Dark ─────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // pointer-events-none: the checks read resting colours, so a pointer left where the
    // previous story put it mustn't hover a Rest link.
    <div className="pointer-events-none flex flex-col gap-4">
      {(['Rest', 'Hover', 'Focus'] as const).map((state) => (
        <Breadcrumb key={state} aria-label={`Breadcrumb, ${state}`}>
          <BreadcrumbLink
            href="#disputes"
            data-state={state}
            data-pseudo={state === 'Hover' ? 'hover' : state === 'Focus' ? 'focus-visible' : undefined}
            // No colour transition in the grid, so the check reads the end colour.
            className="transition-none"
          >
            Disputes
          </BreadcrumbLink>
          <BreadcrumbPage>DSP-1042</BreadcrumbPage>
        </Breadcrumb>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-pseudo="hover"]'],
      focusVisible: ['[data-pseudo="focus-visible"]'],
    },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced states on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const subtle = tokenColour('text-subtle');
    const primary = tokenColour('text-primary');
    const ring = tokenColour('stroke-focused');
    await waitFor(() => {
      for (const state of ['Rest', 'Hover', 'Focus']) {
        const link = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
        const style = getComputedStyle(link);
        // The step: Body/sm-regular, text.subtle; hovered, text.primary and underlined.
        expect(style.fontSize).toBe('14px');
        expect(style.fontWeight).toBe('400');
        expect(style.color).toBe(state === 'Hover' ? primary : subtle);
        expect(style.textDecorationLine).toBe(state === 'Hover' ? 'underline' : 'none');
        // Keyboard focus: the 2px stroke.focused ring, 2px out.
        if (state === 'Focus') {
          expect(style.outlineStyle).toBe('solid');
          expect(style.outlineWidth).toBe('2px');
          expect(style.outlineColor).toBe(ring);
        } else expect(style.outlineStyle).toBe('none');
        // The chevron: text.subtle; 6px from each step.
        const item = link.closest('li')!.nextElementSibling!;
        const chevron = item.querySelector('svg')!;
        expect(getComputedStyle(chevron).color).toBe(subtle);
        expect(chevron.getBoundingClientRect().left - link.getBoundingClientRect().right).toBe(6);
        // The page: Body/sm-semibold, text.primary.
        const page = item.querySelector<HTMLElement>('[aria-current="page"]')!;
        expect(getComputedStyle(page).color).toBe(primary);
        expect(getComputedStyle(page).fontWeight).toBe('600');
        expect(page.getBoundingClientRect().left - chevron.getBoundingClientRect().right).toBe(6);
      }
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
