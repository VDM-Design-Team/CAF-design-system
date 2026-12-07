import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * TabItem — built from the CAF Figma library, page "Tabs": `Tabs / Tab Item`
 * (Style × State, with a Label), one tab in a tab list. It is a
 * `<button role="tab">`: put it in a Tabs (the segmented tabs) or a
 * FormTabNavigation, which select it and move focus between tabs.
 *
 * Figma → code:
 * - Style          → set by the list, not a prop: Tabs draws Segmented (the
 *   new CAF design’s pill on a track), UnderlineTabs draws Underline (the new
 *   design's `.tabs` / `.tab`: a brand underline under the selected tab) and
 *   FormTabNavigation draws Form (the list's `appearance`).
 * - State=Selected → the list's `selected` (Tabs) or `active`
 *   (FormTabNavigation) is this tab's `value`. It sets `aria-selected`.
 * - State=Default  → any other tab.
 * - State=Hover    → `:hover` on a tab that isn't selected.
 * - Label          → `children`.
 * - `count` (new CAF design, `.count`): a number after the label in a 20px
 *   neutral.tonal pill, as on the cost-detail tabs ("Breakdown 2").
 * - `value` names the tab. Figma has no such property: it is what the list's
 *   `selected` / `active` refers to.
 *
 * Only the selected tab is in the tab order (a roving tabindex): the list
 * moves focus with the arrow keys. Figma has no Focus or Disabled tab, so
 * there is no `disabled`; the focus ring is stroke.focused, as on Button.
 *
 * Every colour and type style is the one the Figma layer is bound to. Where
 * code departs from Figma, the reason is in docs/figma-sync.md ("TabItem").
 */

/** What a tab list tells its tabs. Tabs and FormTabNavigation provide it. */
export interface TabListContextValue {
  /** The selected tab's `value`. */
  selected: string | undefined;
  /** The tab in the tab order: the selected one, or the first if none is. */
  focusable: string | undefined;
  /** Select a tab by its `value`. */
  select: (value: string) => void;
  /** Figma's Style: which look the tabs take (Segmented in Tabs, Underline in UnderlineTabs, Form in FormTabNavigation). */
  appearance: 'segmented' | 'underline' | 'form';
}

export const TabListContext = React.createContext<TabListContextValue | null>(null);

export const tabItemVariants = cva(
  [
    'inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap',
    // Figma has no Focus state; the ring is stroke.focused, as on Button.
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
  ],
  {
    variants: {
      appearance: {
        /* Segmented (the new CAF design's `.seg button`): a pill, 32 high, 12px sides,
           Label/md-semibold. The design's 14px sides and 13px label snap to GDL's scale. */
        segmented: 'h-8 rounded-full px-3 text-label-md-semibold transition-colors',
        /* Underline (the new CAF design's `.tab`): 44 high, 12px sides (the design's 14 snaps),
           Label/sm-semibold, the count 6px after the label. The underline is a 2px bar, radius 2,
           8px in from each side, on the tab's bottom edge. The ring sits inside the tab, so a
           list that scrolls sideways doesn't clip it. */
        underline: [
          'relative h-11 gap-1.5 px-3 text-label-sm-semibold transition-colors focus-visible:-outline-offset-2',
          'after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-2',
        ],
        /* Style=Form: fills the bar equally, 8 / 16 padding (space/8, space/16), radius/6. */
        form: 'min-w-0 flex-1 rounded-6 px-4 py-2',
      },
      selected: { true: '', false: '' },
    },
    compoundVariants: [
      /* Segmented, selected: a raised pill on the track, neutral.segmented's selected fill and
         label (white in Light, a lighter slate in Dark) and elevation 1. */
      {
        appearance: 'segmented',
        selected: true,
        className:
          'bg-neutral-segmented-surface-selected text-neutral-segmented-content-selected shadow-elevation-1',
      },
      /* Segmented, not selected: no fill, neutral.segmented's muted label. Hover darkens the label. */
      {
        appearance: 'segmented',
        selected: false,
        className: 'text-neutral-segmented-content-default hover:text-neutral-segmented-content-selected',
      },
      /* Underline, selected: the label in text.brand.strong over a stroke.brand.strong bar. */
      {
        appearance: 'underline',
        selected: true,
        className: 'text-text-brand-strong after:bg-stroke-brand-strong',
      },
      /* Underline, not selected: a text.subtle label that turns text.primary on hover; no bar. */
      {
        appearance: 'underline',
        selected: false,
        className: 'text-text-subtle hover:text-text-primary',
      },
      /* Form, State=Selected: neutral.tonal fill, text.primary label, Body/sm-medium. */
      {
        appearance: 'form',
        selected: true,
        className: 'bg-neutral-tonal-surface-default text-body-sm-medium text-text-primary',
      },
      /* Form, State=Default: no fill, text.subtle label, Body/sm-regular.
         State=Hover: neutral.outline's hover fill, text.primary label, still Body/sm-regular. */
      {
        appearance: 'form',
        selected: false,
        className:
          'text-body-sm-regular text-text-subtle hover:bg-neutral-outline-surface-hover hover:text-text-primary',
      },
    ],
    defaultVariants: { appearance: 'segmented', selected: false },
  },
);

/** The count after a tab's label (the new CAF design's `.count`): a 20px neutral.tonal pill, Caption/md-bold. */
export const tabCountClasses =
  'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-tonal-surface-default px-1.5 text-caption-md-bold text-neutral-tonal-content-default tabular-nums';

export interface TabItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'value' | 'disabled' | 'tabIndex'> {
  /** Names the tab: the list's `selected` (or `active`) refers to it. */
  value: string;
  /** A number after the label, in a pill ("Breakdown 2"). Leave it off for none. */
  count?: React.ReactNode;
}

export const TabItem = React.forwardRef<HTMLButtonElement, TabItemProps>(
  ({ className, value, count, type = 'button', onClick, children, ...props }, ref) => {
    const list = React.useContext(TabListContext);
    if (!list) throw new Error('TabItem must be inside Tabs or FormTabNavigation.');
    const selected = list.selected === value;
    return (
      <button
        type={type}
        {...props}
        ref={ref}
        role="tab"
        aria-selected={selected}
        tabIndex={value === list.focusable ? 0 : -1}
        data-value={value}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) list.select(value);
        }}
        className={cn(tabItemVariants({ appearance: list.appearance, selected }), className)}
      >
        {children}
        {count !== undefined && count !== null && <span className={tabCountClasses}>{count}</span>}
      </button>
    );
  },
);
TabItem.displayName = 'TabItem';
