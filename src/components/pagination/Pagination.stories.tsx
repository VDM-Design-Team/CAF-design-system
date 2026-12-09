import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Pagination, pageWindow } from './Pagination';

const meta = {
  title: 'Components/Pagination',
  component: Pagination,
  parameters: {
    docs: {
      description: {
        component:
          'The pager under a table, from the new CAF design. On the left, what’s showing: with `total` (and ' +
          '`pageSize`, `noun`) “Showing 1–10 of 124 costs”, otherwise “Page 2 of 13”; `pageInfo` replaces it and ' +
          '`showPageInfo={false}` hides it. On the right, “Rows per page” when `onPageSizeChange` is given, then ' +
          'Previous, the page numbers with a … gap, and Next. When the pager is narrow (under 576px: a container ' +
          'query, so it follows the table), the numbers hide and “Page 2 of 13” sits between the arrows. Controls ' +
          'are 44 high on a touch screen. `onPageChange` gets the page to show.',
      },
    },
  },
  args: { page: 1, pageCount: 25, onPageChange: fn() },
  decorators: [(Story) => <div className="pb-48"><Story /></div>],
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Page 1 of 25: Previous is disabled; 1 is the current page. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(canvas.getByRole('button', { name: 'Page 3' }));
    await expect(args.onPageChange).toHaveBeenLastCalledWith(3);
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await expect(args.onPageChange).toHaveBeenLastCalledWith(2);
  },
};

function Stateful({ pageCount }: { pageCount: number }) {
  const [page, setPage] = useState(1);
  return <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />;
}

/** Click through it: the window of numbers moves with the page, with a … gap at either end. */
export const ClickThrough: Story = {
  render: () => <Stateful pageCount={25} />,
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: 'Next page' });
    for (let i = 0; i < 9; i++) await userEvent.click(next);
    await expect(canvas.getByText('Page 10 of 25')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Page 10' })).toHaveAttribute('aria-current', 'page');
    // 1 … 9 10 11 … 25
    const pages = canvas.getAllByRole('button', { name: /^Page \d+$/ }).map((b) => b.textContent);
    await expect(pages).toEqual(['1', '9', '10', '11', '25']);
    await userEvent.click(canvas.getByRole('button', { name: 'Page 25' }));
    await expect(canvas.getByRole('button', { name: 'Next page' })).toBeDisabled();
  },
};

/** The window at the start, in the middle and at the end, and a short table with no gap. */
export const Windows: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {/* Several bars on one page each need their own name (axe: landmark-unique). */}
      <Pagination {...args} page={1} pageCount={25} aria-label="Pagination, first page" />
      <Pagination {...args} page={12} pageCount={25} aria-label="Pagination, middle page" />
      <Pagination {...args} page={25} pageCount={25} aria-label="Pagination, last page" />
      <Pagination {...args} page={2} pageCount={4} showPageInfo={false} aria-label="Pagination, short table" />
    </div>
  ),
  parameters: { controls: { disable: true } },
  play: async () => {
    await expect(pageWindow(1, 25)).toEqual([1, 2, 3, 4, 5, 'gap', 25]);
    await expect(pageWindow(12, 25)).toEqual([1, 'gap', 11, 12, 13, 'gap', 25]);
    await expect(pageWindow(25, 25)).toEqual([1, 'gap', 21, 22, 23, 24, 25]);
    await expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
  },
};

function CostsPager({ total = 124 }: { total?: number }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  return (
    <Pagination
      page={page}
      pageCount={Math.ceil(total / pageSize)}
      onPageChange={setPage}
      total={total}
      pageSize={pageSize}
      noun="costs"
      onPageSizeChange={(size) => {
        setPageSize(size);
        setPage(1);
      }}
    />
  );
}

/** The Costs table's pager: “Showing 1–10 of 124 costs”, Rows per page, and the pages. A new page size goes back to page 1. */
export const WithTotal: Story = {
  render: () => <CostsPager />,
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'Pagination' });
    await expect(nav.querySelector('p')).toHaveTextContent('Showing 1–10 of 124 costs');
    await userEvent.click(canvas.getByRole('button', { name: 'Page 3' }));
    await expect(nav.querySelector('p')).toHaveTextContent('Showing 21–30 of 124 costs');
    await expect(canvas.getByRole('button', { name: 'Page 13' })).toBeInTheDocument();

    // Rows per page: 25 → 5 pages, back on page 1.
    await userEvent.click(canvas.getByRole('combobox', { name: 'Rows per page' }));
    await userEvent.click(await within(document.body).findByRole('option', { name: '25' }));
    await waitFor(() => expect(nav.querySelector('p')).toHaveTextContent('Showing 1–25 of 124 costs'));
    const pages = canvas.getAllByRole('button', { name: /^Page \d+$/ }).map((b) => b.textContent);
    await expect(pages).toEqual(['1', '2', '3', '4', '5']);
    // Previous and Next carry their words when there's room.
    await expect(canvas.getByRole('button', { name: 'Previous page' })).toHaveTextContent('Previous');
    await expect(canvas.getByRole('button', { name: 'Next page' })).toHaveTextContent('Next');
  },
};

/** One page: no arrows or numbers, only what's showing. */
export const OnePage: Story = {
  args: { page: 1, pageCount: 1, total: 7, noun: 'drafts' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Showing/)).toHaveTextContent('Showing 1–7 of 7 drafts');
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

/** Over 1,000 rows: the range takes thousands separators, as the total does. */
export const LargeTotal: Story = {
  args: { page: 101, pageCount: 601, total: 6003, noun: 'costs' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('nav p')).toHaveTextContent('Showing 1,001–1,010 of 6,003 costs');
  },
};

/** An empty list says so instead of “Showing 0–0 of 0”. */
export const Empty: Story = {
  args: { page: 1, pageCount: 1, total: 0, noun: 'costs' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('nav p')).toHaveTextContent(/^No costs$/);
  },
};

/**
 * In a narrow table (here 320 wide): the numbers and the words on the arrows hide, and “Page 3 of 13” sits
 * between them. It follows the pager's own width, not the window's.
 */
export const Narrow: Story = {
  args: { page: 3, pageCount: 13, total: 124, noun: 'costs' },
  render: (args) => (
    <div className="w-80">
      <Pagination {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Page 3', hidden: true })).not.toBeVisible();
    await expect(canvas.getByText('Page 3 of 13')).toBeVisible();
    const previous = canvas.getByRole('button', { name: 'Previous page' });
    await expect(within(previous).getByText('Previous')).not.toBeVisible();
    await expect(previous.getBoundingClientRect().width).toBe(36);
  },
};

/* A token's computed colour in the current theme. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

const themed = (theme: 'light' | 'dark'): Story => ({
  name: theme === 'light' ? 'Light' : 'Dark',
  args: { page: 2, pageCount: 13, total: 124, noun: 'costs', onPageSizeChange: fn() },
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark story would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const info = canvasElement.querySelector('nav p')!;
    // Body/sm-regular in text.subtle; the numbers semibold in text.primary.
    await expect(getComputedStyle(info).color).toBe(tokenColour('text-subtle'));
    for (const strong of info.querySelectorAll('strong')) {
      await expect(getComputedStyle(strong).color).toBe(tokenColour('text-primary'));
      await expect(getComputedStyle(strong).fontWeight).toBe('600');
    }
    await expect(info).toHaveAttribute('aria-live', 'polite');
  },
});
export const Light = themed('light');
export const Dark = themed('dark');
