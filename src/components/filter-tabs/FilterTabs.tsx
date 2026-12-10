import * as React from 'react';
import { cn } from '../../lib/cn';
import { tabCountClasses, tabItemVariants } from '../tab-item/TabItem';

/**
 * FilterTabs and FilterTab — from the new CAF design (Dec 2026, the status
 * row above Costs and Disputes: All 124 / Pending 18 / To be paid 9 / …).
 * They look like UnderlineTabs, but they filter the list below rather than
 * swap panels, so, as in the design, they are a `role="group"` of
 * `<button aria-pressed>` (the way SegmentedControl is), and every button is
 * in the tab order. Give the group an `aria-label` ("Filter by status").
 *
 * - `selected`: the pressed tab's `value` (controlled). Uncontrolled,
 *   `defaultSelected` (default: the first tab). `onSelectedChange` gets the
 *   value the user picks. One tab is always pressed.
 * - A FilterTab's `children` are its label and `count` the number after it,
 *   in the same pill as TabItem's.
 *
 * Sizes and colours are UnderlineTabs': 44px tabs with 12px sides (the
 * design's 14 snaps), Label/sm-semibold, text.subtle (text.primary on
 * hover), and, pressed, text.brand.strong over a 2px stroke.brand.strong
 * bar. The row has a stroke.subtle line under it and scrolls sideways when
 * it doesn't fit.
 */

interface FilterTabsContextValue {
  selected: string | undefined;
  select: (value: string) => void;
}

const FilterTabsContext = React.createContext<FilterTabsContextValue | null>(null);

/* The `value` of each FilterTab among `children`, in order, looking into fragments. */
function tabValues(children: React.ReactNode): string[] {
  return React.Children.toArray(children).flatMap((child): string[] => {
    if (!React.isValidElement<{ value?: unknown; children?: React.ReactNode }>(child)) return [];
    if (child.type === React.Fragment) return tabValues(child.props.children);
    return typeof child.props.value === 'string' ? [child.props.value] : [];
  });
}

export interface FilterTabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'defaultValue' | 'onChange'> {
  /** The pressed tab's `value` (controlled). */
  selected?: string;
  /** The tab pressed at first (uncontrolled). Default: the first tab. */
  defaultSelected?: string;
  /** Called with the value of the tab the user picks. */
  onSelectedChange?: (value: string) => void;
  /** The FilterTabs. */
  children: React.ReactNode;
}

export const FilterTabs = React.forwardRef<HTMLDivElement, FilterTabsProps>(
  ({ className, selected, defaultSelected, onSelectedChange, children, ...props }, ref) => {
    const [uncontrolled, setUncontrolled] = React.useState(() => defaultSelected ?? tabValues(children)[0]);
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
      <FilterTabsContext.Provider value={context}>
        <div
          ref={ref}
          role="group"
          {...props}
          className={cn('flex gap-0.5 overflow-x-auto border-b border-stroke-subtle', className)}
        >
          {children}
        </div>
      </FilterTabsContext.Provider>
    );
  },
);
FilterTabs.displayName = 'FilterTabs';

export interface FilterTabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'aria-pressed' | 'disabled'> {
  /** Names the tab: the group's `selected` refers to it. */
  value: string;
  /** The number after the label ("Pending 18"). Leave it off for none. */
  count?: React.ReactNode;
}

export const FilterTab = React.forwardRef<HTMLButtonElement, FilterTabProps>(
  ({ className, value, count, type = 'button', onClick, children, ...props }, ref) => {
    const group = React.useContext(FilterTabsContext);
    if (!group) throw new Error('FilterTab must be inside FilterTabs.');
    const pressed = group.selected === value;
    return (
      <button
        type={type}
        {...props}
        ref={ref}
        aria-pressed={pressed}
        data-value={value}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) group.select(value);
        }}
        className={cn(tabItemVariants({ appearance: 'underline', selected: pressed }), className)}
      >
        {children}
        {count !== undefined && count !== null && <span className={tabCountClasses}>{count}</span>}
      </button>
    );
  },
);
FilterTab.displayName = 'FilterTab';
