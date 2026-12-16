import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * PendingChangesBar — the bar that holds a page's unsaved edits until they're
 * saved or discarded: "3 unsaved changes", Discard and Save changes. New CAF
 * design, Currencies (admin): `.pending`, under the list of Available
 * switches, which save together.
 *
 * - A panel in neutral.inverted, dark in Light and light in Dark (as a
 *   pressed Chip and BulkSelectionBar), radius 16, Elevation 3. Padding
 *   space.8, and space.20 before the text.
 * - The text (`label`, default "N unsaved change(s)") in Label/md-semibold,
 *   after an 8px dot in the warning colour (accent.warning.filled.surface).
 * - Discard (`onDiscard`, `discardLabel`): a 40px ghost pill in the content
 *   colour, Hover fills it at 10%.
 * - Save changes (`onSave`, `saveLabel`): a 40px pill in the content colour
 *   with the surface colour as its label (the design's light button), 90% on
 *   Hover. `saving` shows `savingLabel` ("Saving…") with `aria-busy`, and
 *   both buttons stop taking presses (`aria-disabled`, so focus stays) until
 *   it ends.
 *
 * It is sticky, `space.16` above the bottom of its scroll container, as wide
 * as its column; the buttons wrap under the text when there's no room. With
 * `count` under 1 it renders nothing, so it can stay in the page. It is a
 * region named "Unsaved changes" (`aria-label`). Saving or discarding takes
 * the bar away with the focus inside it: move focus back to the page (the
 * list, or its heading).
 */

/* Shared by both buttons: 40 high pills, Label/md-semibold, a ring in the content colour on
   keyboard focus (the bar's fill is the ring's background). */
const button = [
  'inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-label-md-semibold whitespace-nowrap transition-colors',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-inverted-content-default',
  'aria-disabled:cursor-not-allowed',
];

export interface PendingChangesBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** How many changes are unsaved. Under 1, the bar renders nothing. */
  count: number;
  /** The text. Default "N unsaved changes" ("1 unsaved change"). */
  label?: React.ReactNode;
  /** Throws the changes away. */
  onDiscard?: () => void;
  /** Saves the changes. */
  onSave?: () => void;
  /** The save is under way: Save shows `savingLabel`, and neither button takes presses. */
  saving?: boolean;
  /** Default "Discard". */
  discardLabel?: string;
  /** Default "Save changes". */
  saveLabel?: string;
  /** Default "Saving…". */
  savingLabel?: string;
}

export const PendingChangesBar = React.forwardRef<HTMLDivElement, PendingChangesBarProps>(
  (
    {
      count,
      label,
      onDiscard,
      onSave,
      saving = false,
      discardLabel = 'Discard',
      saveLabel = 'Save changes',
      savingLabel = 'Saving…',
      className,
      'aria-label': ariaLabel = 'Unsaved changes',
      ...props
    },
    ref,
  ) => {
    if (count < 1) return null;
    return (
      <div
        ref={ref}
        role="region"
        aria-label={ariaLabel}
        className={cn(
          'sticky bottom-4 z-20 flex w-full flex-wrap items-center justify-between gap-3',
          'rounded-16 py-2 pr-2 pl-5 shadow-elevation-3',
          'bg-neutral-inverted-surface-default text-neutral-inverted-content-default',
          className,
        )}
        {...props}
      >
        <span data-pending-count="" className="flex min-w-0 items-center gap-2 text-label-md-semibold tabular-nums">
          <span aria-hidden="true" data-pending-dot="" className="size-2 shrink-0 rounded-full bg-accent-warning-filled-surface-default" />
          {label ?? `${count} unsaved ${count === 1 ? 'change' : 'changes'}`}
        </span>
        <span className="flex shrink-0 gap-1.5">
          <button
            type="button"
            data-pending-discard=""
            aria-disabled={saving || undefined}
            className={cn(button, 'not-aria-disabled:hover:bg-neutral-inverted-content-default/10 aria-disabled:opacity-50')}
            onClick={saving ? undefined : onDiscard}
          >
            {discardLabel}
          </button>
          <button
            type="button"
            data-pending-save=""
            aria-busy={saving || undefined}
            aria-disabled={saving || undefined}
            className={cn(
              button,
              'bg-neutral-inverted-content-default text-neutral-inverted-surface-default',
              'not-aria-disabled:hover:bg-neutral-inverted-content-default/90',
            )}
            onClick={saving ? undefined : onSave}
          >
            {saving ? savingLabel : saveLabel}
          </button>
        </span>
      </div>
    );
  },
);
PendingChangesBar.displayName = 'PendingChangesBar';
