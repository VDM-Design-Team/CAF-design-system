import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../icon';

/**
 * MenuItem — one action in a Menu / Dropdown. Built from the CAF Figma
 * library, page "Menus": `Menu / Item` (Type, with a Label); restyled for the
 * new CAF design (Dec 2026; Components board, "Menus and dialogs"). It is a
 * `<button role="menuitem">`: put it in a MenuDropdown (or a RowActionsMenu),
 * which moves focus between items and closes when one is chosen.
 *
 * Design → code:
 * - Row        → at least 36 high (`min-h-9`), padding 8 / 12 (design: 0 / 10),
 *   radius 8, label Body/sm-regular in `text.primary`.
 * - Hover      → `:hover`: the brand tint, `action.secondary.surface.hover`
 *   (`.pressed` on `:active`). The item the keyboard is on (`:focus-visible`)
 *   takes it too, plus the focus ring.
 * - Icon       → `icon`, a 20px CAF icon before the label, in `text.tertiary`
 *   (design: 16–18, muted), 8px from it (design: 10).
 * - Destructive → `destructive`: an action that deletes or stops something,
 *   put last, after a MenuSeparator. Label and icon in
 *   `accent.critical.tonal.content.default`; on hover the
 *   `accent.critical.tonal.surface.default` tint.
 * - Disabled   → `disabled`: an action that exists but can't be taken now
 *   (Retry on an export that is still running). `aria-disabled`, so it stays
 *   reachable with the arrow keys, as menus do; a click does nothing and
 *   leaves the menu open. Label in `text.disabled`, no hover. Leave an
 *   action out instead when the user can never take it.
 *
 * Items aren't in the tab order (`tabIndex={-1}`): the menu moves focus with
 * the arrow keys.
 */
const menuItem = cva(
  [
    'flex min-h-9 w-full items-center gap-2 whitespace-nowrap rounded-8 px-3 py-2 text-left text-body-sm-regular',
    'transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
  ],
  {
    variants: {
      destructive: { false: '', true: '' },
      disabled: {
        false: 'cursor-pointer',
        true: 'cursor-not-allowed text-text-disabled',
      },
    },
    compoundVariants: [
      {
        destructive: false,
        disabled: false,
        className: [
          'text-text-primary',
          'hover:bg-action-secondary-surface-hover focus-visible:bg-action-secondary-surface-hover',
          'active:bg-action-secondary-surface-pressed',
        ],
      },
      {
        destructive: true,
        disabled: false,
        className: [
          'text-accent-critical-tonal-content-default',
          'hover:bg-accent-critical-tonal-surface-default focus-visible:bg-accent-critical-tonal-surface-default',
          'active:bg-accent-critical-tonal-surface-hover active:text-accent-critical-tonal-content-hover',
        ],
      },
    ],
    defaultVariants: { destructive: false, disabled: false },
  },
);

export interface MenuItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'tabIndex' | 'disabled'> {
  /** An action that deletes or stops something. Put it last, after a MenuSeparator. */
  destructive?: boolean;
  /** A CAF icon before the label. */
  icon?: IconName;
  /** The action can't be taken now. The item stays reachable with the arrow keys; a click does nothing. */
  disabled?: boolean;
}

export const MenuItem = React.forwardRef<HTMLButtonElement, MenuItemProps>(
  ({ className, destructive = false, disabled = false, icon, type = 'button', onClick, children, ...props }, ref) => (
    <button
      type={type}
      {...props}
      ref={ref}
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      onClick={(event) => {
        /* preventDefault keeps the menu open (MenuDropdown closes only on a click it isn't told to skip). */
        if (disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={cn(menuItem({ destructive, disabled }), className)}
    >
      {icon && (
        <Icon
          name={icon}
          size={20}
          className={destructive || disabled ? undefined : 'text-text-tertiary'}
        />
      )}
      {children}
    </button>
  ),
);
MenuItem.displayName = 'MenuItem';

/** The item's looks that are props. Hover is `:hover`. */
export const MENU_ITEM_TYPES = ['default', 'destructive'] as const;
