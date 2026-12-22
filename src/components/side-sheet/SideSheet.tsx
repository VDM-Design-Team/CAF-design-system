import * as React from 'react';
import { cn } from '../../lib/cn';
import { IconButton } from '../icon-button';
import { Overlay } from '../overlay';
import { OverlayBody, OverlayFooter, OverlayHeader, OverlayRecordHeader } from '../overlay/parts';

/**
 * SideSheet — built from the CAF Figma library, page "Modals":
 * `Panel / Side Sheet` (Title, Content, Show Footer), the right-hand sheet
 * for edit flows such as Edit Recurring Cost.
 *
 * Figma → code:
 * - 672 wide, against the right edge of the page Overlay, full height (Figma
 *   draws it 900 tall) → `max-w-2xl` (672) and the viewport's height. On a
 *   narrower screen it takes the full width.
 * - `size` (Dec 2026, the new CAF design's drawers): `large` (default, 672:
 *   Edit Recurring Cost), `medium` (576, `max-w-xl`: Cost detail, drawn
 *   600) or `small` (448, `max-w-md`: Audit log, drawn 460). The design's
 *   widths aren't on the scale, so each takes the nearest narrower width.
 * - Title → `title`: Heading/md-bold (20 / 700, the new CAF design's drawer
 *   title, Dec 2026; was Body/lg-semibold), `text.primary`, the sheet's
 *   accessible name (`aria-labelledby`). The footer's actions are 8px apart.
 * - `status` and `stepper` (Dec 2026, the new CAF design's Cost detail drawer)
 *   → the header of a sheet that shows one record of a list. With either one
 *   the title is small and muted ("Cost #1042", 14 / 700, `text.subtle`),
 *   since the record's own name heads the body; `status` (a StatusPill) sits
 *   beside it; `stepper` adds "1 of 8" and Previous / Next (chevron up /
 *   down) before Close. On the first and last record the arrow is
 *   `aria-disabled`, so it keeps the focus. Stepping scrolls the body back to
 *   the top; the owner swaps the title, status and content.
 * - `actions` (Dec 2026) → icon buttons before Close, as Modal / Dialog's
 *   Show Actions: Audit log's Refresh.
 * - Content (the `_Slot` instance swap) → `children`, in a Body that fills
 *   the height and scrolls.
 * - Show Footer → `showFooter` (default true). The footer's Button instances
 *   (Text "Cancel", Default "Update") → `footer`: pass the Buttons.
 * - The Close Button → IconButton `icon="x"` named "Close"; it calls `onClose`.
 *
 * The panel: `surface.base` fill, a 1px `stroke.subtle` line on its left
 * edge, no radius, `shadow-elevation-4` (Figma: Elevation Dark/4). Header,
 * Body and Footer are Modal / Dialog's bands. It is a modal dialog on an
 * Overlay: portal, focus trap, Escape, backdrop click, focus return, scroll
 * lock. It never closes itself: `onClose` asks, the owner sets `open`. Where
 * code departs from Figma, the reason is in docs/figma-sync.md ("SideSheet").
 */
export type SideSheetSize = 'small' | 'medium' | 'large';

const MAX_WIDTH: Record<SideSheetSize, string> = {
  small: 'max-w-md',
  medium: 'max-w-xl',
  large: 'max-w-2xl',
};

export interface SideSheetStepper {
  /** Which record this is, from 1. */
  position: number;
  /** How many there are. */
  total: number;
  /** What a record is, in lower case: "cost" names the buttons "Previous cost" and "Next cost". */
  noun: string;
  /** Go to the record before this one. Not called on the first. */
  onPrevious: () => void;
  /** Go to the record after this one. Not called on the last. */
  onNext: () => void;
}

export interface SideSheetProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'role' | 'aria-modal' | 'aria-label' | 'aria-labelledby'> {
  /** Whether it is open. */
  open: boolean;
  /** Asked to close: the close button, Escape, a click on the backdrop. Set `open` to false. */
  onClose: () => void;
  /** Figma Title: the heading, and the sheet's accessible name. */
  title: React.ReactNode;
  /** Its widest: `large` (default, 672), `medium` (576, Cost detail) or `small` (448, Audit log). Full width below that. */
  size?: SideSheetSize;
  /** The record's status, beside the title: a StatusPill. Makes the title small and muted. */
  status?: React.ReactNode;
  /** Steps through the list the record came from: "1 of 8", Previous and Next. Makes the title small and muted. */
  stepper?: SideSheetStepper;
  /** Icon buttons in the header, before the stepper and Close: Audit log's Refresh. As ModalDialog's `actions`. */
  actions?: React.ReactNode;
  /** Figma Show Footer. Default true; the footer shows when there is a `footer`. */
  showFooter?: boolean;
  /** The footer's actions, at its right end: usually a Text "Cancel" and a Default Button. */
  footer?: React.ReactNode;
  /** Where focus goes on open. Default: the sheet itself. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** Figma Content: what the sheet holds. */
  children?: React.ReactNode;
}

export const SideSheet = React.forwardRef<HTMLDivElement, SideSheetProps>(function SideSheet(
  { open, onClose, title, size = 'large', status, stepper, actions, showFooter = true, footer, initialFocusRef, className, children, ...props },
  ref,
) {
  const titleId = `${React.useId()}-title`;
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const isRecord = Boolean(status) || stepper !== undefined;
  const step = (go: () => void) => () => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    go();
  };
  const hasFooter = showFooter && footer !== undefined && footer !== null && footer !== false;

  return (
    <Overlay
      {...props}
      ref={ref}
      open={open}
      onClose={onClose}
      placement="right"
      initialFocusRef={initialFocusRef}
      aria-labelledby={titleId}
      className={cn(
        'flex h-full w-full flex-col',
        MAX_WIDTH[size],
        'border-l border-stroke-subtle bg-surface-base text-text-primary shadow-elevation-4',
        className,
      )}
    >
      {isRecord ? (
        <OverlayRecordHeader
          title={title}
          titleId={titleId}
          status={status}
          stepper={
            <>
              {actions}
              {stepper && (
                <>
                  <span className="mr-1 text-body-sm-regular whitespace-nowrap text-text-subtle tabular-nums">
                    {stepper.position.toLocaleString('en')} of {stepper.total.toLocaleString('en')}
                  </span>
                  <IconButton
                    icon="chevron-up"
                    label={`Previous ${stepper.noun}`}
                    tooltipPlacement="bottom"
                    aria-disabled={stepper.position <= 1}
                    onClick={step(stepper.onPrevious)}
                  />
                  <IconButton
                    icon="chevron-down"
                    label={`Next ${stepper.noun}`}
                    tooltipPlacement="bottom"
                    aria-disabled={stepper.position >= stepper.total}
                    onClick={step(stepper.onNext)}
                  />
                </>
              )}
            </>
          }
          onClose={onClose}
        />
      ) : (
        <OverlayHeader title={title} titleId={titleId} actions={actions} onClose={onClose} />
      )}
      <OverlayBody fill scrollRef={bodyRef}>{children}</OverlayBody>
      {hasFooter && <OverlayFooter>{footer}</OverlayFooter>}
    </Overlay>
  );
});
SideSheet.displayName = 'SideSheet';
