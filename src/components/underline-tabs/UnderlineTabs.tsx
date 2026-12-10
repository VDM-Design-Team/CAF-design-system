import * as React from 'react';
import { cn } from '../../lib/cn';
import { TabListContext } from '../tab-item/TabItem';
import { useTabList } from '../tabs/Tabs';

/**
 * UnderlineTabs — from the new CAF design (Dec 2026, `.tabs` / `.tab`): a
 * tab list whose selected tab is marked by a brand underline. Cost detail
 * uses it for Details / Breakdown (2) / Invoices (1) / Activity. Put
 * TabItems in it; a TabItem's `count` adds the number after its label.
 *
 * - The list: a row of 44px tabs, 2px apart, over a 1px stroke.subtle
 *   line across its full width. It scrolls sideways when the tabs don't fit.
 * - A tab: a text.subtle label (text.primary on hover), Label/sm-semibold.
 *   Selected, the label is text.brand.strong over a 2px stroke.brand.strong
 *   bar.
 *
 * It behaves like Tabs (WAI-ARIA tabs, selection follows focus): `selected`
 * / `defaultSelected` / `onSelectedChange`, ← / → / Home / End, one tab in
 * the tab order. It is a `role="tablist"`: give it an `aria-label` ("Cost
 * sections"), and give the content a `role="tabpanel"` labelled by the
 * selected tab.
 *
 * For the status filters above a list (Costs, Disputes), where the choice
 * filters rows rather than swapping panels, use FilterTabs: the same look as
 * a group of pressed buttons.
 */
export interface UnderlineTabsProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'defaultValue' | 'onChange'> {
  /** The selected TabItem's `value` (controlled). */
  selected?: string;
  /** The tab selected at first (uncontrolled). Default: the first tab. */
  defaultSelected?: string;
  /** Called with the value of the tab the user picks. */
  onSelectedChange?: (value: string) => void;
  /** The TabItems. */
  children: React.ReactNode;
}

export const UnderlineTabs = React.forwardRef<HTMLDivElement, UnderlineTabsProps>(
  ({ className, selected, defaultSelected, onSelectedChange, children, onKeyDown, ...props }, ref) => {
    const list = useTabList({ selected, defaultSelected, onSelectedChange, children, appearance: 'underline' });
    return (
      <TabListContext.Provider value={list.context}>
        <div
          ref={ref}
          role="tablist"
          aria-orientation="horizontal"
          {...props}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!event.defaultPrevented) list.onKeyDown(event);
          }}
          /* The design's .tabs: a 2px gap, a stroke.subtle line under the row, sideways scroll. */
          className={cn('flex gap-0.5 overflow-x-auto border-b border-stroke-subtle', className)}
        >
          {children}
        </div>
      </TabListContext.Provider>
    );
  },
);
UnderlineTabs.displayName = 'UnderlineTabs';
