import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../../components/button';
import { auditLog, costs } from '../fixtures';
import { CostsTable } from '../costs/CostsTable';
import { PageHeader } from '../../components/page-header';
import { AuditLogSheet } from './AuditLogs';

/* Pattern 08's costs: the library's 32430 (its six-line breakdown) and the rows around it. */
const ROWS = costs.slice(0, 4);

interface PageProps {
  /** Costs expanded at first. */
  expanded?: string[];
  /** The audit log open at first. */
  auditOpen?: boolean;
  /** Audit log entries whose changes show at first. */
  auditOpenIds?: string[];
  /** The audit log header's Refresh. */
  onRefresh?: () => void;
}

function CostsWithHistory({ expanded: initialExpanded = [], auditOpen = false, auditOpenIds, onRefresh }: PageProps) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const [audit, setAudit] = useState(auditOpen);
  return (
    <main className="flex flex-col gap-6 pb-64">
      <PageHeader
        title="Costs"
        actions={
          <Button variant="outlined" onClick={() => setAudit(true)}>
            View Audit Logs
          </Button>
        }
      />
      <CostsTable rows={ROWS} expandable expandedIds={expanded} onExpandedChange={setExpanded} />
      <AuditLogSheet
        open={audit}
        onClose={() => setAudit(false)}
        entries={auditLog}
        defaultOpenIds={auditOpenIds}
        onRefresh={onRefresh}
      />
    </main>
  );
}

const meta = {
  title: 'Patterns/Expand for details & change history',
  component: CostsWithHistory,
  parameters: {
    controls: { disable: true },
    docs: {
      story: { inline: false, height: '45rem' },
      description: {
        component:
          '**08 · Expand for details & change history** (Patterns – Admin, 526:5189): rows show a summary ' +
          '(TableAccountDetails) and open in place to reveal more, so the user keeps their place. The caret ' +
          '(TableExpandButton) opens a cost’s breakdown under its row; several rows can be open. View Audit Logs opens ' +
          'the log in a small SideSheet, with Refresh beside ×: a Timeline of who did what, by day. “Show changes” ' +
          'opens a Field / Before / After ChangeDiff under the entry. Built from CostsTable and the ' +
          'AuditLogTimeline composition (`src/patterns/expand-details/AuditLogs.tsx`).',
      },
    },
  },
} satisfies Meta<typeof CostsWithHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A record's reference as the screens print it ("#1882"), built so no literal reads as a hex colour to the lint. */
const ref = (id: string) => `#${id}`;

const costsTable = (canvasElement: HTMLElement) => within(canvasElement).getByRole('table', { name: 'Costs' }) as HTMLTableElement;
const rowOf = (table: HTMLTableElement, id: string) => table.querySelector<HTMLTableRowElement>(`tr[data-id="${id}"]`)!;

/** Steps 1–2: rows start collapsed; the caret opens the breakdown under the row and pushes the rows below down. */
export const ExpandForDetails: Story = {
  name: 'Expand for details',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = costsTable(canvasElement);

    // Step 1: each cost shows its account summary; nothing is open.
    const summary = rowOf(table, '32430');
    // Each Detail Label is a Label and a Value; the line reads as one.
    const lines = [...summary.querySelectorAll('p')].map((p) => p.textContent);
    for (const line of ['ID: 32430', 'Applicant: QA Test Bryan', 'Beneficiary name: Jane Doe', 'IBAN Account: 982389428934']) {
      await expect(lines).toContain(line);
      await expect(within(summary).getByText(line.slice(line.indexOf(': ') + 2))).toBeVisible();
    }
    await expect(within(summary).getByText('Recurring')).toBeVisible();
    for (const button of canvas.getAllByRole('button', { name: /^Show details for cost/ })) {
      await expect(button).toHaveAttribute('aria-expanded', 'false');
    }

    // Step 2: the caret opens the breakdown under the row; the next row moves down below it.
    const caret = canvas.getByRole('button', { name: 'Show details for cost 32430' });
    const nextTop = rowOf(table, '32411').getBoundingClientRect().top;
    await userEvent.click(caret);
    await expect(caret).toHaveAttribute('aria-expanded', 'true');
    const breakdown = canvas.getByRole('table', { name: 'Breakdown of cost 32430' });
    const details = breakdown.closest('tr')!;
    await expect(details.previousElementSibling).toBe(rowOf(table, '32430'));
    await expect(within(breakdown).getAllByRole('row')).toHaveLength(7);
    await expect(within(breakdown).getByText('Discovery workshop and requirements mapping')).toBeVisible();
    await expect(within(breakdown).getByText('EUR 1200')).toBeVisible();
    await expect(rowOf(table, '32411').getBoundingClientRect().top).toBeGreaterThanOrEqual(details.getBoundingClientRect().bottom);
    await expect(rowOf(table, '32411').getBoundingClientRect().top).toBeGreaterThan(nextTop);

    // Several rows can be open at once.
    await userEvent.click(canvas.getByRole('button', { name: 'Show details for cost 32431' }));
    await expect(canvas.getByRole('table', { name: 'Breakdown of cost 32431' })).toBeVisible();
    await expect(breakdown).toBeVisible();

    // From the keyboard, Enter closes it again; focus stays on the caret.
    caret.focus();
    await userEvent.keyboard('{Enter}');
    await expect(caret).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByRole('table', { name: 'Breakdown of cost 32430' })).not.toBeInTheDocument();
    await expect(caret).toHaveFocus();
    await expect(canvas.getByRole('table', { name: 'Breakdown of cost 32431' })).toBeVisible();
  },
};

/** Step 3: View Audit Logs → the log in a side sheet; Show changes opens a Before / After table under the entry. */
export const AuditLogsViewChanges: Story = {
  name: 'Audit log: show changes',
  args: { onRefresh: fn() },
  // The sheet it opens makes the docs page inert.
  tags: ['!autodocs'],
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: 'View Audit Logs' });
    await userEvent.click(opener);
    const sheet = await screen.findByRole('dialog', { name: 'Audit log' });
    await expect(getComputedStyle(sheet).maxWidth).toBe('448px');

    // The header's actions: Refresh, then ×, 4px apart. Refresh asks for the entries again.
    const actions = sheet.querySelector<HTMLElement>('[data-part="header-actions"]')!;
    const [refresh, close] = within(actions).getAllByRole('button');
    await expect(refresh).toHaveAccessibleName('Refresh');
    await expect(close).toHaveAccessibleName('Close');
    await expect(close.getBoundingClientRect().left - refresh.getBoundingClientRect().right).toBe(4);
    await userEvent.click(refresh);
    await expect(args.onRefresh).toHaveBeenCalledOnce();

    // Eight entries, under their days, newest first.
    const days = () => within(sheet).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    await expect(days()).toEqual(['Oct 8, 2026', 'Oct 7, 2026', 'Oct 6, 2026', 'Sep 24, 2026']);
    await expect(sheet.querySelectorAll('[data-id]')).toHaveLength(8);
    const entry = sheet.querySelector<HTMLElement>('[data-id="log-12"]')!;
    await expect(entry).toHaveTextContent(`Admin Account updated cost ${ref('32430')}`);
    await expect(within(entry).getByText('09:42')).toHaveAttribute('datetime', '2026-10-08T09:42');

    // Show changes: a Field / Before / After table under the entry. It fits the sheet.
    const show = within(entry).getByRole('button', { name: 'Show changes' });
    await userEvent.click(show);
    await expect(show).toHaveAttribute('aria-expanded', 'true');
    await expect(show).toHaveTextContent('Hide changes');
    const diff = within(entry).getByRole('table');
    await expect(within(diff).getByRole('rowheader', { name: 'Status' })).toBeVisible();
    await expect(diff.querySelector('del')).toHaveTextContent('Unknown');
    await expect(diff.querySelector('ins')).toHaveTextContent('Pending');
    const body = sheet.querySelector<HTMLElement>('[data-part="body"]')!;
    await expect(body.scrollWidth).toBe(body.clientWidth);

    // A deleted cost has nothing to compare: the sentence says it.
    const deleted = sheet.querySelector<HTMLElement>('[data-id="log-11"]')!;
    await expect(deleted).toHaveTextContent(`Maria Santos deleted cost ${ref('32418')}`);
    await expect(within(deleted).queryByRole('button')).toBeNull();

    // From the keyboard, Enter closes the changes again.
    show.focus();
    await userEvent.keyboard('{Enter}');
    await expect(show).toHaveAttribute('aria-expanded', 'false');
    await expect(within(entry).queryByRole('table')).toBeNull();

    // Pagination pages through the log, and the next page starts at its top.
    await userEvent.click(within(sheet).getByRole('button', { name: 'Next page' }));
    await expect(sheet.querySelectorAll('[data-id]')).toHaveLength(4);
    await expect(sheet.querySelector('[data-id="log-12"]')).toBeNull();
    await waitFor(() => expect(body.scrollTop).toBe(0));

    // Escape closes the sheet; focus goes back to View Audit Logs.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(opener).toHaveFocus();
  },
};

/** The sheet open, two entries showing their changes. */
export const AuditLogsOpen: Story = {
  name: 'Audit log open',
  args: { auditOpen: true, auditOpenIds: ['log-12', 'log-9'] },
  tags: ['!autodocs'],
  play: async () => {
    const sheet = await screen.findByRole('dialog', { name: 'Audit log' });
    await expect(within(sheet).getAllByRole('table')).toHaveLength(2);
  },
};

/** On a phone the sheet takes the full width, and nothing runs off the side. */
export const AuditLogsOnPhone: Story = {
  name: 'Audit log on a phone',
  args: { auditOpen: true, auditOpenIds: ['log-12', 'log-9'] },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { chromatic: { viewports: [320] } },
  tags: ['!autodocs'],
  play: async () => {
    await waitFor(() => expect(window.matchMedia('(max-width: 639px)').matches).toBe(true));
    const sheet = await screen.findByRole('dialog', { name: 'Audit log' });
    await waitFor(() => expect(sheet.getBoundingClientRect().width).toBe(document.documentElement.clientWidth));
    const body = sheet.querySelector<HTMLElement>('[data-part="body"]')!;
    await expect(body.scrollWidth).toBe(body.clientWidth);
  },
};

/** Dark: a cost expanded (Figma pins Table / Row – Cost to Dark). */
export const Dark: Story = {
  args: { expanded: ['32430'] },
  globals: { theme: 'dark' },
  // The theme is set on <html>, so a Dark story would flip the whole docs page.
  tags: ['!autodocs'],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('table', { name: 'Breakdown of cost 32430' })).toBeVisible();
  },
};

/** Dark: the audit log with its changes showing. */
export const AuditLogsDark: Story = {
  name: 'Audit log — Dark',
  args: { auditOpen: true, auditOpenIds: ['log-12', 'log-9'] },
  globals: { theme: 'dark' },
  tags: ['!autodocs'],
  play: async () => {
    const sheet = await screen.findByRole('dialog', { name: 'Audit log' });
    await expect(within(sheet).getAllByRole('table')).toHaveLength(2);
  },
};
