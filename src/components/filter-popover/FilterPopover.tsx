import * as React from 'react';
import { Button } from '../button';
import { FilterChip, type FilterChipProps } from '../filter-chip';
import { Popover, type PopoverAlign } from '../popover';
import { RadioOption } from '../radio-option';

/**
 * FilterPopover — from the new CAF design (Dec 2026, Costs' filter row,
 * `.pop` with `.opt-row` and `.pop-f`): a FilterChip that opens a single
 * choice (Payment method, Currency). The user picks a radio, then Apply sets
 * the filter and closes the popover. Clear empties the choice until Apply.
 * Escape or a click outside closes it and keeps the filter as it was.
 *
 * - The trigger is a FilterChip: the dashed "add filter" pill with nothing
 *   applied, "Payment method: SEPA" with a clear (×) button once a choice is
 *   applied. The × clears the filter at once, without opening the popover.
 * - The panel is a non-modal `role="dialog"` named "<label> filter". It has a
 *   fieldset whose legend is `title` (default: `label`), set as a 12/700
 *   upper-case heading in text.subtle. Under it is one 36px row per option,
 *   which turns brand-tinted on hover. Clear (ghost) and Apply (primary) sit
 *   below a divider.
 * - Opening it moves focus to the checked radio, or to the first one. Apply,
 *   Escape and Clear-then-Apply put focus back on the chip.
 *
 * `value` / `defaultValue` / `onValueChange` hold the applied choice (`null`:
 * no filter). `open` / `defaultOpen` / `onOpenChange` control the panel.
 * Every other prop, and the ref, go to the chip's button.
 *
 * Sizes: the design's 280px panel is 256 (w-64, the popover's width
 * elsewhere), its 16px radios are CAF's 20px Radio, and its 10px label gap is
 * 8. Its 12px padding, radius 12 and 6px button gap are on GDL's scale. The
 * heading's .04em letter spacing is dropped (GDL has no tracking token).
 * The design's date filters (Period, Created) use the range calendar, which
 * is not part of this component.
 */

export interface FilterPopoverOption {
  /** What `value` and `onValueChange` refer to. */
  value: string;
  /** What the row and the applied chip show. Default: `value`. */
  label?: React.ReactNode;
}

export interface FilterPopoverProps
  extends Omit<FilterChipProps, 'label' | 'value' | 'onClear' | 'defaultValue' | 'onChange'> {
  /** The filter's name, on the chip and in the panel's name: "Payment method". */
  label: string;
  /** The panel's heading. Default: `label`. The design's Period says "Cost period overlaps". */
  title?: string;
  /** The choices, in order. A string is shorthand for `{ value: s }`. */
  options: ReadonlyArray<string | FilterPopoverOption>;
  /** The applied choice (controlled), or `null` for no filter. */
  value?: string | null;
  /** The applied choice at first (uncontrolled). Default: none. */
  defaultValue?: string | null;
  /** Called with the new choice when Apply changes it, or `null` when it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** The panel is showing (controlled). */
  open?: boolean;
  /** Start with the panel showing (uncontrolled). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The chip's edge the panel lines up with: left (default) or right. It flips at the viewport's side. */
  align?: PopoverAlign;
  /** Render the panel on `document.body`, for a filter row inside a container that clips. */
  portal?: boolean;
}

export const FilterPopover = React.forwardRef<HTMLButtonElement, FilterPopoverProps>(function FilterPopover(
  {
    label,
    title,
    options,
    value,
    defaultValue = null,
    onValueChange,
    open,
    defaultOpen = false,
    onOpenChange,
    align,
    portal,
    className,
    ...chipProps
  },
  ref,
) {
  const items = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : { ...o, label: o.label ?? o.value }));

  const [uncontrolledValue, setUncontrolledValue] = React.useState<string | null>(defaultValue);
  const current = value !== undefined ? value : uncontrolledValue;
  const commit = (next: string | null) => {
    if (value === undefined) setUncontrolledValue(next);
    if (next !== current) onValueChange?.(next);
  };

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  /* The choice in the panel, applied only by Apply. It starts from the applied choice every time the panel opens. */
  const [draft, setDraft] = React.useState<string | null>(current);
  const [wasOpen, setWasOpen] = React.useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setDraft(current);
  }

  /* When it opens (not when it mounts open, as Popover), focus the checked radio or the first.
     Popover's own effect runs first, as the child's. */
  const panelRef = React.useRef<HTMLDivElement>(null);
  const openedBefore = React.useRef(isOpen);
  React.useEffect(() => {
    const opening = isOpen && !openedBefore.current;
    openedBefore.current = isOpen;
    if (!opening) return;
    const radios = panelRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    if (!radios?.length) return;
    (Array.from(radios).find((r) => r.checked) ?? radios[0]).focus();
  }, [isOpen]);

  const name = React.useId();
  const chosen = items.find((item) => item.value === current);

  return (
    <Popover
      className={className}
      trigger={
        <FilterChip ref={ref} {...chipProps} label={label} value={chosen?.label}
          onClear={() => {
            commit(null);
            if (isOpen) setOpen(false);
          }}
        />
      }
      open={isOpen}
      onOpenChange={setOpen}
      panelRole="dialog"
      label={`${label} filter`}
      align={align}
      portal={portal}
      panelRef={panelRef}
      /* The design's .pop: radius 12, 12px padding; 280 wide snapped to 256. */
      panelClassName="w-64 rounded-12 p-3"
    >
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 px-1 text-caption-md-bold text-text-subtle uppercase">{title ?? label}</legend>
        <div className="flex flex-col gap-0.5">
          {items.map((item) => (
            <RadioOption
              key={item.value}
              name={name}
              value={item.value}
              label={item.label}
              checked={draft === item.value}
              onChange={() => setDraft(item.value)}
              /* The design's .opt-row: 36 high, 6px sides, radius 8, the brand tint on hover. */
              className="flex min-h-9 w-full rounded-8 px-1.5 hover:bg-surface-brand-faint"
            />
          ))}
        </div>
      </fieldset>
      {/* The design's .pop-f: a divider, then Clear and Apply on the right, 6px apart. */}
      <div className="mt-3 flex justify-end gap-1.5 border-t border-stroke-subtle pt-3">
        <Button variant="text" size="small" onClick={() => setDraft(null)}>
          Clear
        </Button>
        <Button
          size="small"
          onClick={() => {
            commit(draft);
            setOpen(false);
          }}
        >
          Apply
        </Button>
      </div>
    </Popover>
  );
});
FilterPopover.displayName = 'FilterPopover';
