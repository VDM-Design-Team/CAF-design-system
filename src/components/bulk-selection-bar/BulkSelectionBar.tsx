import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../icon';
import { Tooltip } from '../tooltip';

/**
 * BulkSelectionBar — the pill that appears while rows of a table are
 * selected: "3 selected", the actions that apply to them, and an X that clears
 * the selection. New CAF design, Costs (admin): `.bulk-bar`, with Approve,
 * Reject, Mark as paid and Export; it replaces "Change Status (n)".
 *
 * - A pill in neutral.inverted: dark in Light, light in Dark (as a pressed
 *   Chip and a chosen RadioPill). Elevation 3. Padding space.6, and space.16
 *   before the count; gap space.4.
 * - The count (`selectedLabel`, default "N selected") in Label/md-semibold,
 *   tabular, then a 1×20 divider in the content colour at 20%.
 * - `BulkSelectionBarAction`s as children: 36px pill buttons in the content
 *   colour, Hover fills it at 10%. `icon` puts a 16px glyph before the label.
 *   `count`, when an action applies to only some of the selection, shows a
 *   badge (content at 16%, Caption/md-bold): "Approve 2" of 3 selected.
 * - The X (`onClear`, `clearLabel` "Clear selection"): 36px round, the glyph
 *   at 80% until hovered, with a tooltip that names Esc. Esc anywhere in the
 *   bar clears the selection too, before a SideSheet or dialog around it
 *   sees the key: the first Esc clears, the next closes the sheet.
 *
 * It sits sticky, `space.24` above the bottom of its scroll container,
 * centred. When the actions don't fit they scroll sideways between the count
 * and the X, which stay in view. With `count`
 * under 1 it renders nothing, so it can stay in the page. It is a region
 * named "Bulk actions" (`aria-label`). When the selection is cleared the bar
 * goes away with the focus inside it: move focus back, e.g. to the table's
 * select-all checkbox.
 */

const BarContext = React.createContext<{ count: number }>({ count: 0 });

/* Shared by the actions and the X: the content colour, a 10% fill on hover, a ring in the
   content colour on keyboard focus (the bar's fill is the focus ring's background). */
const control = [
  'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors',
  'enabled:hover:bg-neutral-inverted-content-default/10 enabled:hover:text-neutral-inverted-content-default',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-inverted-content-default',
  'disabled:cursor-not-allowed disabled:opacity-50',
];

export interface BulkSelectionBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** How many rows are selected. Under 1, the bar renders nothing. */
  count: number;
  /** The text before the actions. Default "N selected". */
  selectedLabel?: React.ReactNode;
  /** The actions: BulkSelectionBarAction. */
  children?: React.ReactNode;
  /** Clears the selection: the X, and Esc inside the bar. */
  onClear?: () => void;
  /** The X's accessible name. Default "Clear selection". */
  clearLabel?: string;
}

export const BulkSelectionBar = React.forwardRef<HTMLDivElement, BulkSelectionBarProps>(
  (
    {
      count,
      selectedLabel,
      children,
      onClear,
      clearLabel = 'Clear selection',
      className,
      'aria-label': ariaLabel = 'Bulk actions',
      ...props
    },
    ref,
  ) => {
    const context = React.useMemo(() => ({ count }), [count]);
    const shown = count >= 1;
    const own = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(ref, () => own.current as HTMLDivElement, [shown]);
    const latestClear = React.useRef(onClear);
    latestClear.current = onClear;

    /* Esc anywhere in the bar clears the selection. On window, capturing, as Tooltip's: a
       SideSheet's or a dialog's Escape listener (on document) would otherwise see the key first and
       close the sheet with the rows still selected. */
    React.useEffect(() => {
      if (!shown) return;
      const onKeyDown = (event: KeyboardEvent) => {
        const clear = latestClear.current;
        if (event.key !== 'Escape' || !clear || !(event.target instanceof Node) || !own.current?.contains(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
        clear();
      };
      window.addEventListener('keydown', onKeyDown, true);
      return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [shown]);

    if (!shown) return null;
    return (
      <BarContext.Provider value={context}>
        <div
          ref={own}
          role="region"
          aria-label={ariaLabel}
          className={cn(
            'sticky bottom-6 z-30 mx-auto flex w-fit max-w-full items-center gap-1',
            'rounded-full py-1.5 pr-1.5 pl-4 shadow-elevation-3',
            'bg-neutral-inverted-surface-default text-neutral-inverted-content-default',
            className,
          )}
          {...props}
        >
          <span data-bulk-count="" className="shrink-0 pl-1 text-label-md-semibold whitespace-nowrap tabular-nums">
            {selectedLabel ?? `${count} selected`}
          </span>
          <span aria-hidden="true" data-bulk-divider="" className="mx-1.5 h-5 w-px shrink-0 bg-neutral-inverted-content-default/20" />
          {/* Only the actions scroll when they don't fit: the count and the X stay in view. The
              space.4 of padding (taken back by the margin) keeps the focus ring from being clipped. */}
          <div data-bulk-actions="" className="-m-1 flex min-w-0 items-center gap-1 overflow-x-auto p-1">
            {children}
          </div>
          {onClear && (
            <Tooltip text={`${clearLabel} (Esc)`} describes={false}>
              <button
                type="button"
                data-bulk-clear=""
                aria-label={clearLabel}
                aria-keyshortcuts="Escape"
                className={cn(control, 'ml-1 size-9 text-neutral-inverted-content-default/80')}
                onClick={onClear}
              >
                <Icon name="close" size={20} />
              </button>
            </Tooltip>
          )}
        </div>
      </BarContext.Provider>
    );
  },
);
BulkSelectionBar.displayName = 'BulkSelectionBar';

export interface BulkSelectionBarActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** A 16px glyph before the label. */
  icon?: IconName;
  /**
   * How many of the selected rows the action applies to, when it isn't all of them. Shows a badge
   * after the label, and screen readers hear "2 of 3".
   */
  count?: number;
}

export const BulkSelectionBarAction = React.forwardRef<HTMLButtonElement, BulkSelectionBarActionProps>(
  ({ icon, count, children, className, type = 'button', ...props }, ref) => {
    const { count: selected } = React.useContext(BarContext);
    return (
      <button
        ref={ref}
        type={type}
        data-bulk-action=""
        className={cn(control, 'gap-2 px-4 text-label-md-semibold whitespace-nowrap', className)}
        {...props}
      >
        {icon && <Icon name={icon} size={16} />}
        {children}
        {count !== undefined && (
          <>
            <span
              aria-hidden="true"
              data-bulk-action-count=""
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-inverted-content-default/16 px-1.5 text-caption-md-bold tabular-nums"
            >
              {count}
            </span>
            <span className="sr-only">{`, ${count} of ${selected}`}</span>
          </>
        )}
      </button>
    );
  },
);
BulkSelectionBarAction.displayName = 'BulkSelectionBarAction';
