import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Alert } from '../alert';
import { Button } from '../button';
import { Icon } from '../icon';
import { Overlay } from '../overlay';

/**
 * ModalConfirm — built from the CAF Figma library, page "Modals":
 * `Modal / Confirm` (Type × Title, Message), the confirmation for Approve,
 * Reject, Stop and Delete.
 *
 * Figma → code:
 * - Type → `type`: default or destructive. Default shows the info tile
 *   (`accent.info.tonal`, Info glyph) and a Default Button; Destructive the
 *   critical tile (`accent.critical.tonal`, Warning glyph) and a Destructive
 *   Button.
 * - Title → `title`: Body/lg-semibold, `text.primary`, the dialog's name.
 * - Message → `message`: Body/sm-regular, `text.secondary`; it describes the
 *   dialog, so screen readers read it on open.
 * - The two Button instances, whose labels Figma says to edit →
 *   `cancelLabel` (Text, default "Cancel") and `confirmLabel` (default
 *   "Confirm", or "Delete" when destructive). Cancel calls `onClose`; the
 *   other calls `onConfirm`.
 *
 * The new CAF design (Dec 2026; Components board, "Dialogs", and the Costs
 * screen's confirms) restyles it:
 * - The panel: radius 16 (was 12), `shadow-elevation-5` (was 4; the design's
 *   softer shadow waits on GDL issue #13), 24px padding (20 at the bottom),
 *   24px between the text and the actions (was 20). Width: the design's 440
 *   → 448 (`max-w-md`), as before.
 * - The title is Heading/md-bold (20 / 700; Poppins waits on GDL issue #14),
 *   the message Body/sm-regular in `text.subtle`, 6px under it.
 * - The icon tile: 40×40, radius 20 (round), 12px from the text (design: 14).
 * - The actions are 8px apart (was 12).
 * - When the action fails, pass `error` (what failed, e.g. "We couldn't
 *   delete cost #6841"): an error Alert shows under the message with
 *   `errorMessage` ("Nothing changed…"), and the confirming button reads
 *   `retryLabel` ("Try again"). Pass `busy` while it runs: the button shows a
 *   spinner and ignores a second click.
 *
 * It is an `alertdialog`: the user has to answer. Focus opens on Cancel, the
 * safe answer. Escape and Cancel close it; a click on the backdrop doesn't
 * (Figma has no close button, and a stray click shouldn't count as an answer).
 * It never closes itself: the owner sets `open`, after acting on `onConfirm`.
 * Where code departs from Figma, the reason is in docs/figma-sync.md
 * ("ModalConfirm").
 */
const tile = cva('inline-flex size-10 shrink-0 items-center justify-center rounded-20', {
  variants: {
    type: {
      /* Type=Default — Info, accent.info.tonal. */
      default: 'bg-accent-info-tonal-surface-default text-accent-info-tonal-content-default',
      /* Type=Destructive — Warning, accent.critical.tonal. */
      destructive: 'bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default',
    },
  },
  defaultVariants: { type: 'default' },
});

export type ModalConfirmType = 'default' | 'destructive';

export interface ModalConfirmProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'title' | 'role' | 'aria-modal' | 'aria-label' | 'aria-labelledby' | 'children'
  > {
  /** Whether it is open. */
  open: boolean;
  /** Asked to close: Cancel and Escape. Set `open` to false. */
  onClose: () => void;
  /** The confirming button calls it. Close the dialog there when the action is done. */
  onConfirm: () => void;
  /** Figma Title, e.g. "Delete cost center?". */
  title: React.ReactNode;
  /** Figma Message: what happens if the user confirms. */
  message: React.ReactNode;
  /** Figma Type: default or destructive. */
  type?: ModalConfirmType;
  /** The confirming button's label. Default "Confirm", or "Delete" when destructive. */
  confirmLabel?: React.ReactNode;
  /** The cancelling button's label. Default "Cancel". */
  cancelLabel?: React.ReactNode;
  /** The action is running: the confirming button shows a spinner and ignores clicks. */
  busy?: boolean;
  /** The confirming button's label while `busy`, e.g. "Deleting…". Default: its label. */
  busyLabel?: React.ReactNode;
  /** The action failed: what failed, e.g. "We couldn't delete cost #6841". Shows an error Alert and a Try again button. */
  error?: React.ReactNode;
  /** Under `error`: what happened and what to do. */
  errorMessage?: React.ReactNode;
  /** The confirming button's label after a failure. Default "Try again". */
  retryLabel?: React.ReactNode;
}

const ERROR_MESSAGE = 'Nothing changed. Check your connection, then try again.';

export const ModalConfirm = React.forwardRef<HTMLDivElement, ModalConfirmProps>(function ModalConfirm(
  {
    open,
    onClose,
    onConfirm,
    title,
    message,
    type = 'default',
    confirmLabel,
    cancelLabel = 'Cancel',
    busy = false,
    busyLabel,
    error,
    errorMessage = ERROR_MESSAGE,
    retryLabel = 'Try again',
    className,
    'aria-describedby': describedBy,
    ...props
  },
  ref,
) {
  const id = React.useId();
  const titleId = `${id}-title`;
  const messageId = `${id}-message`;
  const cancelRef = React.useRef<HTMLButtonElement | null>(null);
  const destructive = type === 'destructive';
  const failed = error !== undefined && error !== null && error !== false && error !== '';

  return (
    <Overlay
      {...props}
      ref={ref}
      open={open}
      onClose={onClose}
      role="alertdialog"
      dismissible={false}
      placement="center"
      initialFocusRef={cancelRef}
      aria-labelledby={titleId}
      aria-describedby={[messageId, describedBy].filter(Boolean).join(' ')}
      data-type={type}
      className={cn(
        'flex max-h-full w-full max-w-md flex-col gap-6 overflow-y-auto rounded-16 p-6 pb-5',
        'border border-stroke-subtle bg-surface-base text-text-primary shadow-elevation-5',
        className,
      )}
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-3">
          <span className={tile({ type })} aria-hidden="true" data-part="icon">
            <Icon name={destructive ? 'warning' : 'info'} size={24} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 id={titleId} className="text-heading-md-bold text-text-primary">
              {title}
            </h2>
            <p id={messageId} className="text-body-sm-regular text-text-subtle">
              {message}
            </p>
          </div>
        </div>
        {failed && <Alert type="error" title={error} message={errorMessage} data-part="error" />}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button ref={cancelRef} variant="text" onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button variant={destructive ? 'destructive' : 'default'} busy={busy} busyLabel={busyLabel} onClick={onConfirm}>
          {failed ? retryLabel : (confirmLabel ?? (destructive ? 'Delete' : 'Confirm'))}
        </Button>
      </div>
    </Overlay>
  );
});
ModalConfirm.displayName = 'ModalConfirm';

export const MODAL_CONFIRM_TYPES = ['default', 'destructive'] as const;
