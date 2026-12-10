import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * FilterChip — from the new CAF design (Dec 2026, "Filter chip",
 * `.filter` / `.fchip`): one filter in the row above a list (Costs'
 * Payment method, Currency, Period, Created). It opens the filter's popover
 * and shows what is applied.
 *
 * - No `value`: the "add filter" pill. A dashed outline (stroke.field), a
 *   16px add icon and the `label` ("Payment method"). Hover makes the line
 *   solid and fills it with surface.elevated.
 * - With a `value`: the applied chip, "Payment method: SEPA", in the brand
 *   tint (surface.brand.faint, stroke.brand.medium). The label is
 *   text.brand.strong and the value text.primary, bold. A round 32px clear
 *   button (×) sits at its end and calls `onClear`; focus then goes back to
 *   the chip.
 *
 * The chip itself is a `<button>`: its props and ref go there. Open your
 * popover from its `onClick`, and pass `aria-haspopup` and `aria-expanded`.
 * `className` styles the outer pill. The clear button's name is
 * `clearLabel` (default "Clear <label> filter").
 *
 * Sizes: 40 high, as a Button. The design's 14px sides snap to 12, the
 * clear button's 3px inset to 4 and its 14px × to 16; the 13–14px text is
 * Label/sm-semibold and Body/sm-bold (14).
 */
export interface FilterChipProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'children' | 'disabled'> {
  /** The filter's name: "Payment method". */
  label: string;
  /** What is applied ("SEPA", "Oct 1 – Oct 31"). Leave it off for the add-filter pill. */
  value?: React.ReactNode;
  /** Called by the clear button (×). */
  onClear?: () => void;
  /** The clear button's accessible name. Default: "Clear <label> filter". */
  clearLabel?: string;
}

export const FilterChip = React.forwardRef<HTMLButtonElement, FilterChipProps>(
  ({ label, value, onClear, clearLabel, className, type = 'button', ...props }, ref) => {
    const chip = React.useRef<HTMLButtonElement>(null);
    React.useImperativeHandle(ref, () => chip.current as HTMLButtonElement);
    const applied = value !== undefined && value !== null && value !== '';
    const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused';

    return (
      <span
        data-applied={applied || undefined}
        className={cn(
          'inline-flex h-10 max-w-full shrink-0 items-center rounded-full border transition-colors',
          applied
            ? 'border-stroke-brand-medium bg-surface-brand-faint'
            : 'border-dashed border-stroke-field hover:border-solid hover:bg-surface-elevated',
          className,
        )}
      >
        <button
          type={type}
          {...props}
          ref={chip}
          className={cn(
            'inline-flex h-full min-w-0 cursor-pointer items-center gap-1.5 rounded-full text-label-sm-semibold text-text-primary',
            applied ? 'pr-1.5 pl-3' : 'px-3',
            focusRing,
          )}
        >
          {applied ? (
            <span className="truncate">
              <span className="text-text-brand-strong">{label}:</span>{' '}
              <span className="text-body-sm-bold">{value}</span>
            </span>
          ) : (
            <>
              <Icon name="add" size={16} />
              {label}
            </>
          )}
        </button>
        {applied && (
          <button
            type="button"
            aria-label={clearLabel ?? `Clear ${label.toLowerCase()} filter`}
            onClick={() => {
              onClear?.();
              chip.current?.focus();
            }}
            className={cn(
              'mr-1 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full',
              'text-text-brand-strong hover:bg-surface-brand-subtle',
              focusRing,
            )}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </span>
    );
  },
);
FilterChip.displayName = 'FilterChip';
