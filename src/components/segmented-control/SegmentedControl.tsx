import * as React from 'react';
import { cn } from '../../lib/cn';
import { tabItemVariants } from '../tab-item/TabItem';

/**
 * SegmentedControl — from the new CAF design (Dec 2026, "Segmented control
 * and tabs", `.seg`): a row of toggle buttons on a pill track that switches
 * the mode of one thing. The screens use it for All / Recurring / Single on
 * Costs, All / CSV / ZIP on Exports, Single / Recurring on New cost and
 * Reply / Internal note in a dispute.
 *
 * It looks like Tabs (the same track, the same raised pill), but it is not a
 * tab list: it doesn't swap panels, it sets a value. So it is a
 * `role="group"` of `<button aria-pressed>`, as in the design, and every
 * segment is in the tab order. Give it an `aria-label` ("Cost type"). Use
 * Tabs when each choice shows its own panel.
 *
 * - `selected`: the pressed segment's `value` (controlled). Uncontrolled,
 *   `defaultSelected` (default: the first segment). `onSelectedChange` gets
 *   the value the user picks. One segment is always pressed.
 * - The segments are SegmentedControlItems. Their `children` are the label;
 *   an Icon can go before it.
 *
 * Sizes: the design's 3px track padding and 34px segments snap to GDL's
 * scale (4 and 32), so the control is 40 high, as a Button and Tabs are.
 * The 13px label is Label/sm-semibold (14). (Tabs' segments still draw
 * Label/md-semibold, 16; that is Tabs' to change.)
 */

interface SegmentedContextValue {
  selected: string | undefined;
  select: (value: string) => void;
}

const SegmentedContext = React.createContext<SegmentedContextValue | null>(null);

/* The `value` of each item among `children`, in order, looking into fragments. */
function itemValues(children: React.ReactNode): string[] {
  return React.Children.toArray(children).flatMap((child): string[] => {
    if (!React.isValidElement<{ value?: unknown; children?: React.ReactNode }>(child)) return [];
    if (child.type === React.Fragment) return itemValues(child.props.children);
    return typeof child.props.value === 'string' ? [child.props.value] : [];
  });
}

export interface SegmentedControlProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'defaultValue' | 'onChange'> {
  /** The pressed segment's `value` (controlled). */
  selected?: string;
  /** The segment pressed at first (uncontrolled). Default: the first segment. */
  defaultSelected?: string;
  /** Called with the value of the segment the user picks. */
  onSelectedChange?: (value: string) => void;
  /** The SegmentedControlItems. */
  children: React.ReactNode;
}

export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(
  ({ className, selected, defaultSelected, onSelectedChange, children, ...props }, ref) => {
    const [uncontrolled, setUncontrolled] = React.useState(() => defaultSelected ?? itemValues(children)[0]);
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
      <SegmentedContext.Provider value={context}>
        <div
          ref={ref}
          role="group"
          {...props}
          /* The track, as on Tabs: a pill, 4px padding, 2px gap, neutral.segmented's fill. */
          className={cn('flex w-fit items-center gap-0.5 rounded-full bg-neutral-segmented-surface-default p-1', className)}
        >
          {children}
        </div>
      </SegmentedContext.Provider>
    );
  },
);
SegmentedControl.displayName = 'SegmentedControl';

export interface SegmentedControlItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'aria-pressed'> {
  /** Names the segment: the control's `selected` refers to it. */
  value: string;
}

export const SegmentedControlItem = React.forwardRef<HTMLButtonElement, SegmentedControlItemProps>(
  ({ className, value, type = 'button', onClick, ...props }, ref) => {
    const control = React.useContext(SegmentedContext);
    if (!control) throw new Error('SegmentedControlItem must be inside SegmentedControl.');
    const pressed = control.selected === value;
    return (
      <button
        type={type}
        {...props}
        ref={ref}
        aria-pressed={pressed}
        data-value={value}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) control.select(value);
        }}
        /* The segment is Tabs' segmented tab, with the design's 13px label snapped to 14
           (Label/sm-semibold). A leading Icon sits 8px from the label. */
        className={cn(
          tabItemVariants({ appearance: 'segmented', selected: pressed }),
          'gap-2 text-label-sm-semibold',
          className,
        )}
      />
    );
  },
);
SegmentedControlItem.displayName = 'SegmentedControlItem';
