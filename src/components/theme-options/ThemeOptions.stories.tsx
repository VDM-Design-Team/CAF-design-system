import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ThemeOption, ThemeOptions, type ThemeOptionTheme } from './ThemeOptions';

const meta = {
  title: 'Components/ThemeOptions',
  component: ThemeOptions,
  parameters: {
    docs: {
      description: {
        component:
          'The theme picker on Settings › Appearance (new CAF design): three radio cards, Light, Dark and System, ' +
          'each with a small picture of the app in that theme. A fieldset of native radios, so arrow keys move ' +
          'between the cards. Controlled: `value` and `onValueChange`. It never switches the theme itself; the ' +
          'app sets the `.dark` class on <html>, remembers the choice and, for System, follows ' +
          '`prefers-color-scheme`.\n\n' +
          'A card is surface.elevated with a stroke.default border, stroke.strong on Hover. Picked: a 2px ' +
          'stroke.brand.strong border and a check badge in action.primary. The pictures keep their own theme ' +
          'on either page theme, so they use core colours, not semantic ones. `ThemeOption` is one card.',
      },
    },
  },
  args: { value: 'light', onValueChange: fn() },
  decorators: [
    (Story) => (
      <div className="w-2xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ThemeOptions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A click on a card calls `onValueChange` with its theme. Each radio is described by its hint. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const group = canvas.getByRole('group', { name: 'Theme' });
    await expect(group).toBeInTheDocument();
    const light = canvas.getByRole('radio', { name: 'Light' });
    await expect(light).toBeChecked();
    await expect(light).toHaveAccessibleDescription('Bright and clear');
    await expect(canvas.getByRole('radio', { name: 'System' })).toHaveAccessibleDescription('Match this device');
    await userEvent.click(canvas.getByText('Dark'));
    await expect(args.onValueChange).toHaveBeenCalledWith('dark');
  },
};

function Controlled() {
  const [theme, setTheme] = React.useState<ThemeOptionTheme>('system');
  return (
    <div className="flex flex-col gap-3">
      <ThemeOptions value={theme} onValueChange={setTheme} />
      <p role="status" className="text-caption-md-regular text-text-secondary">
        Picked: {theme}
      </p>
    </div>
  );
}

/** Arrow keys move between the cards and pick; the check badge follows. */
export const Keyboard: Story = {
  render: () => <Controlled />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas, canvasElement }) => {
    const badge = (theme: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-theme-option="${theme}"] [data-theme-check]`)!;
    await expect(badge('system')).toBeVisible();
    await expect(badge('light')).not.toBeVisible();

    await userEvent.tab();
    await expect(canvas.getByRole('radio', { name: 'System' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    const dark = canvas.getByRole('radio', { name: 'Dark' });
    await expect(dark).toHaveFocus();
    await expect(dark).toBeChecked();
    await expect(canvas.getByRole('status')).toHaveTextContent('Picked: dark');
    await expect(badge('dark')).toBeVisible();
    await expect(badge('system')).not.toBeVisible();
  },
};

/* Storybook's own "Small mobile" viewport (320 × 568); Chromatic and test:static use chromatic.viewports. */
const MOBILE = { value: 'mobile1', isRotated: false } as const;

/** On a phone the cards stack, each the full width. */
export const Narrow: Story = {
  globals: { viewport: MOBILE },
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    const cards = [...canvasElement.querySelectorAll<HTMLElement>('[data-theme-option]')].map((c) =>
      c.getBoundingClientRect(),
    );
    await expect(cards).toHaveLength(3);
    for (const card of cards) await expect(card.left).toBe(cards[0].left);
    await expect(cards[1].top).toBeGreaterThan(cards[0].bottom);
    await expect(cards[0].right).toBeLessThanOrEqual(window.innerWidth);
  },
};

/* ── States, in Light and Dark ────────────────────────────────────────────
   Hover and Focus are forced with storybook-addon-pseudo-states: data-* props go to the radio,
   so Hover targets the card around it. */

/* A utility's computed value, measured on a probe in the page's theme. */
function classValue(
  className: string,
  property: 'borderColor' | 'backgroundColor' | 'backgroundImage' | 'boxShadow' | 'color',
) {
  const probe = document.createElement('div');
  probe.className = className;
  document.body.append(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}

const STATES = [
  { key: 'default', heading: 'Default', theme: 'light', checked: false },
  { key: 'hover', heading: 'Hover', theme: 'light', checked: false },
  { key: 'picked', heading: 'Picked', theme: 'dark', checked: true },
  {
    key: 'picked-focus',
    heading: 'Picked, Focus',
    theme: 'system',
    checked: true,
  },
] as const;

/* What each picture's canvas and sidebar must be, in either page theme. */
const PICTURE = {
  light: { canvas: 'bg-slate-50', side: 'bg-slate-900' },
  dark: { canvas: 'bg-slate-900', side: 'bg-slate-950' },
} as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // No transition in the grid, so the check reads the end colour.
    <div className="grid grid-cols-2 gap-6 [&_label]:transition-none">
      {STATES.map(({ key, heading, theme: card, checked }) => (
        <div key={key} className="flex flex-col gap-2">
          <p className="text-caption-md-medium text-text-secondary">{heading}</p>
          {/* Its own name, so each card keeps its own checked state. */}
          <ThemeOption
            theme={card}
            name={`state-${key}`}
            defaultChecked={checked}
            data-state={key}
            data-pseudo={key === 'hover' ? 'hover' : key === 'picked-focus' ? 'focus-visible' : undefined}
          />
        </div>
      ))}
    </div>
  ),
  args: { value: 'light' },
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: 'body',
      hover: ['label:has(> [data-pseudo="hover"])'],
      focusVisible: ['[data-pseudo="focus-visible"]'],
    },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = {
      fill: classValue('bg-surface-elevated', 'backgroundColor'),
      border: classValue('border border-neutral-outline-border-default', 'borderColor'),
      hover: classValue('border border-stroke-brand-strong', 'borderColor'),
      picked: classValue('border border-stroke-brand-strong', 'borderColor'),
      ring: classValue('ring-1 ring-stroke-brand-strong', 'boxShadow'),
      focus: classValue('text-stroke-focused', 'color'),
      badge: classValue('bg-action-primary-surface-default', 'backgroundColor'),
      badgeIcon: classValue('text-action-primary-content-default', 'color'),
      label: classValue('text-text-primary', 'color'),
      hint: classValue('text-text-secondary', 'color'),
      lightCanvas: classValue(PICTURE.light.canvas, 'backgroundColor'),
      lightSide: classValue(PICTURE.light.side, 'backgroundColor'),
      darkCanvas: classValue(PICTURE.dark.canvas, 'backgroundColor'),
      darkSide: classValue(PICTURE.dark.side, 'backgroundColor'),
      // The page's own theme, for its picture.
      canvas: classValue('bg-surface-canvas', 'backgroundColor'),
      sidebar: classValue('bg-neutral-sidebar-surface-default', 'backgroundColor'),
      text: classValue('bg-text-primary', 'backgroundColor'),
      stroke: classValue('bg-stroke-default', 'backgroundColor'),
      action: classValue('bg-action-primary-surface-default', 'backgroundColor'),
    };
    await waitFor(
      () => {
        for (const { key, theme: card, checked } of STATES) {
          const input = canvasElement.querySelector<HTMLInputElement>(`[data-state="${key}"]`)!;
          const label = input.closest('label')!;
          const style = getComputedStyle(label);
          expect(input.checked).toBe(checked);
          expect(style.backgroundColor).toBe(want.fill);
          expect(style.borderRadius).toBe('12px');
          expect(style.borderTopColor).toBe(checked ? want.picked : key === 'hover' ? want.hover : want.border);
          expect(style.boxShadow).toBe(checked ? want.ring : 'none');
          if (key === 'picked-focus') {
            expect(style.outlineStyle).toBe('solid');
            expect(style.outlineWidth).toBe('2px');
            expect(style.outlineColor).toBe(want.focus);
          } else {
            expect(style.outlineStyle).toBe('none');
          }
          const badge = label.querySelector<HTMLElement>('[data-theme-check]')!;
          expect(getComputedStyle(badge).display).toBe(checked ? 'flex' : 'none');
          if (checked) {
            expect(getComputedStyle(badge).backgroundColor).toBe(want.badge);
            expect(getComputedStyle(badge).color).toBe(want.badgeIcon);
            expect(badge.getBoundingClientRect().width).toBe(24);
          }
          const [name, hint] = label.querySelectorAll<HTMLElement>(':scope > span:last-child > span');
          expect(getComputedStyle(name).color).toBe(want.label);
          expect(getComputedStyle(hint).color).toBe(want.hint);
          // The picture keeps its own theme whatever the page's.
          const picture = label.querySelector<HTMLElement>('[data-theme-preview]')!;
          expect(picture.getBoundingClientRect().height).toBe(80);
          const [side, canvas] = picture.children as unknown as HTMLElement[];
          if (card === 'system') {
            const image = getComputedStyle(canvas).backgroundImage;
            expect(image).toContain(want.lightCanvas);
            expect(image).toContain(want.darkCanvas);
          } else {
            expect(getComputedStyle(canvas).backgroundColor).toBe(
              card === 'light' ? want.lightCanvas : want.darkCanvas,
            );
            expect(getComputedStyle(side).backgroundColor).toBe(card === 'light' ? want.lightSide : want.darkSide);
          }
        }
        // The picture of the page's own theme has that theme's colours, so its core colours can't drift from
        // the tokens: canvas, sidebar, title, two lines and the button.
        const own = canvasElement.querySelector<HTMLElement>(`[data-theme-preview="${theme}"]`)!;
        const [side, canvas] = own.children as unknown as HTMLElement[];
        const bg = (el: Element) => getComputedStyle(el).backgroundColor;
        expect([bg(canvas), bg(side), ...[...canvas.children].map(bg)]).toEqual([
          want.canvas,
          want.sidebar,
          want.text,
          want.stroke,
          want.stroke,
          want.action,
        ]);
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
