import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../icon';
import { IconButton } from '../icon-button';

/**
 * Alert — the inline banner that sits inside a page or dialog, above the
 * content it relates to (Add New User's "Temporary password", Audit Logs'
 * "This cost was deleted"). For the result of an action, use a Toast. First
 * built from the CAF Figma library ("Feedback"); restyled for the new CAF
 * design (Components board, "Alerts": `.alert`).
 *
 * - `type`: info (default), success, warning or error. It sets the tonal
 *   fill, the 1px inside border, and the colour of the icon, the title, the
 *   message and any link. The icon: `info`, `success-filled`, `warning`,
 *   `alert-filled`.
 * - `size`: default (icon, then title over message, top-aligned) or compact
 *   (one line: the message only).
 * - `title`: Body/sm-bold, in the type's colour. Default size only.
 * - `message`: Body/sm-regular, in the type's colour.
 * - Actions sit on a row under the text (beside it in compact): `actions`
 *   for your own Buttons (Small), and `action` + `showAction` + `onAction`
 *   for one link-style action ("Retry", "Assign it to me"), underlined in the
 *   type's colour.
 * - `showDismiss`: an IconButton ("close", 32) that hides the alert and
 *   calls `onDismiss`.
 *
 * Radius 12. The design's softer tinted border isn't used: a component border
 * needs 3:1 (rule 8), so the border stays accent.<type>.outline.border.
 *
 * Error and Warning are `role="alert"`; Info and Success are `role="status"`.
 * The icon is decorative: the role and the text carry the meaning. It fills
 * its container's width.
 */
const alert = cva('flex w-full gap-3 rounded-12 inset-ring', {
  variants: {
    type: {
      /* Each type: accent.<x>.tonal surface; its content for the icon, title and link;
         accent.<x>.outline.border, 1px inside. */
      info: 'bg-accent-info-tonal-surface-default text-accent-info-tonal-content-default inset-ring-accent-info-outline-border-default',
      success:
        'bg-accent-success-tonal-surface-default text-accent-success-tonal-content-default inset-ring-accent-success-outline-border-default',
      warning:
        'bg-accent-warning-tonal-surface-default text-accent-warning-tonal-content-default inset-ring-accent-warning-outline-border-default',
      error:
        'bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default inset-ring-accent-critical-outline-border-default',
    },
    size: {
      /* Default: padding space.16 (the design's 14 / 16 snaps), gap space.12, top-aligned. */
      default: 'items-start p-4',
      /* Compact: space.12 all round; centred. */
      compact: 'items-center p-3',
    },
  },
  defaultVariants: { type: 'info', size: 'default' },
});

export type AlertType = 'info' | 'success' | 'warning' | 'error';
export type AlertSize = 'default' | 'compact';

/* The design's icon per type (CAF Icons v1.4, 20px): filled for success and error. */
const ICON: Record<AlertType, IconName> = {
  info: 'info',
  success: 'success-filled',
  warning: 'warning',
  error: 'alert-filled',
};

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children' | 'role'> {
  /** info (default), success, warning or error. */
  type?: AlertType;
  /** default (title + message) or compact (one line, the message only). */
  size?: AlertSize;
  /** The title, in Body/sm-bold and the type's colour. Shown in the default size only. */
  title?: React.ReactNode;
  /** The message, in Body/sm-regular. */
  message?: React.ReactNode;
  /** A link-style action's label ("Retry"). Shown with `showAction`. */
  action?: string;
  /** Show the `action` link. Default false. */
  showAction?: boolean;
  /** Called when the `action` link is pressed. */
  onAction?: () => void;
  /** Your own actions, e.g. a Small Button ("Try again"), on the row under the text. */
  actions?: React.ReactNode;
  /** Show the dismiss button. Default false. */
  showDismiss?: boolean;
  /** Called when the dismiss button is pressed, after the alert hides itself. */
  onDismiss?: () => void;
  /** The dismiss button's accessible name. Default "Dismiss". */
  dismissLabel?: string;
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  (
    {
      type = 'info',
      size = 'default',
      title,
      message,
      action,
      showAction = false,
      onAction,
      actions,
      showDismiss = false,
      onDismiss,
      dismissLabel = 'Dismiss',
      className,
      ...props
    },
    ref,
  ) => {
    const [dismissed, setDismissed] = React.useState(false);
    if (dismissed) return null;

    const link = showAction && action;
    /* The design's `.alert-actions`: a wrapping row, 8px down and 16px apart (8 when wrapped). */
    const actionRow = (link || actions) && (
      <div className={cn('flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2', size === 'default' && 'mt-2')}>
        {link && (
          <button
            type="button"
            className={cn(
              /* The design's `.alert-link`: Body/sm-bold, underlined, in the type's colour. */
              'cursor-pointer rounded-4 text-body-sm-bold underline underline-offset-4 hover:no-underline',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
            )}
            onClick={onAction}
          >
            {action}
          </button>
        )}
        {actions}
      </div>
    );

    return (
      <div
        ref={ref}
        role={type === 'error' || type === 'warning' ? 'alert' : 'status'}
        className={cn(alert({ type, size }), className)}
        {...props}
      >
        <Icon name={ICON[type]} size={20} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {size === 'default' && title != null && <p className="text-body-sm-bold">{title}</p>}
          {message != null && <p className="text-body-sm-regular">{message}</p>}
          {size === 'default' && actionRow}
        </div>
        {size === 'compact' && actionRow}
        {showDismiss && (
          <IconButton
            icon="close"
            label={dismissLabel}
            size={32}
            /* -m-2: the 32px button takes a 16px slot, so it doesn't make the alert taller. */
            className="-m-2"
            onClick={() => {
              setDismissed(true);
              onDismiss?.();
            }}
          />
        )}
      </div>
    );
  },
);
Alert.displayName = 'Alert';

export const ALERT_TYPES = ['info', 'success', 'warning', 'error'] as const;
export const ALERT_SIZES = ['default', 'compact'] as const;
