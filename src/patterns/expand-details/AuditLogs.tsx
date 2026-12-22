import * as React from 'react';
import { ChangeDiffRow } from '../../components/change-diff';
import { IconButton } from '../../components/icon-button';
import { Pagination } from '../../components/pagination';
import { SideSheet } from '../../components/side-sheet';
import { Timeline, TimelineGroup, TimelineItem } from '../../components/timeline';
import { formatShortDate, type AuditLogEntry } from '../fixtures';

/**
 * AuditLogTimeline and AuditLogSheet — story-level compositions, not DS
 * components: the audit log of pattern 08, as the new CAF design draws it
 * (Dec 2026): a Timeline in a small SideSheet. It was a table in a large
 * ModalDialog.
 *
 * AuditLogTimeline: the entries under their day ("Oct 8, 2026"), newest
 * first. An entry is a TimelineItem: who did it, a sentence ("Admin Account
 * updated cost #32430") and the time. "Show changes" opens a ChangeDiff under
 * the entry. A deleted cost has nothing to compare: the sentence says it.
 */
export interface AuditLogTimelineProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The entries to show, newest first. */
  entries: readonly AuditLogEntry[];
  /** Ids of the entries whose changes show at first. */
  defaultOpenIds?: readonly string[];
}

/** The entries by day, in the order they come. */
function byDay(entries: readonly AuditLogEntry[]) {
  const days = new Map<string, AuditLogEntry[]>();
  for (const entry of entries) {
    const day = entry.at.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  return [...days];
}

export function AuditLogTimeline({ entries, defaultOpenIds = [], ...props }: AuditLogTimelineProps) {
  return (
    <Timeline {...props}>
      {byDay(entries).map(([day, items]) => (
        <TimelineGroup key={day} label={formatShortDate(day)}>
          {items.map((entry) => (
            <TimelineItem
              key={entry.id}
              data-id={entry.id}
              actor={entry.user.name}
              time={entry.at.slice(11, 16)}
              dateTime={entry.at}
              defaultOpen={defaultOpenIds.includes(entry.id)}
              changes={entry.changes.map((change) => (
                <ChangeDiffRow key={change.field} field={change.field} before={change.before} after={change.after} />
              ))}
            >
              <strong>{entry.user.name}</strong> {entry.activity} cost #{entry.costId}
            </TimelineItem>
          ))}
        </TimelineGroup>
      ))}
    </Timeline>
  );
}

/** Entries per page in the sheet: about a screen's worth. */
export const AUDIT_PAGE_SIZE = 8;

export interface AuditLogSheetProps {
  open: boolean;
  onClose: () => void;
  /** Every entry, newest first; the sheet pages through them. */
  entries: readonly AuditLogEntry[];
  /** Ids of the entries whose changes show at first. */
  defaultOpenIds?: readonly string[];
  /** The header's Refresh: load the entries again. */
  onRefresh?: () => void;
}

/**
 * What View Audit Logs opens: a small SideSheet titled "Audit log", with
 * Refresh before Close, the timeline, and Pagination under it. A new page
 * starts at its top.
 */
export function AuditLogSheet({ open, onClose, entries, defaultOpenIds, onRefresh }: AuditLogSheetProps) {
  const [page, setPage] = React.useState(1);
  const topRef = React.useRef<HTMLDivElement>(null);
  const pageCount = Math.max(1, Math.ceil(entries.length / AUDIT_PAGE_SIZE));
  const shown = entries.slice((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE);

  return (
    <SideSheet
      open={open}
      onClose={onClose}
      title="Audit log"
      size="small"
      actions={<IconButton icon="arrows-clockwise" label="Refresh" onClick={onRefresh} />}
    >
      <div ref={topRef} className="flex scroll-mt-6 flex-col gap-4">
        <AuditLogTimeline entries={shown} defaultOpenIds={defaultOpenIds} />
        <Pagination
          aria-label="Audit log pages"
          page={page}
          pageCount={pageCount}
          onPageChange={(next) => {
            setPage(next);
            topRef.current?.scrollIntoView({ block: 'start' });
          }}
        />
      </div>
    </SideSheet>
  );
}
