import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../icon';

/**
 * TableHeaderCell — built from the CAF Figma library, page "Table":
 * `Table / Header Cell` (Sortable × Sort, with a Label). It is a
 * `<th scope="col">`: put it in the header row of a real `<table>`, so
 * screen readers announce each body cell with its column.
 *
 * Figma → code:
 * - Label    → `children`.
 * - Sortable → `sortable`. A sortable header is a `<button>` that calls
 *   `onSort`; the table owns the sort order. Off by default, because a
 *   sortable header needs a handler (Figma's default variant is sortable).
 * - Sort     → `sort`: none (default), ascending or descending. A sorted
 *   column also sets `aria-sort` on the `<th>`.
 *
 * Restyled for the new CAF design (Dec 2026; Components board, "Tables",
 * `.tbl th` and `.th-b`):
 * - The label is Caption/md-bold (12 / 700), upper case, in `text.subtle`;
 *   a sorted column's label is `text.primary`.
 * - A sortable label is a 28px button (design: 30) with 8px at the sides,
 *   pulled 8px left so its text lines up with the column (and 4px into the
 *   padding above and below, so the row stays 44), radius 6. On hover it
 *   takes `neutral.tonal.surface.default` and the label and arrows turn
 *   `text.primary`.
 * - The arrows are CAF Icons at 16px: sort (both chevrons faint),
 *   sort-ascending and sort-descending (one chevron strong).
 * - Sorting cycles ascending → descending → back to the table's own order:
 *   `nextSort(sort)` gives the next one.
 * The cell has no fill or border: the header row draws those. Where code
 * departs from Figma, up to 1.2.0, the reason is in docs/figma-sync.md
 * ("TableHeaderCell").
 *
 * Padding: the component's own 6px (space.6). Inside a TableHeaderRow it
 * takes the rows' cell padding instead, space.16 at the sides and space.12
 * above and below, and is 44 high (the design's header row), so the labels
 * line up with the TableCells under them.
 */

export type TableSort = 'none' | 'ascending' | 'descending';

/** Provided by TableHeaderRow: its Header Cells take the rows' cell padding. Not exported from the package. */
export const TableHeaderRowContext = React.createContext(false);

/* Figma's sort glyphs: ArrowsDownUp, ArrowUp, ArrowDown. */
const ARROW: Record<TableSort, IconName> = { none: 'sort', ascending: 'sort-ascending', descending: 'sort-descending' };

/** The next sort when a header is clicked: ascending, then descending, then none (the table's own order). */
export function nextSort(sort: TableSort = 'none'): TableSort {
  return sort === 'none' ? 'ascending' : sort === 'ascending' ? 'descending' : 'none';
}

const sortButton = [
  // flex, not inline-flex: inline content would sit on the <th>'s line box and add height.
  'group/sort -ms-2 -my-1 flex h-7 w-fit cursor-pointer items-center gap-1.5 rounded-6 px-2 text-left',
  'transition-colors hover:bg-neutral-tonal-surface-default',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
];

export interface TableHeaderCellProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  /** Figma Sortable: the label becomes a button that calls `onSort`. */
  sortable?: boolean;
  /** Figma Sort: which way this column is sorted, if it is. Only shown when `sortable`. */
  sort?: TableSort;
  /** Called when a sortable header is clicked. The table decides the next order. */
  onSort?: React.MouseEventHandler<HTMLButtonElement>;
}

export const TableHeaderCell = React.forwardRef<HTMLTableCellElement, TableHeaderCellProps>(
  ({ className, children, sortable = false, sort = 'none', onSort, scope = 'col', ...th }, ref) => {
    const inHeaderRow = React.useContext(TableHeaderRowContext);
    const sorted = sortable && sort !== 'none';
    /* Caption/md-bold, upper case. Not sorted: text.subtle label and arrows. Sorted: text.primary for both. */
    const label = (
      <span
        className={cn(
          'block text-caption-md-bold uppercase',
          sorted ? 'text-text-primary' : 'text-text-subtle group-hover/sort:text-text-primary',
        )}
      >
        {children}
      </span>
    );
    return (
      <th
        ref={ref}
        scope={scope}
        aria-sort={sorted ? sort : undefined}
        className={cn(
          /* Header Cell: 6px (space.6). In a Header Row: space.16 sides, space.12 top and bottom, 44 high. */
          inHeaderRow ? 'h-11 px-4 py-3' : 'p-1.5',
          'text-left align-middle whitespace-nowrap',
          className,
        )}
        {...th}
      >
        {sortable ? (
          <button type="button" className={cn(sortButton)} onClick={onSort}>
            {label}
            <Icon
              name={ARROW[sort]}
              size={16}
              className={sorted ? 'text-text-primary' : 'text-text-subtle group-hover/sort:text-text-primary'}
            />
          </button>
        ) : (
          label
        )}
      </th>
    );
  },
);
TableHeaderCell.displayName = 'TableHeaderCell';

export const TABLE_SORTS = ['none', 'ascending', 'descending'] as const;
