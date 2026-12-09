import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * Chip and ChipGroup — from the new CAF design (Dec 2026, `.chip` /
 * `.chips` on Partners): a row of pill buttons that filter a list by one
 * choice (Partners' payment methods: All, SEPA, Wire transfer, ACH, …).
 *
 * A Chip is a `<button aria-pressed>`, as in the design:
 * - Rest: an outlined pill, neutral.outline's border, text.primary label.
 * - Hover: the border turns brand (stroke.brand.strong).
 * - Pressed: filled, neutral.inverted (dark in Light, light in Dark).
 *
 * Inside a ChipGroup, give each Chip a `value`; the group presses one at a
 * time (`selected`, `defaultSelected`, `onSelectedChange`, as on
 * SegmentedControl). On its own, set `pressed` yourself.
 *
 * ChipGroup is a `role="group"` that wraps: give it an `aria-label`
 * ("Payment method"). Every chip is in the tab order.
 *
 * Sizes: the design's 34px chip snaps to 32 (as SegmentedControl's
 * segments do), its 14px sides to 12, its 13px label to Label/sm-semibold
 * (14). Chips sit 6px apart.
 */

interface ChipGroupContextValue {
  selected: string | undefined;
  select: (value: string) => void;
}

const ChipGroupContext = React.createContext<ChipGroupContextValue | null>(null);

export interface ChipProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'aria-pressed' | 'disabled'> {
  /** Names the chip inside a ChipGroup: the group's `selected` refers to it. */
  value?: string;
  /** Pressed, for a chip outside a ChipGroup. Inside one, the group decides. */
  pressed?: boolean;
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, value, pressed, type = 'button', onClick, ...props }, ref) => {
    const group = React.useContext(ChipGroupContext);
    const isPressed = group && value !== undefined ? group.selected === value : Boolean(pressed);
    return (
      <button
        type={type}
        {...props}
        ref={ref}
        aria-pressed={isPressed}
        data-value={value}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented && group && value !== undefined) group.select(value);
        }}
        className={cn(
          'inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-3',
          'text-label-sm-semibold transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
          isPressed
            ? 'border-neutral-inverted-surface-default bg-neutral-inverted-surface-default text-neutral-inverted-content-default'
            : 'border-neutral-outline-border-default bg-surface-elevated text-text-primary hover:border-stroke-brand-strong',
          className,
        )}
      />
    );
  },
);
Chip.displayName = 'Chip';

/* The `value` of each Chip among `children`, in order, looking into fragments. */
function chipValues(children: React.ReactNode): string[] {
  return React.Children.toArray(children).flatMap((child): string[] => {
    if (!React.isValidElement<{ value?: unknown; children?: React.ReactNode }>(child)) return [];
    if (child.type === React.Fragment) return chipValues(child.props.children);
    return typeof child.props.value === 'string' ? [child.props.value] : [];
  });
}

export interface ChipGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'defaultValue' | 'onChange'> {
  /** The pressed chip's `value` (controlled). */
  selected?: string;
  /** The chip pressed at first (uncontrolled). Default: the first chip. */
  defaultSelected?: string;
  /** Called with the value of the chip the user picks. */
  onSelectedChange?: (value: string) => void;
  /** The Chips, each with a `value`. */
  children: React.ReactNode;
}

export const ChipGroup = React.forwardRef<HTMLDivElement, ChipGroupProps>(
  ({ className, selected, defaultSelected, onSelectedChange, children, ...props }, ref) => {
    const [uncontrolled, setUncontrolled] = React.useState(() => defaultSelected ?? chipValues(children)[0]);
    const current = selected !== undefined ? selected : uncontrolled;

    const select = React.useCallback(
      (next: string) => {
        if (next === current) return;
        if (selected === undefined) setUncontrolled(next);
        onSelectedChange?.(next);
      },
      [current, selected, onSelectedChange],
    );
    const context = React.useMemo(() => ({ selected: current, select }), [current, select]);

    return (
      <ChipGroupContext.Provider value={context}>
        <div ref={ref} role="group" {...props} className={cn('flex flex-wrap items-center gap-1.5', className)}>
          {children}
        </div>
      </ChipGroupContext.Provider>
    );
  },
);
ChipGroup.displayName = 'ChipGroup';
