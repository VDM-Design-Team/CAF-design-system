import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { AVATAR_VARIANTS, Avatar, initials } from './Avatar';

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, Components board): a person’s or an organisation’s initials in a ' +
          '36px circle. `name` gives the initials; `variant` is `person` (the brand tint, default) or `org` (an ' +
          'inverted neutral). It sits beside the name it stands for, so it is hidden from screen readers. ' +
          '`initials(name)` takes the first letters of the first and last words.',
      },
    },
  },
  args: { name: 'Maria Santos' },
  argTypes: { variant: { control: 'radio', options: AVATAR_VARIANTS } },
} satisfies Meta<typeof Avatar>;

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

/** The person's initials, hidden from screen readers: the name beside it says the same. */
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const avatar = canvasElement.querySelector('[data-variant]')!;
    await expect(avatar).toHaveTextContent('MS');
    await expect(avatar).toHaveAttribute('aria-hidden', 'true');
  },
};

/** Beside a name, as in the users table: the row reads the name once. */
export const WithName: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <Avatar {...args} />
      <div className="flex flex-col">
        <span className="text-body-sm-semibold text-text-primary">{args.name}</span>
        <span className="text-caption-md-regular text-text-subtle">maria.santos@example.com · #1042</span>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Maria Santos')).toBeVisible();
    await expect(canvas.queryAllByText('MS', { ignore: '[aria-hidden="true"]' })).toHaveLength(0);
  },
};

/** `initials`: the first and last words' first letters, upper-cased; one word gives one letter. */
export const Initials: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar name="Maria dos Santos" />
      <Avatar name="ana" />
      <Avatar name="Émile Zola" />
      <Avatar name="Acme Logistics" variant="org" />
      <Avatar name="VDM" variant="org" />
    </div>
  ),
  parameters: { controls: { disable: true } },
  play: async () => {
    await expect(initials('Maria dos Santos')).toBe('MS');
    await expect(initials('ana')).toBe('A');
    await expect(initials('  Émile   Zola ')).toBe('ÉZ');
    await expect(initials('Acme Logistics')).toBe('AL');
    await expect(initials('')).toBe('');
  },
};

/* ── Both variants, in Light and Dark ─────────────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `Variants — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar name="Maria Santos" />
      <Avatar name="Acme Logistics" variant="org" />
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = {
      person: [tokenColour('surface-brand-faint'), tokenColour('text-brand-strong')],
      org: [tokenColour('surface-neutral-stronger'), tokenColour('text-inverted-primary')],
    };
    await waitFor(() => {
      for (const variant of AVATAR_VARIANTS) {
        const avatar = canvasElement.querySelector<HTMLElement>(`[data-variant="${variant}"]`)!;
        const style = getComputedStyle(avatar);
        // 36px round; the initials Body/sm-bold, centred.
        expect(avatar.getBoundingClientRect().width).toBe(36);
        expect(avatar.getBoundingClientRect().height).toBe(36);
        expect(style.borderTopLeftRadius).not.toBe('0px');
        expect(style.fontSize).toBe('14px');
        expect(style.fontWeight).toBe('700');
        expect(style.justifyContent).toBe('center');
        expect(style.backgroundColor).toBe(want[variant][0]);
        expect(style.color).toBe(want[variant][1]);
      }
    });
  },
});

export const VariantsLight = grid('light');
export const VariantsDark = grid('dark');
