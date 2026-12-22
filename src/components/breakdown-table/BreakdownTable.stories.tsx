import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { BreakdownTable, BreakdownTableRow } from './BreakdownTable';

const meta = {
  title: 'Components/BreakdownTable',
  component: BreakdownTable,
  subcomponents: { BreakdownTableRow },
  parameters: {
    docs: {
      description: {
        component:
          'How a cost is split, line by line, with a Total: the Breakdown tab of Cost detail. Put one ' +
          '`BreakdownTableRow` per line in it, and pass the formatted sum as `total`. When it is narrower than 448px, ' +
          'each period moves under its line and the Period column goes. For a list people open, sort or select, use ' +
          '`TableList`.',
      },
    },
  },
  args: {
    total: 'EUR 4,200.00',
    children: [
      <BreakdownTableRow
        key="venue"
        name="Venue hire"
        detail="Marketing, Events, Limassol"
        period="Nov 24 – Nov 25, 2026"
        amount="EUR 3,500.00"
      />,
      <BreakdownTableRow
        key="catering"
        name="Catering deposit"
        detail="Marketing, Events, Limassol"
        period="Nov 24 – Nov 25, 2026"
        amount="EUR 700.00"
      />,
    ],
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof BreakdownTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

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

/* 528 is the medium SideSheet's 576 less its 24px sides. */
const costDetail = (theme: 'light' | 'dark'): Story => ({
  name: `Cost detail — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: (args) => (
    <div className="w-144 bg-surface-base p-6">
      <BreakdownTable {...args} />
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark story would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = {
      primary: tokenColour('text-primary'),
      subtle: tokenColour('text-subtle'),
      line: tokenColour('stroke-subtle'),
      total: tokenColour('surface-neutral-faint'),
    };
    const table = within(canvasElement).getByRole('table', { name: 'Breakdown' });
    const t = within(table);
    await expect(t.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Line', 'Period', 'Amount']);
    // Each line, and the Total, is its row's header. The Total is in the footer.
    await expect(t.getByRole('rowheader', { name: /^Venue hire/ })).toBeVisible();
    const total = t.getByRole('rowheader', { name: 'Total' }).closest('tr')!;
    await expect(total.parentElement!.tagName).toBe('TFOOT');
    await expect(total).toHaveTextContent('EUR 4,200.00');
    await waitFor(() => {
      const style = (el: Element) => getComputedStyle(el);
      expect(style(t.getByText('Venue hire')).color).toBe(want.primary);
      expect(style(t.getByText('Venue hire')).fontWeight).toBe('400');
      expect(style(t.getAllByText('Marketing, Events, Limassol')[0]).color).toBe(want.subtle);
      const amount = t.getByText('EUR 3,500.00');
      expect([style(amount).fontWeight, style(amount).textAlign]).toEqual(['600', 'right']);
      expect([style(total).backgroundColor, style(total).fontWeight]).toEqual([want.total, '700']);
      const box = style(table.parentElement!);
      expect([box.borderTopWidth, box.borderTopColor, box.borderTopLeftRadius]).toEqual(['1px', want.line, '8px']);
      // The amounts, the Amount header and the Total end on one line, and nothing scrolls.
      const cells = [...table.querySelectorAll('tr > :last-child')].map((el) => el.getBoundingClientRect().right);
      expect(new Set(cells).size).toBe(1);
      expect(table.parentElement).not.toHaveAttribute('data-scrolls');
    });
  },
});

export const CostDetailLight = costDetail('light');
export const CostDetailDark = costDetail('dark');

/** The longest line of the design's costs: the name wraps, and the dates and the amount stay whole. */
export const LongLine: Story = {
  name: 'Long line',
  args: {
    total: 'EUR 1,188.00',
    children: (
      <BreakdownTableRow
        name="Team licence for the product design department, 12 seats"
        detail="Operations, Software, Remote"
        period="Nov 1, 2026 – Oct 31, 2027"
        amount="EUR 1,188.00"
      />
    ),
  },
  render: (args) => (
    <div className="w-132">
      <BreakdownTable {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole('table');
    const period = table.querySelector('tbody td')!;
    await waitFor(() => {
      expect(table.parentElement).not.toHaveAttribute('data-scrolls');
      expect(
        within(table)
          .getByText(/^Team licence/)
          .getBoundingClientRect().height,
      ).toBeGreaterThan(24);
      const range = document.createRange();
      range.selectNodeContents(period);
      expect(range.getClientRects()).toHaveLength(1);
    });
  },
};

/** On a phone: each period is under its line, and the amounts stay in view. */
export const Mobile: Story = {
  render: (args) => (
    <div className="p-4">
      <BreakdownTable {...args} />
    </div>
  ),
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { controls: { disable: true }, chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(window.matchMedia('(max-width: 439px)').matches).toBe(true));
    const table = within(canvasElement).getByRole('table');
    await waitFor(() => {
      expect(within(table).queryByRole('columnheader', { name: 'Period' })).toBeNull();
      expect(within(table).getByRole('rowheader', { name: /^Venue hire.*Nov 24 – Nov 25, 2026$/ })).toBeVisible();
      expect(table.parentElement).not.toHaveAttribute('data-scrolls');
      const right = table.getBoundingClientRect().right;
      for (const cell of table.querySelectorAll('tr > :last-child')) {
        expect(cell.getBoundingClientRect().right).toBe(right);
      }
    });
  },
};
