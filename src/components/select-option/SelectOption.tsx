import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * SelectOption — built from the CAF Figma library, page "Form":
 * `Select / Option` (State, with a Label), one choice in a Select / Menu. It
 * is a `<div role="option">`: put it in a SelectMenu (or let Select render it
 * from its `options`). Focus stays on the select's trigger, which points at
 * the option the arrow keys are on with `aria-activedescendant`, so options
 * are never focused themselves.
 *
 * Figma → code (restyled to the new CAF design, Dec 2026):
 * - State=Default  → the option as it is: no fill, Body/sm-regular in text/primary.
 * - State=Hover    → `:hover` (a state, not a prop): the brand tint,
 *   action.secondary.surface.hover, as on MenuItem.
 * - State=Active   → the option the arrow keys are on. Select marks it with
 *   `data-active` (Hover's tint, so the pointer and the keys look the same)
 *   and, when the keyboard put it there, `data-focus-visible`: the 2px
 *   stroke/focused ring, 2px out from the row.
 * - State=Selected → `selected`, which sets `aria-selected`: the label in
 *   Body/sm-semibold and a 16px check in the brand colour
 *   (action.secondary.content.default). No fill: the tint is for the
 *   pointer and the keys only.
 * - Label          → `children`.
 *
 * Figma has no Disabled option, so there is none.
 *
 * Where code departs from Figma, the reason is in docs/figma-sync.md ("SelectOption").
 */
const selectOption = cva([
  /* At least 40 high, 8 / 12 padding (the design's 10px sides snap to 12, as on MenuItem),
     12px between the label and the check, radius 8. Label: Body/sm-regular in text/primary. */
  'flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-8 px-3 py-2 text-left text-body-sm-regular text-text-primary',
  'select-none transition-colors',
  /* State=Hover, and State=Active (the option the arrow keys are on): the brand tint. */
  'hover:bg-action-secondary-surface-hover data-active:bg-action-secondary-surface-hover',
  /* State=Selected: the label in semibold (the check is the child below). */
  'aria-selected:text-body-sm-semibold',
  /* State=Active's focus ring, when the keyboard put the option there: 2px stroke.focused, 2px out. */
  'data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-stroke-focused',
]);

export interface SelectOptionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> {
  /** Figma State=Selected: the chosen option. Sets `aria-selected` and shows the check. */
  selected?: boolean;
}

export const SelectOption = React.forwardRef<HTMLDivElement, SelectOptionProps>(
  ({ className, selected = false, children, ...props }, ref) => (
    <div
      {...props}
      ref={ref}
      role="option"
      aria-selected={selected}
      className={cn(selectOption(), className)}
    >
      {/* Label: fills the row, so the check sits at the right edge. */}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {/* Icon / Check: 16px, in the brand colour. Always there, and hidden unless selected, so the
          list (as wide as its widest option) doesn't change width as the choice moves.
          Hidden from assistive tech: aria-selected says the same. */}
      <Icon
        name="check"
        size={16}
        className={cn('shrink-0 text-action-secondary-content-default', !selected && 'invisible')}
      />
    </div>
  ),
);
SelectOption.displayName = 'SelectOption';

/** Figma's State values. Default and Selected are `selected`; Hover is `:hover`. */
export const SELECT_OPTION_STATES = ['default', 'hover', 'selected'] as const;
