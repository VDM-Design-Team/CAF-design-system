import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../icon';
import { IconButton } from '../icon-button';

/**
 * Toast — the transient notification after Save, Upload or Export ("Cost
 * saved.", "Export failed. … Try again"). For context that stays on screen,
 * use an Alert. First built from the CAF Figma library ("Feedback");
 * restyled for the new CAF design (Components board, "Toasts": `.toast`).
 *
 * - `type`: info (default), success, warning or error. It sets the icon and
 *   its colour (`accent.<x>.tonal.content`): `info`, `success-filled`,
 *   `warning`, `alert-filled`.
 * - `message`: Body/sm-regular, in text.primary.
 * - `action` (default "Undo") with `showAction`: a pill button (Label/md-
 *   semibold on neutral.tonal), `onAction` runs when it is pressed.
 * - The close button is always there: an IconButton ("close", 32, with its
 *   tooltip) that calls `onDismiss`.
 *
 * The card is dark in both themes, as the design draws it in Light: the toast
 * carries the `dark` class, so every token inside it takes its Dark value
 * (surface.elevated fill, a stroke.subtle border, the light accent colours).
 * The design's Dark theme inverts it to a light card; that would need a
 * second set of accent colours, so it isn't done here. Radius 12, padding
 * space.12 / space.16, gap space.12, Elevation 3; 384 wide or the screen's
 * width, whichever is less.
 *
 * A Toast has no role of its own. Raise it with `useToast()` inside a
 * `ToastProvider`: the provider's stack is the `aria-live="polite"` region
 * that announces it, and it handles the timer.
 */
const toast = cva([
  'dark pointer-events-auto flex w-sm max-w-full items-center gap-3 px-4 py-3',
  'rounded-12 bg-surface-elevated text-text-primary shadow-elevation-3 inset-ring inset-ring-stroke-subtle',
]);

export type ToastType = 'info' | 'success' | 'warning' | 'error';

/* The icon per type (CAF Icons v1.4, 20px) and its colour. */
const ICON: Record<ToastType, [IconName, string]> = {
  info: ['info', 'text-accent-info-tonal-content-default'],
  success: ['success-filled', 'text-accent-success-tonal-content-default'],
  warning: ['warning', 'text-accent-warning-tonal-content-default'],
  error: ['alert-filled', 'text-accent-critical-tonal-content-default'],
};

export interface ToastProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** info (default), success, warning or error. */
  type?: ToastType;
  /** Short, past tense and specific ("Cost saved."). */
  message: React.ReactNode;
  /** The action's label. Default "Undo". */
  action?: string;
  /** Show the action. Default false. */
  showAction?: boolean;
  /** Called when the action is pressed. */
  onAction?: () => void;
  /** Called when the X is pressed. */
  onDismiss?: () => void;
  /** The X's accessible name. Default "Dismiss". */
  dismissLabel?: string;
}

export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  (
    {
      type = 'info',
      message,
      action = 'Undo',
      showAction = false,
      onAction,
      onDismiss,
      dismissLabel = 'Dismiss',
      className,
      ...props
    },
    ref,
  ) => {
    const [icon, colour] = ICON[type];
    return (
      <div ref={ref} className={cn(toast(), className)} {...props}>
        <Icon name={icon} size={20} className={colour} />
        <p className="min-w-0 flex-1 text-body-sm-regular">{message}</p>
        {showAction && (
          <button
            type="button"
            data-toast-action=""
            className={cn(
              /* The design's `.undo`: a 32px pill, neutral.tonal; Hover takes its hover fill and label. */
              'inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full px-3 text-label-md-semibold transition-colors',
              'bg-neutral-tonal-surface-default text-neutral-tonal-content-default',
              'hover:bg-neutral-tonal-surface-hover hover:text-neutral-tonal-content-hover',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
            )}
            onClick={onAction}
          >
            {action}
          </button>
        )}
        <IconButton
          icon="close"
          label={dismissLabel}
          size={32}
          data-toast-dismiss=""
          onClick={onDismiss}
        />
      </div>
    );
  },
);
Toast.displayName = 'Toast';

export const TOAST_TYPES = ['info', 'success', 'warning', 'error'] as const;
