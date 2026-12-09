import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { cn } from '../../lib/cn';
import { MenuSeparator } from '../menu-separator';
import { popoverSurface } from '../popover';
import { MenuItem } from './MenuItem';

/* A menuitem lives in a menu: the stories put items on Menu / Dropdown's surface, in a role="menu". */
function Menu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="menu" aria-label={label} className={cn(popoverSurface, 'flex w-64 flex-col')}>
      {children}
    </div>
  );
}

const meta = {
  title: 'Components/MenuItem',
  component: MenuItem,
  parameters: {
    docs: {
      description: {
        component:
          'One action in a menu, from the new CAF design (Components board, **Menus and dialogs**): 36 high, radius 8, ' +
          'the brand tint on hover. `icon` puts a CAF icon before the label; `destructive` (red, last, after a ' +
          'MenuSeparator) is for an action that deletes or stops something; `disabled` is for one that can’t be taken ' +
          'now: it stays reachable with the arrow keys, and a click does nothing. The item the keyboard is on takes the ' +
          'hover look, plus the focus ring. It is a `<button role="menuitem">` outside the tab order: use it inside ' +
          'MenuDropdown or RowActionsMenu, which move focus between items and close when one is chosen.',
      },
    },
  },
  args: { children: 'Request adjustment', onClick: fn() },
  render: (args) => (
    <Menu label="Example">
      <MenuItem {...args} />
    </Menu>
  ),
} satisfies Meta<typeof MenuItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Clickable like any button. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Request adjustment' }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

/** Disabled: announced as unavailable, still focusable, and a click doesn't run the action. */
export const Disabled: Story = {
  args: { disabled: true, icon: 'retry', children: 'Retry' },
  play: async ({ args, canvas }) => {
    const item = canvas.getByRole('menuitem', { name: 'Retry' });
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(item);
    await expect(args.onClick).not.toHaveBeenCalled();
    item.focus();
    await expect(item).toHaveFocus();
  },
};

/* ── Every look × state, in Light and Dark ─────────────────────────────────
   Default, with an icon, Destructive and Disabled, at rest, on hover and with
   keyboard focus, on the menu's surface, with a separator before the
   destructive item. Hover and focus are forced with storybook-addon-pseudo-states
   and checked against the tokens. */

const STATES = [
  { state: 'default', label: 'At rest' },
  { state: 'hover', label: 'Hover' },
  { state: 'focus-visible', label: 'Keyboard focus' },
] as const;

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

/* The type a utility class sets: size, line height, weight. */
function utilityType(className: string) {
  const probe = document.createElement('span');
  probe.className = className;
  document.body.append(probe);
  const { fontSize, lineHeight, fontWeight } = getComputedStyle(probe);
  probe.remove();
  return { fontSize, lineHeight, fontWeight };
}

const types = (theme: 'light' | 'dark'): Story => ({
  name: `Types — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {STATES.map(({ state, label }) => (
        <div key={state} className="flex flex-col gap-2">
          <span className="text-caption-md-medium text-text-secondary">{label}</span>
          <Menu label={`Menu items, ${label.toLowerCase()}`}>
            <MenuItem data-pseudo={state} data-type="default" className="transition-none">
              Approve
            </MenuItem>
            <MenuItem icon="edit" data-pseudo={state} data-type="default" className="transition-none">
              Edit
            </MenuItem>
            <MenuItem icon="retry" disabled data-pseudo={state} data-type="disabled" className="transition-none">
              Retry
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon="delete" destructive data-pseudo={state} data-type="destructive" className="transition-none">
              Delete
            </MenuItem>
          </Menu>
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
      hover: ['[data-pseudo="hover"]'],
      focusVisible: ['[data-pseudo="focus-visible"]'],
    },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced Hover on
  // STORY_RENDERED, which comes after play (see Button's stories).
  afterEach: async ({ canvasElement }) => {
    const want = {
      panel: tokenColour('surface-elevated'),
      hover: tokenColour('action-secondary-surface-hover'),
      destructiveHover: tokenColour('accent-critical-tonal-surface-default'),
      default: tokenColour('text-primary'),
      icon: tokenColour('text-tertiary'),
      destructive: tokenColour('accent-critical-tonal-content-default'),
      disabled: tokenColour('text-disabled'),
      separator: tokenColour('stroke-subtle'),
      ring: tokenColour('stroke-focused'),
      type: utilityType('text-body-sm-regular'),
    };
    await waitFor(
      () => {
        for (const menu of canvasElement.querySelectorAll<HTMLElement>('[role="menu"]')) {
          const panel = getComputedStyle(menu);
          expect(panel.backgroundColor).toBe(want.panel);
          expect(panel.borderRadius).toBe('12px');
          // No gap between items (the separator brings its own 6px).
          expect(panel.rowGap).toBe('normal');
          const sep = getComputedStyle(menu.querySelector<HTMLElement>('[role="separator"]')!);
          expect([sep.borderTopWidth, sep.borderTopColor]).toEqual(['1px', want.separator]);
          expect([sep.marginTop, sep.marginLeft]).toEqual(['6px', '4px']);
        }
        const items = canvasElement.querySelectorAll<HTMLElement>('[role="menuitem"]');
        expect(items).toHaveLength(12);
        for (const item of items) {
          const style = getComputedStyle(item);
          const type = item.dataset.type;
          const lifted = item.dataset.pseudo !== 'default' && type !== 'disabled';
          // Hover and the keyboard's item: the brand tint (red tint on Destructive). Disabled never lifts.
          const fill = type === 'destructive' ? want.destructiveHover : want.hover;
          expect(style.backgroundColor).toBe(lifted ? fill : 'rgba(0, 0, 0, 0)');
          const label = type === 'default' ? want.default : type === 'destructive' ? want.destructive : want.disabled;
          expect(style.color).toBe(label);
          // The icon: text.tertiary on a default item; the label's colour on Destructive and Disabled.
          const icon = item.querySelector('svg');
          if (icon) expect(getComputedStyle(icon).color).toBe(type === 'default' ? want.icon : label);
          // The focus ring only on the keyboard's item: 2px stroke.focused, 2px out.
          if (item.dataset.pseudo === 'focus-visible') {
            expect([style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset]).toEqual([
              'solid',
              '2px',
              want.ring,
              '2px',
            ]);
          } else {
            expect(style.outlineStyle).toBe('none');
          }
          // Body/sm-regular; 8 / 12 padding; radius 8; at least 36 high; 8 between icon and label.
          expect({ fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight }).toEqual(want.type);
          expect(style.padding).toBe('8px 12px');
          expect(style.borderRadius).toBe('8px');
          expect(item.getBoundingClientRect().height).toBeGreaterThanOrEqual(36);
          expect(style.columnGap).toBe('8px');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const TypesLight = types('light');
export const TypesDark = types('dark');
