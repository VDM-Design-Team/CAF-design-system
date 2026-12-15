import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { Icon, type IconName } from '../icon';

/**
 * LoadError — from the new CAF design (Dec 2026, "Table controls", `.load-err`):
 * what a list, table or panel shows in place of its content when the content
 * failed to load ("We couldn't load drafts"). It is EmptyState's sibling: an
 * empty list has nothing to show; a load error couldn't get it.
 *
 * - `title`: what failed, "We couldn't load <the thing>".
 * - `description`: why, if known, and what to do ("CAF didn't get a response
 *   from the server. Check your connection, then try again. If it keeps
 *   happening, contact support.").
 * - `status` and `reference`: the request's HTTP status (`503`) and the code
 *   support can look up (`CAF-7Q2X-COST`), on one line under the text:
 *   "Error 503 · Reference CAF-7Q2X-COST". Either can be left out. The
 *   reference is a `<code>` that selects in one click, to paste into a message.
 * - `onRetry`: shows the Try again button (Primary), labelled `retryLabel`.
 *   While `retrying`, it is busy ("Trying again…") and ignores clicks.
 * - `actions`: your own buttons after it, e.g. Contact support as an outlined
 *   `<Button href>`.
 * - `icon`: the tile's glyph, default `offline-cloud`.
 *
 * Centred in the space it is given, at most 512 wide, 48px top and bottom.
 * The 48px tile is the critical tonal pair (the design's 52 snaps to 48) with
 * a 24px icon; the title is Title/md-semibold in text.primary, the
 * description Body/sm-regular in text.subtle (the design's 15 snaps to 14, as
 * on EmptyState), the details Caption/md in text.subtle with the reference on
 * the neutral tonal pair. Items are 12px apart, the actions 8px further down
 * and 8px apart.
 *
 * The title is a paragraph, not a heading, as on EmptyState: it sits under
 * the page's or the section's own heading. The title, description and
 * details are `role="alert"`, so a screen reader announces the failure when
 * it replaces the content. The buttons sit outside the alert: a screen reader
 * reads an alert again whenever anything in it changes, and Try again's label
 * changes while it is busy. `className` styles the root; the ref is its
 * element.
 */

export interface LoadErrorProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** What failed: "We couldn't load drafts". */
  title: React.ReactNode;
  /** Why, if known, and what to do next. */
  description?: React.ReactNode;
  /** The request's HTTP status, shown as "Error 503". */
  status?: number | string;
  /** The code support can look up, e.g. "CAF-7Q2X-COST". */
  reference?: string;
  /** Shows the Try again button, and is called when it is pressed. */
  onRetry?: () => void;
  /** The retry button's label. Default "Try again". */
  retryLabel?: string;
  /** A retry is running: the button is busy ("Trying again…"). */
  retrying?: boolean;
  /** Your own actions after Try again, e.g. a Contact support Button. */
  actions?: React.ReactNode;
  /** The tile's icon. Default `offline-cloud`. */
  icon?: IconName;
}

export const LoadError = React.forwardRef<HTMLDivElement, LoadErrorProps>(function LoadError(
  {
    title,
    description,
    status,
    reference,
    onRetry,
    retryLabel = 'Try again',
    retrying = false,
    actions,
    icon = 'offline-cloud',
    className,
    ...props
  },
  ref,
) {
  const hasStatus = status != null && status !== '';
  const hasDetails = hasStatus || Boolean(reference);
  return (
    <div
      ref={ref}
      className={cn('mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-6 py-12 text-center', className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default"
      >
        <Icon name={icon} size={24} />
      </span>
      <div role="alert" className="flex flex-col items-center gap-3">
        <p className="text-title-md-semibold text-text-primary">{title}</p>
        {description != null && <p className="text-body-sm-regular text-text-subtle">{description}</p>}
        {hasDetails && (
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-caption-md-regular text-text-subtle">
            {hasStatus && <span>Error {status}</span>}
            {hasStatus && reference && <span aria-hidden="true">·</span>}
            {reference && (
              <span>
                Reference{' '}
                <code className="select-all rounded-4 bg-neutral-tonal-surface-default px-1.5 py-0.5 text-neutral-tonal-content-default">
                  {reference}
                </code>
              </span>
            )}
          </p>
        )}
      </div>
      {(onRetry || actions) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <Button busy={retrying} busyLabel="Trying again…" onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
});
LoadError.displayName = 'LoadError';
