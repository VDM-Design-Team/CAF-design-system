import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * Stats — the row of totals above a list in the new CAF design (Exports:
 * Total, Ready, Preparing, Failed; Announcements): `dl.stats` with a
 * `.stat` per total. It replaces StatCard's icon tiles with a plain label,
 * an optional coloured dot, and the number.
 *
 * - Stats is the `<dl>`: the cards share the width, at least 128px each
 *   (`space.128`), 16px apart, wrapping when there's no room; on a phone
 *   (under `sm`) they stack. Cards on one line are as tall as the tallest.
 * - Stat is one total: a `<div>` holding the `<dt>` (`label`) and the `<dd>`
 *   (`value`), so a screen reader reads "Ready, 23".
 *   - surface.base, a 1px stroke.subtle edge inside (as StatCard), radius
 *     12, padding space.20, 4px between label and value.
 *   - Label: Caption/md-semibold, text.secondary. `tone` adds an 8px dot
 *     before it in accent.<tone>.filled.surface (success, warning,
 *     critical, info, pending). The dot is decorative: the label says what
 *     the total is.
 *   - Value: Heading/lg-bold, text.primary, tabular figures.
 *
 * They replace StatCard and StatRow, which are deprecated (15 Dec 2026).
 */

const dot = cva('size-2 shrink-0 rounded-full', {
  variants: {
    tone: {
      success: 'bg-accent-success-filled-surface-default',
      warning: 'bg-accent-warning-filled-surface-default',
      critical: 'bg-accent-critical-filled-surface-default',
      info: 'bg-accent-info-filled-surface-default',
      pending: 'bg-accent-pending-filled-surface-default',
    },
  },
});

export type StatTone = 'success' | 'warning' | 'critical' | 'info' | 'pending';

/** The tones, in the order the design's Exports row uses them, then the rest. */
export const STAT_TONES = ['success', 'warning', 'critical', 'info', 'pending'] as const satisfies readonly StatTone[];

export interface StatProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What the total counts, e.g. "Ready". The `<dt>`. */
  label: React.ReactNode;
  /** The total, e.g. 23. The `<dd>`. */
  value: React.ReactNode;
  /** Adds a dot before the label in this accent colour. None by default. */
  tone?: StatTone;
}

export const Stat = React.forwardRef<HTMLDivElement, StatProps>(({ label, value, tone, className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex min-w-0 grow basis-full flex-col gap-1 rounded-12 bg-surface-base p-5 inset-ring inset-ring-stroke-subtle sm:basis-32',
      className,
    )}
    {...props}
  >
    <dt className="flex items-center gap-2 text-caption-md-semibold text-text-secondary">
      {tone && <span aria-hidden="true" data-stat-dot={tone} className={dot({ tone })} />}
      {label}
    </dt>
    <dd className="m-0 text-heading-lg-bold text-text-primary tabular-nums">{value}</dd>
  </div>
));
Stat.displayName = 'Stat';

export type StatsProps = React.HTMLAttributes<HTMLDListElement>;

export const Stats = React.forwardRef<HTMLDListElement, StatsProps>(({ className, ...props }, ref) => (
  <dl ref={ref} className={cn('m-0 flex flex-wrap gap-4', className)} {...props} />
));
Stats.displayName = 'Stats';
