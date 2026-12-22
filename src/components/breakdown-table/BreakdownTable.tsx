import * as React from 'react';
import { cn } from '../../lib/cn';
import { TableHeaderCell } from '../table-header-cell';
import { TableHeaderRow } from '../table-header-row';
import { TableList } from '../table-list';

/**
 * BreakdownTable and BreakdownTableRow — how a cost is split: one row per
 * line, then the Total. From the Breakdown tab of Cost detail in the new CAF
 * design (`.bd`).
 *
 * - A real `<table>` (a TableList): each line's name is its row's header, so a
 *   screen reader says "Venue hire" with its amount. The Total is in the
 *   `<tfoot>`.
 * - It is denser than a list table, and its rows don't take a hover: there is
 *   nothing to open or select.
 * - Below 448px of its own width the Period column goes, and each period sits
 *   under its line, so the amounts stay in view. (The design scrolls the table
 *   sideways there, which hides them.) An amount too long even for that still
 *   scrolls, in TableList's region.
 * - The caller formats the amounts and adds up the total.
 *
 * Snapped from the design: text Body/sm (14px; design 13), the line's second
 * row Caption/md (12px; 13), header labels Caption/md-bold (12px; 11), cells
 * 12px at the sides (14) and 8px above and below (9), radius 8 (10).
 */
const pad = 'px-3 py-2';

export interface BreakdownTableProps extends Omit<React.TableHTMLAttributes<HTMLTableElement>, 'children'> {
  /** The table's name for screen readers. Default "Breakdown". */
  'aria-label'?: string;
  /** One `<BreakdownTableRow>` per line. */
  children: React.ReactNode;
  /** The sum of the lines, formatted, e.g. "EUR 4,200.00". */
  total: React.ReactNode;
  /** Goes on the box around the table. `ref` goes to the `<table>`. */
  className?: string;
}

export const BreakdownTable = React.forwardRef<HTMLTableElement, BreakdownTableProps>(function BreakdownTable(
  { 'aria-label': ariaLabel = 'Breakdown', children, total, className, ...props },
  ref,
) {
  return (
    <TableList
      ref={ref}
      aria-label={props['aria-labelledby'] ? undefined : ariaLabel}
      regionClassName={cn('@container rounded-8 border border-stroke-subtle bg-surface-base', className)}
      header={
        <TableHeaderRow className="bg-transparent">
          {/* Line takes the width that Period and Amount leave. */}
          <TableHeaderCell className={cn('h-auto w-full', pad)}>Line</TableHeaderCell>
          <TableHeaderCell className={cn('hidden h-auto @md:table-cell', pad)}>Period</TableHeaderCell>
          <TableHeaderCell className={cn('h-auto text-right', pad)}>Amount</TableHeaderCell>
        </TableHeaderRow>
      }
      footer={
        <tr className="bg-surface-neutral-faint text-body-sm-bold text-text-primary">
          <th scope="row" className={cn('text-left', pad)}>
            Total
          </th>
          <td className={cn('hidden @md:table-cell', pad)} />
          <td className={cn('text-right whitespace-nowrap tabular-nums', pad)}>{total}</td>
        </tr>
      }
      {...props}
    >
      {children}
    </TableList>
  );
});
BreakdownTable.displayName = 'BreakdownTable';

export interface BreakdownTableRowProps extends Omit<React.HTMLAttributes<HTMLTableRowElement>, 'children'> {
  /** What the line is for, e.g. "Venue hire". */
  name: React.ReactNode;
  /** Where it is charged: cost center, nature of service and location, e.g. "Marketing, Events, Limassol". */
  detail: React.ReactNode;
  /** The dates it covers, e.g. "Nov 24 – Nov 25, 2026". */
  period: React.ReactNode;
  /** Its amount, formatted, e.g. "EUR 3,500.00". */
  amount: React.ReactNode;
}

export const BreakdownTableRow = React.forwardRef<HTMLTableRowElement, BreakdownTableRowProps>(
  function BreakdownTableRow({ name, detail, period, amount, className, ...props }, ref) {
    return (
      <tr ref={ref} className={cn('border-b border-stroke-subtle align-baseline', className)} {...props}>
        <th scope="row" className={cn('text-left', pad)}>
          <span className="flex flex-col gap-0.5 text-caption-md-regular text-text-subtle">
            <span className="text-body-sm-regular break-words text-text-primary">{name}</span>
            <span>{detail}</span>
            {/* The narrow layout's period. Only one of the two shows, and a hidden one isn't read. */}
            <span className="@md:hidden">{period}</span>
          </span>
        </th>
        <td className={cn('hidden text-body-sm-regular whitespace-nowrap text-text-subtle @md:table-cell', pad)}>
          {period}
        </td>
        <td className={cn('text-right text-body-sm-semibold whitespace-nowrap text-text-primary tabular-nums', pad)}>
          {amount}
        </td>
      </tr>
    );
  },
);
BreakdownTableRow.displayName = 'BreakdownTableRow';
