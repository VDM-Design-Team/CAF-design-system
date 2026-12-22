import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * ErrorSummary — from the new CAF design (Dec 2026, "Alerts, summaries and
 * toasts", `.esum`): the box at the top of a long form that lists what to fix
 * after a submit ("Fix 2 things to send your dispute"). Each item is a button
 * that moves focus to its field. Use it on forms with 4 or more fields; the
 * fields still show their own messages.
 *
 * - `errors`: one item per problem, `{ fieldId, message }`. `message` is the
 *   item's text (say what to do: "Describe the problem"); `fieldId` is the
 *   `id` of the field to focus. When that element can't take focus itself (a
 *   radio group's fieldset, a wrapper), its first focusable control is
 *   focused. The field is scrolled to the middle of the screen. With no
 *   errors, nothing renders.
 * - `title`: the heading. Default "Fix 1 thing" / "Fix N things"; say what
 *   the form does ("Fix 2 things to send your dispute").
 * - `autoFocus` (default true): the summary takes focus when it appears, so
 *   a screen reader reads it and the next Tab goes to the first item. To move
 *   focus to it again on a later submit, give it a new `key`.
 * - `onSelect`: called with the item's `fieldId` after the field is focused.
 *
 * The look is Alert's error type: accent.critical.tonal on the surface, a
 * 1px accent.critical.outline.border inside the edge (Alert's, for 3:1),
 * radius 12, 16px padding (the design's 14 / 16 snaps), the 20px
 * `alert-filled` icon 12px before the text, 2px down to sit centred on the
 * title's 24px line. The title is Body/md-bold (the
 * design's 15 snaps to 16) in accent.critical.tonal.content; the list is
 * Body/sm-regular in text.primary, bulleted, 6px under the title, with the
 * items underlined and turning critical on hover.
 *
 * It is `role="alert"` (named by its title) and focusable (`tabIndex=-1`,
 * with the 2px stroke.focused ring on keyboard focus). `className` styles the
 * box; the ref is its element.
 */

export interface ErrorSummaryItem {
  /** The `id` of the field this item focuses. */
  fieldId: string;
  /** What to fix, as an instruction ("Describe the problem"). */
  message: React.ReactNode;
}

export interface ErrorSummaryProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title' | 'children' | 'role' | 'onSelect'
> {
  /** One item per problem, in the form's order. With none, nothing renders. */
  errors: ReadonlyArray<ErrorSummaryItem>;
  /** The heading. Default "Fix 1 thing" / "Fix N things". */
  title?: React.ReactNode;
  /** Take focus when it appears. Default true. */
  autoFocus?: boolean;
  /** Called with the item's `fieldId` after its field is focused. */
  onSelect?: (fieldId: string) => void;
}

const FOCUSABLE =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* The field itself if it can take focus, or its first focusable control (a fieldset, a wrapper). For a radio
   group, the checked radio, as the browser's own Tab would land on it. */
function focusTarget(element: HTMLElement): HTMLElement | null {
  if (element.matches(FOCUSABLE)) return element;
  return (
    element.querySelector<HTMLElement>('input[type="radio"]:checked:not([disabled])') ??
    element.querySelector<HTMLElement>(FOCUSABLE)
  );
}

export const defaultErrorSummaryTitle = (count: number) => `Fix ${count} ${count === 1 ? 'thing' : 'things'}`;

export const ErrorSummary = React.forwardRef<HTMLDivElement, ErrorSummaryProps>(function ErrorSummary(
  { errors, title, autoFocus = true, onSelect, className, ...props },
  ref,
) {
  const uid = React.useId();
  const titleId = `${uid}-title`;
  const own = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => own.current!, []);
  const shown = errors.length > 0;

  React.useEffect(() => {
    if (shown && autoFocus) own.current?.focus();
    // Only when the summary appears: a new `key` remounts it to focus again.
  }, [shown]);

  if (!shown) return null;

  const select = (fieldId: string) => {
    const element = document.getElementById(fieldId);
    const target = element && focusTarget(element);
    if (!target) return;
    target.focus({ preventScroll: true });
    (element ?? target).scrollIntoView?.({ block: 'center' });
    onSelect?.(fieldId);
  };

  return (
    <div
      ref={own}
      role="alert"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cn(
        'flex w-full items-start gap-3 rounded-12 p-4 inset-ring',
        'bg-accent-critical-tonal-surface-default inset-ring-accent-critical-outline-border-default',
        'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
        className,
      )}
      {...props}
    >
      <Icon name="alert-filled" size={20} className="mt-0.5 text-accent-critical-tonal-content-default" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p id={titleId} className="text-body-md-bold text-accent-critical-tonal-content-default">
          {title ?? defaultErrorSummaryTitle(errors.length)}
        </p>
        <ul className="list-disc space-y-0.5 ps-4 text-body-sm-regular text-text-primary marker:text-text-primary">
          {errors.map((error, index) => (
            /* A field can have two problems, so the key counts the earlier items on the same field. */
            <li key={`${error.fieldId}:${errors.slice(0, index).filter((e) => e.fieldId === error.fieldId).length}`}>
              <button
                type="button"
                className={cn(
                  'cursor-pointer rounded-4 text-start underline underline-offset-4',
                  'hover:text-accent-critical-tonal-content-default',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
                )}
                onClick={() => select(error.fieldId)}
              >
                {error.message}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});
ErrorSummary.displayName = 'ErrorSummary';
