import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';
import { PaginationItem } from '../pagination-item';
import { Select } from '../select';

/**
 * Pagination — the pager under a table. Built from the CAF Figma library,
 * page "Pagination"; restyled for the new CAF design (Dec 2026; the pager
 * under the Costs table, `.pager`).
 *
 * Design → code:
 * - Left: what's showing. With `total`, "Showing 1–10 of 124 costs" (the
 *   numbers in `text.primary` semibold, `noun` after them); without it,
 *   "Page 2 of 13". `pageInfo` replaces either; `showPageInfo={false}`
 *   hides it. Body/sm-regular in `text.subtle`, tabular figures, and
 *   `aria-live="polite"` so a page change is announced.
 * - Right: "Rows per page" and a Select of `pageSizeOptions`, when
 *   `onPageSizeChange` is given; then Previous, the page numbers with a …
 *   gap, and Next (PaginationItems). Previous / Next carry their words.
 * - Narrow (the pager under 576px wide; a container query, so it follows
 *   the table, not the window): the numbers and the words on Previous /
 *   Next hide, and "Page 2 of 13" sits between the arrows instead.
 * - On a touch screen, every control is 44 high.
 *
 * The table owns the page and its size: `onPageChange` is called with the
 * page to show, `onPageSizeChange` with the new number of rows. It is a
 * `<nav>`; give it an `aria-label` if a screen has more than one.
 */
export interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  /** The current page, from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** Called with the page to show. */
  onPageChange?: (page: number) => void;
  /** Show what's showing on the left. Default true. */
  showPageInfo?: boolean;
  /** Replaces the text on the left. */
  pageInfo?: React.ReactNode;
  /** How many rows there are in all. With it, the left reads "Showing 1–10 of 124 costs". */
  total?: number;
  /** Rows per page. Needed with `total` and with the Rows per page select. Default 10. */
  pageSize?: number;
  /** What the rows are, after the total. Default "results". */
  noun?: string;
  /** The Rows per page choices. Default 10, 25, 50, 100. */
  pageSizeOptions?: readonly number[];
  /** Shows the Rows per page select. Called with the new number of rows. */
  onPageSizeChange?: (pageSize: number) => void;
}

/* The pages to show, with 'gap' for a …. Up to 7 pages show them all;
   otherwise the first and last pages, and five around the current one at an
   end (1 2 3 4 5 … 25) or three in the middle. */
export function pageWindow(page: number, pageCount: number): (number | 'gap')[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 'gap', pageCount];
  if (page >= pageCount - 3) return [1, 'gap', pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  return [1, 'gap', page - 1, page, page + 1, 'gap', pageCount];
}

const DEFAULT_SIZES = [10, 25, 50, 100] as const;

/* Hidden when the pager is narrow. */
const WIDE_ONLY = '@max-xl:hidden';

export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(
  (
    {
      page,
      pageCount,
      onPageChange,
      showPageInfo = true,
      pageInfo,
      total,
      pageSize = 10,
      noun = 'results',
      pageSizeOptions = DEFAULT_SIZES,
      onPageSizeChange,
      className,
      ...props
    },
    ref,
  ) => {
    const go = (to: number) => () => onPageChange?.(to);
    const sizeLabelId = `${React.useId()}-size`;
    const pageOf = `Page ${page} of ${pageCount}`;

    let info: React.ReactNode = pageInfo;
    if (info === undefined && total !== undefined) {
      const fmt = (n: number) => n.toLocaleString('en');
      const first = (page - 1) * pageSize + 1;
      const last = Math.min(page * pageSize, total);
      info =
        total === 0 ? (
          `No ${noun}`
        ) : (
          <>
            Showing <strong className="text-body-sm-semibold text-text-primary">{`${fmt(first)}–${fmt(last)}`}</strong> of{' '}
            <strong className="text-body-sm-semibold text-text-primary">{fmt(total)}</strong> {noun}
          </>
        );
    }
    /* "Page 2 of 13" on the left already says what the narrow pager would add between the arrows. */
    const infoIsPageOf = showPageInfo && info === undefined;

    return (
      <nav
        ref={ref}
        aria-label="Pagination"
        className={cn('@container flex w-full flex-wrap items-center gap-x-5 gap-y-3', className)}
        {...props}
      >
        {showPageInfo && (
          <p aria-live="polite" className="text-body-sm-regular text-text-subtle tabular-nums">
            {info ?? pageOf}
          </p>
        )}
        <div className="ms-auto flex flex-wrap items-center gap-x-5 gap-y-3">
          {onPageSizeChange && (
            <div className="flex items-center gap-2 whitespace-nowrap text-body-sm-regular text-text-subtle">
              <span id={sizeLabelId}>Rows per page</span>
              <Select
                aria-labelledby={sizeLabelId}
                className="h-9 w-20 pointer-coarse:h-11"
                options={pageSizeOptions.map(String)}
                value={String(pageSize)}
                onValueChange={(value) => onPageSizeChange(Number(value))}
              />
            </div>
          )}
          {pageCount > 1 && (
            <ul className="flex items-center gap-1">
              <li>
                <PaginationItem nav aria-label="Previous page" disabled={page <= 1} onClick={go(page - 1)}>
                  <Icon name="chevron-left" size={16} />
                  <span className={WIDE_ONLY}>Previous</span>
                </PaginationItem>
              </li>
              {pageWindow(page, pageCount).map((p, i) => (
                <li key={p === 'gap' ? `gap-${i}` : p} className={WIDE_ONLY}>
                  {p === 'gap' ? (
                    // A gap, not a control.
                    <span
                      aria-hidden="true"
                      className="inline-flex h-9 min-w-6 items-center justify-center text-body-sm-bold text-text-subtle"
                    >
                      …
                    </span>
                  ) : (
                    <PaginationItem aria-label={`Page ${p}`} selected={p === page} onClick={go(p)}>
                      {p}
                    </PaginationItem>
                  )}
                </li>
              ))}
              {!infoIsPageOf && (
                <li className="hidden px-1.5 text-body-sm-regular whitespace-nowrap text-text-subtle @max-xl:block">
                  {pageOf}
                </li>
              )}
              <li>
                <PaginationItem nav aria-label="Next page" disabled={page >= pageCount} onClick={go(page + 1)}>
                  <span className={WIDE_ONLY}>Next</span>
                  <Icon name="chevron-right" size={16} />
                </PaginationItem>
              </li>
            </ul>
          )}
        </div>
      </nav>
    );
  },
);
Pagination.displayName = 'Pagination';
