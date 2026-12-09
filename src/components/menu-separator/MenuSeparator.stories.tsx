import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { cn } from '../../lib/cn';
import { MenuItem } from '../menu-item';
import { popoverSurface } from '../popover';
import { MenuSeparator } from './MenuSeparator';

const meta = {
  title: 'Components/MenuSeparator',
  component: MenuSeparator,
  parameters: {
    docs: {
      description: {
        component:
          'A line between groups of MenuItems, from the new CAF design (`.menu-sep`): 1px `stroke.subtle`, 6px above ' +
          'and below, 4px in from the sides. Put one before the destructive item. The arrow keys skip it.',
      },
    },
  },
  render: () => (
    <div role="menu" aria-label="Cost actions" className={cn(popoverSurface, 'flex w-64 flex-col')}>
      <MenuItem icon="edit">Edit</MenuItem>
      <MenuItem icon="copy">Duplicate</MenuItem>
      <MenuSeparator />
      <MenuItem icon="delete" destructive>
        Delete
      </MenuItem>
    </div>
  ),
} satisfies Meta<typeof MenuSeparator>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A token's computed colour in the current theme. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

const separator = (theme: 'light' | 'dark'): Story => ({
  name: theme === 'light' ? 'Light' : 'Dark',
  globals: { theme },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvas }) => {
    const sep = canvas.getByRole('separator');
    const style = getComputedStyle(sep);
    await expect([style.borderTopStyle, style.borderTopWidth, style.borderTopColor]).toEqual([
      'solid',
      '1px',
      tokenColour('stroke-subtle'),
    ]);
    await expect([style.marginTop, style.marginBottom, style.marginLeft, style.marginRight]).toEqual([
      '6px',
      '6px',
      '4px',
      '4px',
    ]);
    // Only the top border: 1px high.
    await expect(sep.getBoundingClientRect().height).toBe(1);
    // The menu's arrow keys skip it (MenuDropdown moves between [role="menuitem"] only).
    await expect(canvas.getAllByRole('menuitem')).toHaveLength(3);
  },
});

export const Light = separator('light');
export const Dark = separator('dark');
