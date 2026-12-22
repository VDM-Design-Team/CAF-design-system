import * as React from 'react';
import { cn } from '../../lib/cn';
import { Avatar } from '../avatar';
import { ChangeDiff } from '../change-diff';
import { Icon, type IconName } from '../icon';

/**
 * Timeline — from the new CAF design (Dec 2026): the cost detail's Activity
 * tab and the audit log drawer. What happened to something, newest first,
 * grouped by day.
 *
 * - **Timeline** stacks the days, 20px apart.
 * - **TimelineGroup** is one day: a `<section>` named by its heading ("Today",
 *   "Nov 18, 2026"), Caption/md-semibold in text.secondary, then the events as
 *   an ordered list. `headingLevel` fits it into the page's outline (default 3).
 * - **TimelineItem** is one event, 12px above and below, with a stroke.subtle
 *   line between events:
 *   - `actor`: who did it, as a 32px Avatar (their initials; decorative, as
 *     the sentence names them). Or `icon` for something the system did (an
 *     export, a reminder) in a neutral circle.
 *   - `children`: the sentence, Body/sm in text.primary ("**Maria K.**
 *     approved cost #1042"). Put the name in `<strong>`.
 *   - `status`: a TimelineStatusChange (the from → to pills) under the sentence.
 *   - `time`: when, Caption/md in text.secondary; `dateTime` makes it a `<time>`.
 *   - `changes`: ChangeDiffRows. The time line then says how many fields
 *     changed and has a "Show changes" link (a button with `aria-expanded`)
 *     that opens a ChangeDiff under the event. `defaultOpen` starts it open.
 * - **TimelineStatusChange**: two StatusPills with an arrow between them,
 *   read as "Pending to Approved".
 *
 * Snapped from the design: the day heading, time and change count are
 * Caption/md (12px; design 13px); the heading keeps the design's 6px above
 * it, and the first event's own 12px spaces it below (design: 6 + 12).
 */
export const Timeline = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function Timeline(
  { className, ...props },
  ref,
) {
  return <div ref={ref} className={cn('flex flex-col gap-5', className)} {...props} />;
});
Timeline.displayName = 'Timeline';

export interface TimelineGroupProps extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  /** The day: "Today", "Yesterday", "Nov 18, 2026". */
  label: React.ReactNode;
  /** The heading's level in the page's outline. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The day's TimelineItems, newest first. */
  children: React.ReactNode;
}

export const TimelineGroup = React.forwardRef<HTMLElement, TimelineGroupProps>(function TimelineGroup(
  { label, headingLevel = 3, children, className, ...props },
  ref,
) {
  const headingId = `${React.useId()}-heading`;
  const Heading = `h${headingLevel}` as const;
  return (
    <section ref={ref} aria-labelledby={headingId} className={cn('flex flex-col', className)} {...props}>
      <Heading id={headingId} className="m-0 pt-1.5 text-caption-md-semibold text-text-secondary">
        {label}
      </Heading>
      <ol className="m-0 list-none p-0">{children}</ol>
    </section>
  );
});
TimelineGroup.displayName = 'TimelineGroup';

/* The rows in `changes`, with fragments opened: `changes={<>…</>}` counts its rows, not 1. */
function rows(node: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(node).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? rows(child.props.children)
      : [child],
  );
}

export interface TimelineItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'children'> {
  /** Who did it: their name, shown as a 32px Avatar with their initials. */
  actor?: string;
  /** `person` (default) or `org`, as Avatar's. */
  actorVariant?: 'person' | 'org';
  /** For an event with no person (the system): an icon in a neutral circle, in the avatar's place. */
  icon?: IconName;
  /** The sentence: "<strong>Maria K.</strong> approved cost #1042". */
  children: React.ReactNode;
  /** A TimelineStatusChange, under the sentence. */
  status?: React.ReactNode;
  /** When, as it reads: "10:42", "2 hours ago". */
  time?: React.ReactNode;
  /** The machine-readable time (ISO 8601): `time` becomes a `<time>`. */
  dateTime?: string;
  /** The changed fields: ChangeDiffRows (an array, or a fragment). Adds the count and a "Show changes" link. */
  changes?: React.ReactNode;
  /** The count before the link. Default "1 field changed" / "N fields changed". */
  changesSummary?: React.ReactNode;
  /** The link's words. Default "Show changes" / "Hide changes". */
  changesLabels?: { show: string; hide: string };
  /** Start with the changes open. Default false. */
  defaultOpen?: boolean;
}

export const TimelineItem = React.forwardRef<HTMLLIElement, TimelineItemProps>(function TimelineItem(
  {
    actor,
    actorVariant = 'person',
    icon,
    children,
    status,
    time,
    dateTime,
    changes,
    changesSummary,
    changesLabels = { show: 'Show changes', hide: 'Hide changes' },
    defaultOpen = false,
    className,
    ...props
  },
  ref,
) {
  const [open, setOpen] = React.useState(defaultOpen);
  const changesId = `${React.useId()}-changes`;
  const count = rows(changes).length;
  const hasChanges = count > 0;
  const summary = changesSummary ?? `${count} ${count === 1 ? 'field' : 'fields'} changed`;

  return (
    <li ref={ref} className={cn('flex gap-3 border-b border-stroke-subtle py-3 last:border-b-0', className)} {...props}>
      {actor ? (
        <Avatar name={actor} variant={actorVariant} data-timeline-marker="" className="size-8 text-caption-md-bold" />
      ) : icon ? (
        <span
          aria-hidden="true"
          data-timeline-marker=""
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-neutral-faint text-text-secondary"
        >
          <Icon name={icon} size={16} />
        </span>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p data-timeline-text="" className="m-0 text-body-sm-regular wrap-anywhere text-text-primary">
          {children}
        </p>
        {status}
        {(time || hasChanges) && (
          <div
            data-timeline-meta=""
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption-md-regular text-text-secondary"
          >
            {time && (dateTime ? <time dateTime={dateTime}>{time}</time> : <span>{time}</span>)}
            {hasChanges && (
              <>
                <span>{summary}</span>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={changesId}
                  onClick={() => setOpen(!open)}
                  className={cn(
                    'cursor-pointer rounded-4 text-caption-md-semibold text-text-link-default underline underline-offset-2',
                    'hover:text-text-link-hover hover:no-underline',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
                  )}
                >
                  {open ? changesLabels.hide : changesLabels.show}
                </button>
              </>
            )}
          </div>
        )}
        {hasChanges && (
          <div id={changesId} hidden={!open} className="mt-1">
            {open && <ChangeDiff>{changes}</ChangeDiff>}
          </div>
        )}
      </div>
    </li>
  );
});
TimelineItem.displayName = 'TimelineItem';

export interface TimelineStatusChangeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The status before: a StatusPill. */
  from: React.ReactNode;
  /** The status after: a StatusPill. */
  to: React.ReactNode;
  /** Read between them. Default "to". */
  toLabel?: string;
}

export const TimelineStatusChange = React.forwardRef<HTMLSpanElement, TimelineStatusChangeProps>(
  function TimelineStatusChange({ from, to, toLabel = 'to', className, ...props }, ref) {
    return (
      <span ref={ref} className={cn('flex flex-wrap items-center gap-1.5', className)} {...props}>
        {from}
        <Icon name="arrow-right" size={16} className="text-text-secondary" />
        <span className="sr-only">{` ${toLabel} `}</span>
        {to}
      </span>
    );
  },
);
TimelineStatusChange.displayName = 'TimelineStatusChange';
