import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Stat, Stats, STAT_TONES } from './Stats';

const meta = {
  title: 'Components/Stats',
  component: Stats,
  parameters: {
    docs: {
      description: {
        component:
          'The row of totals above a list (new CAF design: Exports, Announcements). `Stats` is a `<dl>`; each `Stat` ' +
          'is a card with its label (`<dt>`) and value (`<dd>`). `tone` adds a dot before the label in that accent ' +
          'colour. The cards share the width, at least 128px each, wrap when there is no room, and stack on a ' +
          'phone. It replaces StatCard’s icon tiles; StatCard and StatRow stay for screens that still use them.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-4xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Stats>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Exports row: Total, then Ready, Preparing and Failed with their dots. Each label is paired with its value. */
export const Exports: Story = {
  render: (args) => (
    <Stats {...args}>
      <Stat label="Total exports" value={27} />
      <Stat label="Ready" value={23} tone="success" />
      <Stat label="Preparing" value={1} tone="warning" />
      <Stat label="Failed" value={3} tone="critical" />
    </Stats>
  ),
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector('dl')!;
    const terms = [...list.querySelectorAll('dt')].map((dt) => dt.textContent);
    const values = [...list.querySelectorAll('dd')].map((dd) => dd.textContent);
    await expect(terms).toEqual(['Total exports', 'Ready', 'Preparing', 'Failed']);
    await expect(values).toEqual(['27', '23', '1', '3']);
    // Each dt and its dd share a card, so they're read together.
    for (const dt of list.querySelectorAll('dt')) await expect(dt.nextElementSibling?.tagName).toBe('DD');
    // Total has no dot; the dots are decorative.
    const dots = list.querySelectorAll('[data-stat-dot]');
    await expect(dots).toHaveLength(3);
    for (const d of dots) await expect(d).toHaveAttribute('aria-hidden', 'true');
    // Four on one line, equally wide and as tall as each other.
    const cards = [...list.children].map((c) => c.getBoundingClientRect());
    for (const c of cards) {
      await expect(c.top).toBe(cards[0].top);
      await expect(Math.round(c.width)).toBe(Math.round(cards[0].width));
      await expect(c.height).toBe(cards[0].height);
    }
  },
};

/** Values can be text: the Announcements row's latest version and date. */
export const Announcements: Story = {
  render: () => (
    <Stats>
      <Stat label="Announcements" value={12} />
      <Stat label="Latest version" value="2.5.6" />
      <Stat label="Last published" value="Aug 10, 2026" />
    </Stats>
  ),
  play: async ({ canvasElement }) => {
    const list = within(canvasElement.querySelector('dl')!);
    await expect(list.getByText('Aug 10, 2026').tagName).toBe('DD');
  },
};

/* Storybook's own "Small mobile" viewport (320 × 568); Chromatic and test:static use chromatic.viewports. */
const MOBILE = { value: 'mobile1', isRotated: false } as const;

/** On a phone the cards stack, each the full width. */
export const Narrow: Story = {
  ...Exports,
  globals: { viewport: MOBILE },
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    const cards = [...canvasElement.querySelector('dl')!.children].map((c) => c.getBoundingClientRect());
    await expect(cards).toHaveLength(4);
    for (let i = 1; i < cards.length; i++) {
      await expect(cards[i].left).toBe(cards[0].left);
      await expect(cards[i].top).toBeGreaterThan(cards[i - 1].bottom);
    }
    await expect(cards[0].right).toBeLessThanOrEqual(window.innerWidth);
  },
};

/* ── Every tone, in Light and Dark ───────────────────────────────────────── */

/* A utility's computed value, measured on a probe in the page's theme. */
function classValue(className: string, property: 'backgroundColor' | 'color' | 'boxShadow') {
  const probe = document.createElement('div');
  probe.className = className;
  document.body.append(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `Tones — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <Stats>
      <Stat label="No tone" value={27} data-tone="none" />
      {STAT_TONES.map((tone) => (
        <Stat
          key={tone}
          label={tone[0].toUpperCase() + tone.slice(1)}
          value={STAT_TONES.indexOf(tone) + 1}
          tone={tone}
          data-tone={tone}
        />
      ))}
    </Stats>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = {
      fill: classValue('bg-surface-base', 'backgroundColor'),
      edge: classValue('inset-ring inset-ring-stroke-subtle', 'boxShadow'),
      label: classValue('text-text-secondary', 'color'),
      value: classValue('text-text-primary', 'color'),
      dot: Object.fromEntries(
        STAT_TONES.map((t) => [t, classValue(`bg-accent-${t}-filled-surface-default`, 'backgroundColor')]),
      ),
    };
    await waitFor(() => {
      const cards = canvasElement.querySelectorAll<HTMLElement>('[data-tone]');
      expect(cards).toHaveLength(STAT_TONES.length + 1);
      for (const card of cards) {
        const style = getComputedStyle(card);
        expect(style.backgroundColor).toBe(want.fill);
        expect(style.boxShadow).toBe(want.edge);
        expect(style.borderRadius).toBe('12px');
        expect(style.paddingTop).toBe('20px');
        expect(style.paddingLeft).toBe('20px');
        const dt = card.querySelector('dt')!;
        const dd = card.querySelector('dd')!;
        expect(getComputedStyle(dt).color).toBe(want.label);
        expect(getComputedStyle(dt).fontWeight).toBe('600');
        expect(getComputedStyle(dd).color).toBe(want.value);
        expect(getComputedStyle(dd).fontWeight).toBe('700');
        expect(getComputedStyle(dd).fontVariantNumeric).toBe('tabular-nums');
        expect(dd.getBoundingClientRect().top - dt.getBoundingClientRect().bottom).toBe(4);
        const dot = card.querySelector<HTMLElement>('[data-stat-dot]');
        const tone = card.dataset.tone!;
        if (tone === 'none') expect(dot).toBeNull();
        else {
          expect(getComputedStyle(dot!).backgroundColor).toBe(want.dot[tone]);
          expect(dot!.getBoundingClientRect().width).toBe(8);
        }
      }
    });
  },
});

export const TonesLight = grid('light');
export const TonesDark = grid('dark');
