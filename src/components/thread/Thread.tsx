import * as React from 'react';
import { cn } from '../../lib/cn';
import { Avatar } from '../avatar';
import { Icon } from '../icon';

/**
 * Thread — from the new CAF design (Dec 2026): the Conversation card on the
 * dispute detail page. Messages between the team and a partner, oldest
 * first, with system events in between and internal notes only the team sees.
 *
 * - **Thread** is an ordered list. Name it with `aria-label` or
 *   `aria-labelledby` (the card's heading).
 * - **ThreadMessage** is one message, with a stroke.subtle line above every
 *   item but the first, 20px above and below (design: 18):
 *   - `author`: a 36px Avatar with their initials (decorative; the name is
 *     written beside it). `authorVariant="org"` for the team (design: the
 *     navy circle), `person` (default) for the partner.
 *   - The header: the name in Body/sm-bold, then `authorRole` ("Partner") and
 *     `time` in Caption/md, text.secondary, and any `badge` (a StatusPill).
 *     `dateTime` makes the time a `<time>`.
 *   - `children`: the text in Body/md (design: 15px), keeping its line breaks.
 *   - `attachments`: FileChips (with `action="download"`), stacked 8px apart
 *     under the text, up to 448 wide (design: 420).
 *   - `note`: an internal note. The text sits in a box on the warning tonal
 *     surface with its outline border, and an "Internal note" label with a
 *     lock leads the header. `noteLabel` changes the words.
 * - **ThreadEvent** is something that happened ("Assigned to Maria
 *   Kyriakou"), in Caption/md text.secondary, after a hollow circle under the
 *   avatars' column, then "on" and the `time`.
 *
 * The words are props, for another language: `noteLabel`, `attachmentsLabel`
 * (the attachments list's name) and ThreadEvent's `timeJoiner`.
 */
export const Thread = React.forwardRef<HTMLOListElement, React.OlHTMLAttributes<HTMLOListElement>>(function Thread(
  { className, ...props },
  ref,
) {
  return <ol ref={ref} className={cn('m-0 flex list-none flex-col p-0', className)} {...props} />;
});
Thread.displayName = 'Thread';

/* The FileChips in `attachments`, with fragments opened: `attachments={<>…</>}` lists each file, not 1. */
function files(node: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(node).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? files(child.props.children)
      : [child],
  );
}

/* Every item but the first has a line above it; the first starts flush with the card's top. */
const item = 'border-t border-stroke-subtle first:border-t-0 first:pt-0';

interface TimeProps {
  /** When, as it reads: "Nov 12, 2026 at 10:05". */
  time?: React.ReactNode;
  /** The machine-readable time (ISO 8601): `time` becomes a `<time>`. */
  dateTime?: string;
}

function When({ time, dateTime, className }: TimeProps & { className?: string }) {
  if (!time) return null;
  return dateTime ? (
    <time dateTime={dateTime} className={className}>
      {time}
    </time>
  ) : (
    <span className={className}>{time}</span>
  );
}

export interface ThreadMessageProps extends TimeProps, Omit<React.LiHTMLAttributes<HTMLLIElement>, 'children'> {
  /** Who wrote it: their name, shown in the header and as the avatar's initials. */
  author: string;
  /** `person` (default, the partner) or `org` (the team), as Avatar's. */
  authorVariant?: 'person' | 'org';
  /** Who they are, after the name: "Partner", "You and your team". */
  authorRole?: React.ReactNode;
  /** A StatusPill or Tag after the name ("Withdrawn"). */
  badge?: React.ReactNode;
  /** The message. Line breaks in a string are kept. */
  children: React.ReactNode;
  /** FileChips with `action="download"` (an array, or a fragment): one list item each. */
  attachments?: React.ReactNode;
  /** The attachments list's name. Default "Attachments". */
  attachmentsLabel?: string;
  /** An internal note: only the team sees it. */
  note?: boolean;
  /** The note's label. Default "Internal note". */
  noteLabel?: string;
}

export const ThreadMessage = React.forwardRef<HTMLLIElement, ThreadMessageProps>(function ThreadMessage(
  {
    author,
    authorVariant = 'person',
    authorRole,
    badge,
    time,
    dateTime,
    children,
    attachments,
    attachmentsLabel = 'Attachments',
    note = false,
    noteLabel = 'Internal note',
    className,
    ...props
  },
  ref,
) {
  const fileChips = files(attachments);
  return (
    <li ref={ref} data-note={note || undefined} className={cn(item, 'flex gap-3 py-5', className)} {...props}>
      <Avatar name={author} variant={authorVariant} />
      <div
        data-thread-main=""
        className={cn(
          'min-w-0 flex-1',
          note &&
            'rounded-12 bg-accent-warning-tonal-surface-default px-4 py-3 inset-ring inset-ring-accent-warning-outline-border-default',
        )}
      >
        <div data-thread-header="" className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {note && (
            <span
              data-thread-note-label=""
              className="inline-flex items-center gap-1 text-caption-md-semibold text-accent-warning-tonal-content-default"
            >
              <Icon name="lock" size={16} />
              {noteLabel}
            </span>
          )}
          <span className="text-body-sm-bold text-text-primary">{author}</span>
          {authorRole && <span className="text-caption-md-regular text-text-secondary">{authorRole}</span>}
          {badge}
          <When time={time} dateTime={dateTime} className="text-caption-md-regular text-text-secondary" />
        </div>
        <div
          data-thread-text=""
          className="mt-1.5 text-body-md-regular wrap-anywhere whitespace-pre-wrap text-text-primary"
        >
          {children}
        </div>
        {fileChips.length > 0 && (
          <ul aria-label={attachmentsLabel} className="m-0 mt-3 flex max-w-md list-none flex-col gap-2 p-0">
            {fileChips.map((file, i) => (
              <li key={i}>{file}</li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
});
ThreadMessage.displayName = 'ThreadMessage';

export interface ThreadEventProps extends TimeProps, Omit<React.LiHTMLAttributes<HTMLLIElement>, 'children'> {
  /** What happened: "Assigned to Maria Kyriakou". */
  children: React.ReactNode;
  /** The word between the event and its time. Default "on". */
  timeJoiner?: string;
}

export const ThreadEvent = React.forwardRef<HTMLLIElement, ThreadEventProps>(function ThreadEvent(
  { children, time, dateTime, timeJoiner = 'on', className, ...props },
  ref,
) {
  return (
    <li
      ref={ref}
      className={cn(item, 'flex items-center gap-3 py-3 text-caption-md-regular text-text-secondary', className)}
      {...props}
    >
      {/* The avatars' column: 36 wide, the circle centred in it. */}
      <span data-thread-marker="" aria-hidden="true" className="flex w-9 shrink-0 justify-center text-text-tertiary">
        <Icon name="circle" size={16} />
      </span>
      <span className="min-w-0 wrap-anywhere">
        {children}
        {time && (
          <>
            {` ${timeJoiner} `}
            <When time={time} dateTime={dateTime} />
          </>
        )}
      </span>
    </li>
  );
});
ThreadEvent.displayName = 'ThreadEvent';
