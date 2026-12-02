import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * PaginationItem — one control in a pagination bar: a page number, or
 * Previous / Next. Built from the CAF Figma library, page "Pagination":
 * `Pagination / Item`; restyled for the new CAF design (Dec 2026; the
 * pager under the Costs table, `.pg`). Use it through Pagination, which also
 * draws the … gap.
 *
 * Design → code:
 * - 36 high and at least 36 wide (44 on a touch screen), padding 8 at the
 *   sides (design: 10), radius 8, Body/sm-semibold with tabular figures.
 * - A page number → no border; on hover the brand tint,
 *   `action.secondary.surface.hover`.
 * - `selected` → the current page (`aria-current="page"`): the
 *   `action.primary` fill and content.
 * - `nav` → Previous / Next: a 1px inside `stroke.default` border.
 * - `disabled` (native) → `text.disabled`, and on `nav` a `stroke.subtle`
 *   border (Previous on the first page).
 */
export const paginationItemVariants = cva(
  [
    'inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-8 px-2 text-body-sm-semibold tabular-nums',
    'pointer-coarse:h-11 pointer-coarse:min-w-11',
  ],
  {
    variants: {
      selected: {
        false: 'text-text-primary disabled:text-text-disabled',
        true: 'bg-action-primary-surface-default text-action-primary-content-default',
      },
      nav: {
        false: '',
        true: 'inset-ring inset-ring-stroke-default disabled:inset-ring-stroke-subtle',
      },
    },
    defaultVariants: { selected: false, nav: false },
  },
);

const interactive = (selected: boolean) => [
  selected ? 'cursor-default' : 'cursor-pointer enabled:hover:bg-action-secondary-surface-hover',
  'transition-colors disabled:cursor-not-allowed',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
];

export interface PaginationItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** This is the current page. */
  selected?: boolean;
  /** Previous or Next: drawn with a border. */
  nav?: boolean;
}

export const PaginationItem = React.forwardRef<HTMLButtonElement, PaginationItemProps>(
  ({ className, selected = false, nav = false, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-current={selected ? 'page' : undefined}
      className={cn(paginationItemVariants({ selected, nav }), interactive(selected), className)}
      {...props}
    />
  ),
);
PaginationItem.displayName = 'PaginationItem';
