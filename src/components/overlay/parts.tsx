import * as React from 'react';
import { cn } from '../../lib/cn';
import { IconButton } from '../icon-button';
import { useScrollableTabStop } from '../../lib/useScrollableTabStop';

/*
 * The three bands Modal / Dialog and Panel / Side Sheet share in Figma: a
 * Header (title, close), a Body that holds the Content slot, and a Footer of
 * actions. Private to ModalDialog and SideSheet; not exported from the
 * package. Each band's bindings are in docs/figma-sync.md ("ModalDialog").
 *
 * Header and Footer are plain <div>s, not <header> / <footer>: those can map
 * to banner and contentinfo landmarks, and a page already has its own.
 */

export interface OverlayHeaderProps {
  title: React.ReactNode;
  titleId: string;
  description?: React.ReactNode;
  descriptionId?: string;
  /** Icon buttons before Close (Modal / Dialog's Show Actions + Actions). */
  actions?: React.ReactNode;
  onClose: () => void;
}

/* Header: 20px top and bottom, 24px sides, 12px between the title group and
   the close button, a 1px stroke.subtle line under it. The title group stacks
   the title (Heading/md-bold, 20 / 700, text.primary: the new CAF design's
   dialog and drawer title, Dec 2026) over the description (Body/sm-regular,
   text.subtle), 4px apart. Header Actions holds the optional `actions`
   (Modal / Dialog's Show Actions, since 5 Nov 2026), then Close (Button /
   Icon: an IconButton named "Close"), space.4 apart.

   The 36px buttons are centred on the title's first line, also when it wraps
   or has a description: Header Actions is one title line high (h-lh, in the
   title's own type) and the buttons run past it, above and below. min-h-9
   keeps room for them, so a one-line header is still 77 high. */
export function OverlayHeader({ title, titleId, description, descriptionId, actions, onClose }: OverlayHeaderProps) {
  return (
    <div data-part="header" className="shrink-0 border-b border-stroke-subtle px-6 py-5">
      <div className="flex min-h-9 items-center">
        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={titleId} className="text-heading-md-bold text-text-primary">
              {title}
            </h2>
            {description !== undefined && (
              <p id={descriptionId} className="text-body-sm-regular text-text-subtle">
                {description}
              </p>
            )}
          </div>
          <div data-part="header-actions" className="flex h-lh shrink-0 items-center gap-1 text-heading-md-bold">
            {actions}
            <IconButton icon="x" label="Close" onClick={onClose} />
          </div>
        </div>
      </div>
    </div>
  );
}

export interface OverlayRecordHeaderProps {
  title: React.ReactNode;
  titleId: string;
  /** Beside the title: a StatusPill. */
  status?: React.ReactNode;
  /** Before Close: where the record is in its list, and Previous / Next. */
  stepper?: React.ReactNode;
  onClose: () => void;
}

/* The header of a sheet that shows one record (the new CAF design's Cost
   detail drawer, Dec 2026): 16px top and bottom, 24px left and 20px right,
   everything centred on one line. The title is small and muted (Label/sm-bold,
   text.subtle), because the record's own name heads the body; the status sits
   8px after it, or on its own line under it when the header is narrow (a
   phone). The title and the status are polite live regions: stepping keeps the
   focus on the arrow, so they tell a screen reader which record it is on. */
export function OverlayRecordHeader({ title, titleId, status, stepper, onClose }: OverlayRecordHeaderProps) {
  return (
    <div
      data-part="header"
      className="@container flex shrink-0 flex-wrap items-center gap-2 border-b border-stroke-subtle py-4 pr-5 pl-6"
    >
      <h2 id={titleId} aria-live="polite" className="min-w-0 text-label-sm-bold text-text-subtle tabular-nums">
        {title}
      </h2>
      {status && (
        <div data-part="status" aria-live="polite" className="flex @max-md:order-last @max-md:w-full">
          {status}
        </div>
      )}
      <div data-part="header-actions" className="ml-auto flex shrink-0 items-center gap-1">
        {stepper}
        <IconButton icon="x" label="Close" tooltipPlacement="bottom" onClick={onClose} />
      </div>
    </div>
  );
}

export interface OverlayBodyProps {
  children?: React.ReactNode;
  /** Fill the panel's height (the side sheet's Body is Fill in Figma). */
  fill?: boolean;
  className?: string;
  /** The scrolling element, for an owner that scrolls it. */
  scrollRef?: React.RefObject<HTMLDivElement | null>;
}

/* Body: 24px on every side, 16px between children. It scrolls when the
   content is taller than the panel, and is then a tab stop, so the keyboard
   can scroll it. */
export function OverlayBody({ children, fill = false, className, scrollRef }: OverlayBodyProps) {
  const ownRef = React.useRef<HTMLDivElement | null>(null);
  const ref = scrollRef ?? ownRef;
  const tabIndex = useScrollableTabStop(ref, true);
  return (
    <div
      ref={ref}
      tabIndex={tabIndex}
      data-part="body"
      className={cn(
        'flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-6',
        fill && 'flex-1',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused',
        className,
      )}
    >
      {children}
    </div>
  );
}

/* Footer: 16px top and bottom, 24px sides, actions at the right end 8px
   apart (the new CAF design; was 12), a 1px stroke.subtle line over it. */
export function OverlayFooter({ children }: { children?: React.ReactNode }) {
  return (
    <div data-part="footer" className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stroke-subtle px-6 py-4">
      {children}
    </div>
  );
}
