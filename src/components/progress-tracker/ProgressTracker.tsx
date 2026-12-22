import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * ProgressTracker — where something is in a fixed series of steps, from the
 * new CAF design (Dec 2026): the partner portal's cost page ("Where it is":
 * Submitted → Approved → Paid).
 *
 * Each step has a 32px round marker, a title and an optional note, joined
 * to the next by a 2px line. A step's `state`:
 * - `done`: the brand fill (`action.primary.surface`) with a white check;
 *   the line after it is the brand colour too.
 * - `current`: the brand ring around its number, with a `surface.brand.faint`
 *   halo; the title in `text.primary`.
 * - `waiting` (held up, on someone else): `accent.warning` — tonal fill,
 *   outline ring and halo, number and title in its colour.
 * - `stopped` (it went wrong or was declined): `accent.critical.filled` with
 *   a white ×; the title in `accent.critical.outline`'s colour.
 * - `todo`: a `stroke.default` ring, number and title in `text.subtle`.
 * Lines after anything but `done` are `stroke.default`.
 *
 * It is an ordered list. The step where things are (`current`, `waiting` or
 * `stopped`) is `aria-current="step"`, and each step's state is read out
 * before its title ("Done: Submitted"; the current step's is "In progress",
 * as `aria-current` already says "current step"); `stateLabels` changes
 * those words. Name it with `aria-label` (or `aria-labelledby`).
 *
 * Layout: `orientation="auto"` (default) lays the steps out in a row, each
 * taking an equal share, and stacks them in a column when its container is
 * narrower than 576px (phones), with short lines between the markers.
 * `horizontal` / `vertical` fix it. `className` styles the wrapper, which
 * is `w-full` for `auto`: a query container takes no width from its
 * content, so in a flex row or grid it would otherwise collapse to 0. The
 * ref and every other prop go to the `<ol>`.
 *
 * Design → code: the marker's number 13px → Label/sm-bold (14px), the note
 * 13px → Body/sm (14px), 10px under the marker → 12, the halo is solid
 * `surface.brand.faint` / the warning tonal fill (the design's is the
 * brand / warning colour at 14%), the phone breakpoint 640 → 576
 * (Tailwind's `xl` container size).
 */
export type ProgressStepState = 'done' | 'current' | 'waiting' | 'stopped' | 'todo';

export interface ProgressStep {
  /** The step's name: "Submitted", "Approved", "Paid". */
  title: React.ReactNode;
  /** A note under it: a date, who it's waiting on, why it stopped. */
  description?: React.ReactNode;
  /** Where this step is. */
  state: ProgressStepState;
}

export interface ProgressTrackerProps extends Omit<React.OlHTMLAttributes<HTMLOListElement>, 'children'> {
  /** The steps, in order. */
  steps: ReadonlyArray<ProgressStep>;
  /** `auto` (default): a row, or a column in a container narrower than 576px. */
  orientation?: 'auto' | 'horizontal' | 'vertical';
  /** The words read before each step's title, by state. */
  stateLabels?: Partial<Record<ProgressStepState, string>>;
}

const STATE_LABELS: Record<ProgressStepState, string> = {
  done: 'Done',
  current: 'In progress',
  waiting: 'Waiting',
  stopped: 'Stopped',
  todo: 'To do',
};

const marker: Record<ProgressStepState, string> = {
  done: 'bg-action-primary-surface-default text-action-primary-content-default inset-ring-action-primary-surface-default',
  current:
    'bg-surface-elevated text-text-brand-medium inset-ring-action-primary-surface-default ring-4 ring-surface-brand-faint',
  waiting:
    'bg-accent-warning-tonal-surface-default text-accent-warning-tonal-content-default inset-ring-accent-warning-outline-border-default ring-4 ring-accent-warning-tonal-surface-default',
  stopped:
    'bg-accent-critical-filled-surface-default text-accent-critical-filled-content-default inset-ring-accent-critical-filled-surface-default',
  todo: 'bg-surface-elevated text-text-subtle inset-ring-stroke-default',
};

const title: Record<ProgressStepState, string> = {
  done: 'text-text-primary',
  current: 'text-text-primary',
  waiting: 'text-accent-warning-outline-content-default',
  stopped: 'text-accent-critical-outline-content-default',
  todo: 'text-text-subtle',
};

export const ProgressTracker = React.forwardRef<HTMLOListElement, ProgressTrackerProps>(function ProgressTracker(
  { steps, orientation = 'auto', stateLabels, className, ...props },
  ref,
) {
  const labels = { ...STATE_LABELS, ...stateLabels };
  /* Classes for each layout; `auto` switches at the container's xl size. */
  const row = orientation === 'horizontal';
  const auto = orientation === 'auto';
  return (
    <div className={cn(auto && '@container w-full', className)}>
      <ol
        ref={ref}
        data-orientation={orientation}
        className={cn('m-0 flex list-none p-0', row ? 'flex-row' : 'flex-col gap-4', auto && '@xl:flex-row @xl:gap-0')}
        {...props}
      >
        {steps.map((step, i) => {
          const last = i === steps.length - 1;
          const here = step.state === 'current' || step.state === 'waiting' || step.state === 'stopped';
          return (
            <li
              key={i}
              data-state={step.state}
              aria-current={here ? 'step' : undefined}
              className={cn(
                'relative flex min-w-0',
                row ? 'flex-1 flex-col gap-3 pr-4' : 'flex-row items-start gap-3',
                auto && '@xl:flex-1 @xl:flex-col @xl:gap-3 @xl:pr-4',
              )}
            >
              {!last && (
                <span
                  aria-hidden="true"
                  data-line=""
                  className={cn(
                    'absolute rounded-full',
                    step.state === 'done' ? 'bg-action-primary-surface-default' : 'bg-stroke-default',
                    /* Row: from 8px after the marker to 8px before the next one, through its middle. */
                    row
                      ? 'top-4 right-2 left-10 h-0.5 -translate-y-1/2'
                      : 'top-9 -bottom-3 left-4 w-0.5 -translate-x-1/2',
                    auto &&
                      '@xl:top-4 @xl:right-2 @xl:bottom-auto @xl:left-10 @xl:h-0.5 @xl:w-auto @xl:translate-x-0 @xl:-translate-y-1/2',
                  )}
                />
              )}
              <span
                aria-hidden="true"
                data-marker=""
                className={cn(
                  'relative flex size-8 shrink-0 items-center justify-center rounded-full text-label-sm-bold tabular-nums inset-ring-2',
                  marker[step.state],
                )}
              >
                {step.state === 'done' ? (
                  <Icon name="check" size={16} />
                ) : step.state === 'stopped' ? (
                  <Icon name="x" size={16} />
                ) : (
                  i + 1
                )}
              </span>
              <span className={cn('flex min-w-0 flex-col gap-0.5', !row && 'mt-1.5', auto && '@xl:mt-0')}>
                <span data-title="" className={cn('text-label-sm-bold', title[step.state])}>
                  <span className="sr-only">{labels[step.state]}: </span>
                  {step.title}
                </span>
                {step.description != null && (
                  <span data-description="" className="text-body-sm-regular text-text-subtle">
                    {step.description}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
});
ProgressTracker.displayName = 'ProgressTracker';
