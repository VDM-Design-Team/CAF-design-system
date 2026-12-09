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
 *   new CAF design’s pill on a track),
 *   FormTabNavigation draws Form (the list's `appearance`).
 * - State=Selected → the list's `selected` (Tabs) or `active`
 *   (FormTabNavigation) is this tab's `value`. It sets `aria-selected`.
 * - State=Default  → any other tab.
 * - State=Hover    → `:hover` on a tab that isn't selected.
 * - Label          → `children`.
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
  /** Figma's Style: which look the tabs take (Segmented in Tabs, Form in FormTabNavigation). */
  appearance: 'segmented' | 'form';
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
           Label/sm-semibold. The design's 14px sides and 13px label snap to GDL's scale. */
        segmented: 'h-8 rounded-full px-3 text-label-sm-semibold transition-colors',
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

export interface TabItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'value' | 'disabled' | 'tabIndex'> {
  /** Names the tab: the list's `selected` (or `active`) refers to it. */
  value: string;
}

export const TabItem = React.forwardRef<HTMLButtonElement, TabItemProps>(
  ({ className, value, type = 'button', onClick, ...props }, ref) => {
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
      />
    );
  },
);
TabItem.displayName = 'TabItem';
