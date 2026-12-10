import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * TableExpandButton — built from the CAF Figma library, page "Table":
 * `Table / Expand Button`, the caret button that opens a cost row to show
 * its breakdown.
 *
 * Restyled for the new CAF design (Dec 2026; Components board, "Tables",
 * `.xbtn`):
 * - 32×32, radius 8, no fill; the chevron (CAF `chevron-right`, 20px; design
 *   18) in `text.subtle`. It sits 6px into the row above and below, so the
 *   row keeps its height.
 * - `expanded` → the chevron turns a quarter to point down (150ms, none
 *   under reduced motion), and `aria-expanded`. Point `aria-controls` at the
 *   content it shows.
 * - Hover → the brand tint, `action.secondary.surface.hover`, and a
 *   `text.primary` chevron. Focus (`:focus-visible`) → the 2px
 *   `stroke.focused` ring, 2px outside.
 *
 * It has no visible text, so `label` is required: it is the button's
 * accessible name ("Show details for cost 123456"). It stays the same when
 * the row opens; `aria-expanded` says the state.
 */
const expandButton = [
  'inline-flex size-8 shrink-0 -my-1.5 cursor-pointer items-center justify-center rounded-8 transition-colors',
  'text-text-subtle enabled:hover:bg-action-secondary-surface-hover enabled:hover:text-text-primary',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
  'disabled:cursor-not-allowed',
];

export interface TableExpandButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** The button's accessible name, e.g. "Show details for cost 123456". Required: the button has no visible text. */
  label: string;
  /** The row is open: the chevron points down and `aria-expanded` is true. Default false. */
  expanded?: boolean;
}

export const TableExpandButton = React.forwardRef<HTMLButtonElement, TableExpandButtonProps>(
  ({ label, expanded = false, className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-expanded={expanded}
      className={cn(expandButton, className)}
      {...props}
    >
      <Icon
        name="chevron-right"
        size={20}
        className={cn('motion-safe:transition-transform', expanded && 'rotate-90')}
      />
    </button>
  ),
);
TableExpandButton.displayName = 'TableExpandButton';
