import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFormField, useFormFieldControl } from '../form-field';
import { Icon } from '../icon';
import { IconButton } from '../icon-button';
import { Popover } from '../popover';
import type { SelectOptionData } from '../select';
import { selectMenuLayout } from '../select-menu';
import { SelectOption } from '../select-option';
import { TextInput, type TextInputProps } from '../text-input';

/**
 * Combobox — built from the CAF Figma library, page "Form": `_Combobox Input`
 * (State, with a Value), the searchable select: type to filter, then pick
 * from the `Select / Menu` it opens. Form / Field – Combobox puts it under a
 * label (Location, in the Cost Breakdown and Multi-section form patterns).
 *
 * Figma → code (it is a native `<input>`, a TextInput, so most states are
 * the element's own):
 * - State=Default  → nothing chosen: the `placeholder` shows, in text/subtle.
 * - State=Filled   → a chosen option (`value` / `defaultValue`): its label, in text/primary.
 * - State=Focus    → `:focus` (Figma: "typing"): a 2px stroke/focused stroke inside the edge.
 * - State=Error    → `aria-invalid`: the accent/critical/outline border.
 * - State=Disabled → the native `disabled` attribute: the disabled fill and
 *   stroke; the text, the search icon and the caret in text/disabled.
 * - State=Open     → the list showing (`open` / `defaultOpen`, or the user
 *   opening it), which sets `aria-expanded`: Focus's 2px stroke.
 * - Value          → `placeholder` while nothing is chosen, the chosen label
 *   once filled, and what the user types while filtering.
 * - Icon / Search  → Icon `magnifying-glass`, 20px, text/subtle, 12px from the left.
 * - Caret Button   → an IconButton (ghost, 32, `chevron-down`, "Show options"),
 *   4px from the right, so its 16px glyph is 12px in. It opens the full list
 *   without typing, and closes it again. It isn't a tab stop (the input's
 *   ↓ / ↑ do the same) and doesn't take focus from the input.
 * - Select / Menu and Select / Option → the list: Popover's panel with
 *   SelectMenu's layout, and one SelectOption per match (Select's, reused).
 *
 * It is the WAI-ARIA editable combobox with a listbox popup and list
 * autocomplete. Focus stays in the input (`role="combobox"`), which points
 * at the option the keys are on with `aria-activedescendant`.
 * - Typing opens the list and filters it: the options whose label contains
 *   the text (any case), those that start with it first, each group in
 *   `options` order. The first match is the active one, so Enter takes it.
 *   No match shows "No results" (`emptyText`), which is also announced.
 * - Focus (a click, Tab, or the page moving focus there) opens the full list,
 *   as the new CAF design does: on the chosen option, else on none, so Enter
 *   straight after Tab doesn't take the first. With an error (`aria-invalid`)
 *   focus leaves it closed, so the message under it stays in view when a form
 *   moves focus to its first error; typing, ↓ / ↑, a click or the caret open
 *   it. Closed (after Escape or a
 *   choice), ↓ or ↑ open it again (↓: on the chosen option, else the first;
 *   ↑: else the last). Open, ↓ / ↑ move one option and stop at the ends
 *   (from none, ↓ goes to the first and ↑ to the last).
 *   The caret button opens the list as a click does, and closes it when open.
 * - Enter chooses the active option and closes; a click on an option does too.
 *   Closed, Enter is the form's (it submits).
 * - Escape closes the list and puts back the chosen label. Pressed again,
 *   with the list closed, it clears the input and the choice.
 * - Tab, a click outside or focus leaving closes the list. If the text is
 *   exactly an option's label, that option is chosen; if it is empty, the
 *   choice is cleared; otherwise the chosen label comes back.
 * So the value is always one of the options (or none), never free text.
 *
 * `freeText` (the new design's Location, "Select or type a location") makes
 * the options suggestions instead: the typed text is the value, sent to
 * `onValueChange` as you type (an option's `value` when the text is exactly
 * its label). Typing makes no option active: while suggestions show, Enter
 * closes them (as after Tab), and once they're closed it's the form's (it
 * submits); ↓ / ↑ pick one to take it. When nothing matches, the list hides:
 * there is no "No results", since any text is allowed. Escape closes the list and keeps the
 * text; pressed again, it clears it.
 *
 * Name it like TextInput: a `<label htmlFor>` (with `id`), `aria-label` or
 * `aria-labelledby`. The list takes the same name. Inside a FormField
 * (ComboboxField is one) the field names it, and passes its message, error
 * and required on (`useFormFieldControl`).
 *
 * In a form: with a `name`, the chosen option's `value` is submitted under it
 * (a hidden input; "" while nothing is chosen). The visible input has no
 * name, so the typed text is never submitted. A disabled combobox submits
 * nothing. `required` is the input's native `required`: the input shows the
 * chosen label whenever the list is closed, so the browser checks that an
 * option is chosen.
 *
 * Every colour is the semantic variable the Figma layer is bound to. Where
 * code departs from Figma, the reason is in docs/figma-sync.md ("Combobox").
 */
const comboboxInputClasses = [
  /* TextInput is _Text Input: the same fill, stroke, radius, type, height and
     Default / Filled / Focus / Error / Disabled bindings as _Combobox Input.
     The text sits between the search icon (12px side + 20px icon + 8px gap =
     space.40) and the caret button (4px side + 32px button + 8px gap = space.44). */
  'pl-10 pr-11',
  /* State=Open: Focus's 2px stroke.focused stroke. Error keeps its colour at that width. */
  'aria-expanded:inset-ring-2 aria-expanded:inset-ring-stroke-focused',
];

interface ComboboxInputProps extends TextInputProps {
  /** The caret button was pressed: open or close the list. `wasOpen`: whether it showed before the press. */
  onCaretClick: (wasOpen: boolean) => void;
}

/* The box: the input, with Figma's search icon over its left padding (it lets
   a click through to the input, which opens the list) and its Caret Button
   over the right. */
const ComboboxInput = React.forwardRef<HTMLInputElement, ComboboxInputProps>(function ComboboxInput(
  { className, onCaretClick, ...props },
  ref,
) {
  const { disabled } = props;
  return (
    <span className="relative flex w-full min-w-0">
      {/* Icon / Search: text.subtle; text.disabled in State=Disabled. */}
      <Icon
        name="magnifying-glass"
        size={20}
        className={cn(
          'pointer-events-none absolute inset-y-0 left-3 my-auto',
          disabled ? 'text-text-disabled' : 'text-text-subtle',
        )}
      />
      <TextInput ref={ref} className={cn(comboboxInputClasses, className)} {...props} />
      {/* Caret Button: Button / Icon, Size=32, Tone=Ghost, CaretDown 16 in text.secondary (Figma
          overrides the glyph to text.disabled in State=Disabled). Not a tab stop: the input's
          ↓ / ↑ open the list. Pressing it keeps focus in the input. */}
      <IconButton
        icon="chevron-down"
        label="Show options"
        size={32}
        /* The caret is part of the field and out of the tab order: no tooltip. */
        tooltip={false}
        tabIndex={-1}
        disabled={disabled}
        aria-expanded={props['aria-expanded'] === true || props['aria-expanded'] === 'true'}
        /* The caret turns to point up while the list is open, as Select's does (no animation under
           reduced motion). */
        className="absolute inset-y-0 right-1 my-auto disabled:text-text-disabled [&_svg]:transition-transform [&_svg]:motion-reduce:transition-none aria-expanded:[&_svg]:rotate-180"
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          const wasOpen = props['aria-expanded'] === true || props['aria-expanded'] === 'true';
          event.currentTarget.parentElement?.querySelector('input')?.focus();
          onCaretClick(wasOpen);
        }}
      />
    </span>
  );
});

export interface ComboboxProps extends Omit<
  TextInputProps,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'role' | 'children'
> {
  /** The choices, in order. A plain string is shorthand for `{ value: s, label: s }`. */
  options: ReadonlyArray<string | SelectOptionData>;
  /** Controlled: the chosen option's `value`, or `null` for none (the placeholder shows). Pair with `onValueChange`. */
  value?: string | null;
  /** Uncontrolled: the option chosen at first. */
  defaultValue?: string | null;
  /** Called with the option's `value` when the user chooses a different one, and with `null` when they clear it. */
  onValueChange?: (value: string | null) => void;
  /** Controlled open state (Figma State=Open). Pair with `onOpenChange`. */
  open?: boolean;
  /** Uncontrolled: start with the list showing. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The form field name. The chosen option's `value` is submitted under it ("" for none). */
  name?: string;
  /** What the list says when nothing matches the text. Default "No results". Not used with `freeText`. */
  emptyText?: string;
  /** The options are suggestions: any typed text is the value (Location). Default false. */
  freeText?: boolean;
}

/** How the list closed: a choice was made, the user cancelled (Escape), or anything else. */
type CloseReason = 'chosen' | 'cancel' | 'other';

export const Combobox = React.forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(ownProps, ref) {
  const field = useFormField();
  const {
    options,
    value,
    defaultValue = null,
    onValueChange,
    open,
    defaultOpen = false,
    onOpenChange,
    name,
    form,
    disabled,
    emptyText = 'No results',
    freeText = false,
    className,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    onKeyDown,
    onClick,
    onPointerDown,
    onFocus,
    onBlur,
    ...props
  } = useFormFieldControl(ownProps);

  const items = React.useMemo(
    () => options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)),
    [options],
  );

  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const current = value !== undefined ? value : uncontrolledValue;
  const selectedIndex = items.findIndex((o) => o.value === current);
  /* Free text: a value that isn't an option shows as itself. */
  const selectedLabel = items[selectedIndex]?.label ?? (freeText ? (current ?? '') : '');

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open !== undefined ? open : uncontrolledOpen;
  /* The open state last asked for, ahead of the render that shows it. Tab
     closes the list and then focus leaving closes it again (Popover), in one
     go: this keeps the second close from settling the text twice. */
  const openNow = React.useRef(isOpen);
  /* The list is open only because focus opened it: no typing, key or click since. */
  const openedByFocus = React.useRef(false);
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true';
  React.useLayoutEffect(() => {
    openNow.current = isOpen;
  });

  /* What the user typed since the last choice, or null when the input shows the chosen label. */
  const [query, setQuery] = React.useState<string | null>(null);
  const text = query ?? selectedLabel;

  /* The options that match the text, each with its place in `options` (for a stable id). */
  const results = React.useMemo(() => {
    const all = items.map((item, index) => ({ item, index }));
    const needle = query?.trim().toLowerCase();
    if (!needle) return all;
    /* Those that start with the text first, then those that contain it later on. */
    const at = (label: string) => label.toLowerCase().indexOf(needle);
    return [...all.filter(({ item }) => at(item.label) === 0), ...all.filter(({ item }) => at(item.label) > 0)];
  }, [items, query]);

  /* What shows: free text hides an empty list rather than saying "No results". */
  const shown = isOpen && (!freeText || results.length > 0);
  const noResults = isOpen && !freeText && results.length === 0;

  const uid = React.useId();
  const inputId = id ?? `${uid}-input`;
  /* Ids by index: an option's value can hold spaces, which an id can't. */
  const optionId = (index: number) => `${uid}-option-${index}`;

  /* The option the keys are on (an index into `results`; -1 for none), and
     whether the keyboard put it there: only then does it show the focus ring. */
  const [active, setActive] = React.useState(() => Math.max(selectedIndex, 0));
  const activeIndex = active < 0 || !results.length ? -1 : Math.min(active, results.length - 1);
  const [keyboard, setKeyboard] = React.useState(false);
  const lastInput = React.useRef<'keyboard' | 'pointer'>('pointer');
  /* Scroll the active option into view after the next render. */
  const reveal = React.useRef(isOpen);
  const closeReason = React.useRef<CloseReason>('other');

  const commit = (next: string | null) => {
    if (next === current) return;
    if (value === undefined) setUncontrolledValue(next);
    onValueChange?.(next);
  };

  /* Closing without a choice: an exact label is chosen, empty text clears the
     choice, and anything else puts the chosen label back. Escape always puts it back. */
  const settle = (reason: CloseReason) => {
    if (query === null) return;
    /* Free text: the text was the value all along. */
    if (freeText) return setQuery(null);
    const typed = query.trim().toLowerCase();
    if (reason === 'other') {
      if (typed === '') commit(null);
      else {
        const exact = items.find((o) => o.label.toLowerCase() === typed);
        if (exact) commit(exact.value);
      }
    }
    setQuery(null);
  };

  /* Every open and close goes through here, Popover's included (Escape, a
     click outside, focus leaving). Opening puts the keys on `at`, else on the
     chosen option, else on the first. */
  const setOpen = (next: boolean, at?: number) => {
    openedByFocus.current = false;
    const reason = closeReason.current;
    closeReason.current = 'other';
    if (next === openNow.current) return;
    openNow.current = next;
    if (next) {
      setActive(at ?? Math.max(selectedIndex, 0));
      setKeyboard(lastInput.current === 'keyboard');
      reveal.current = true;
    } else if (reason !== 'chosen') {
      settle(reason);
    }
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  /* Popover gets a stable callback, so it doesn't re-add its listeners on every render. */
  const latestSetOpen = React.useRef(setOpen);
  React.useLayoutEffect(() => {
    latestSetOpen.current = setOpen;
  });
  const onPopoverOpenChange = React.useCallback((next: boolean) => latestSetOpen.current(next), []);

  const activeOption = activeIndex >= 0 ? results[activeIndex] : undefined;
  React.useEffect(() => {
    if (!isOpen || !reveal.current || !activeOption) return;
    reveal.current = false;
    document.getElementById(optionId(activeOption.index))?.scrollIntoView({ block: 'nearest' });
  });

  const move = (i: number) => {
    reveal.current = true;
    setActive(i);
    setKeyboard(true);
  };
  const choose = (i: number) => {
    const result = results[i];
    if (!result) return;
    commit(result.item.value);
    setQuery(null);
    closeReason.current = 'chosen';
    setOpen(false);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    openedByFocus.current = false;
    const typed = event.target.value;
    setQuery(typed);
    if (freeText) {
      const trimmed = typed.trim();
      const exact = items.find((o) => o.label.toLowerCase() === trimmed.toLowerCase());
      commit(exact ? exact.value : trimmed || null);
    }
    /* The first match is the active one. Emptied, the input has no active
       option, so Enter clears the choice rather than taking the first. Free
       text has none: Enter keeps what was typed. */
    const at = typed.trim() && !freeText ? 0 : -1;
    if (!isOpen) setOpen(true, at);
    else move(at);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    openedByFocus.current = false;
    lastInput.current = 'keyboard';
    if (event.defaultPrevented) return;
    const last = results.length - 1;

    switch (event.key) {
      case 'ArrowDown':
        if (!isOpen) setOpen(true);
        else if (results.length) move(Math.min(activeIndex + 1, last));
        break;
      case 'ArrowUp':
        if (!isOpen) setOpen(true, selectedIndex >= 0 ? selectedIndex : items.length - 1);
        else if (results.length) move(activeIndex < 0 ? last : Math.max(activeIndex - 1, 0));
        break;
      case 'Enter':
        if (!shown) {
          if (isOpen) setOpen(false);
          return; // The form's: Enter submits.
        }
        if (activeIndex >= 0) choose(activeIndex);
        else setOpen(false);
        break;
      case 'Escape':
        if (shown) {
          closeReason.current = 'cancel'; // Popover closes the list.
          return;
        }
        if (isOpen) {
          setOpen(false); // Free text with no matches: open, but nothing showing.
          break;
        }
        if (text === '' && current === null) return; // Nothing to clear: Escape is the page's (a modal's, say).
        setQuery(null);
        commit(null);
        break;
      case 'Tab':
        if (isOpen) setOpen(false);
        return; // Tab still moves focus on.
      default:
        return;
    }
    event.preventDefault();
  };

  const handleClick = (event: React.MouseEvent<HTMLInputElement>) => {
    onClick?.(event);
    openedByFocus.current = false;
    /* Popover would toggle; a click in the input opens the list and keeps it open. */
    event.preventDefault();
    if (!isOpen) setOpen(true);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLInputElement>) => {
    onPointerDown?.(event);
    lastInput.current = 'pointer';
  };

  /* The caret button: the full list (as a click in the input opens it), or closed again.
     `wasOpen` is from before the button focused the input, which opens the list. */
  const handleCaretClick = (wasOpen: boolean) => {
    lastInput.current = 'pointer';
    setOpen(!wasOpen);
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    onFocus?.(event);
    /* On the chosen option, else on none: Enter right after Tab mustn't take the first. With an
       error it stays closed, so the message under it stays in view. */
    if (event.defaultPrevented || openNow.current || invalid) return;
    setOpen(true, selectedIndex);
    openedByFocus.current = true;
  };

  /* A form often sets the error and moves focus in one handler, so focus comes before the error
     shows: the list focus opened closes again before it's drawn. Typing, keys or a click open it. */
  React.useLayoutEffect(() => {
    if (invalid && openedByFocus.current && openNow.current) setOpen(false);
  }, [invalid]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    /* Free text with no matches is open but not showing, so Popover won't close it. */
    if (isOpen && !shown) setOpen(false);
    /* Text typed while the list was kept closed (a controlled `open`) settles on the way out. */
    if (!isOpen && query !== null) settle('other');
  };

  return (
    <>
      <Popover
        className={cn('flex w-full', className)}
        trigger={
          <ComboboxInput
            {...props}
            ref={ref}
            id={inputId}
            role="combobox"
            aria-autocomplete="list"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-activedescendant={shown && activeOption ? optionId(activeOption.index) : undefined}
            autoComplete="off"
            form={form}
            disabled={disabled}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onClick={handleClick}
            onPointerDown={handlePointerDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onCaretClick={handleCaretClick}
          />
        }
        open={shown}
        onOpenChange={onPopoverOpenChange}
        panelRole="listbox"
        /* The list's name is the combobox's: its aria-label, its aria-labelledby, or its field's label. */
        label={ariaLabel}
        panelProps={{
          'aria-labelledby': ariaLabelledby ?? (field?.id === inputId ? field.labelId : undefined),
          /* Keep focus in the input when an option (or the list's scrollbar) is pressed. */
          onMouseDown: (event) => event.preventDefault(),
        }}
        /* SelectMenu's layout, at least as wide as the input. Popover draws the surface. */
        panelClassName={cn(selectMenuLayout, 'min-w-full')}
      >
        {results.map(({ item, index }, i) => (
          <SelectOption
            key={item.value}
            id={optionId(index)}
            selected={index === selectedIndex}
            data-active={i === activeIndex ? '' : undefined}
            data-focus-visible={i === activeIndex && keyboard ? '' : undefined}
            onPointerMove={() => {
              setActive(i);
              setKeyboard(false);
            }}
            onClick={() => choose(i)}
          >
            {item.label}
          </SelectOption>
        ))}
        {/* No match: a row in an option's place (8 / 12 padding), Body/sm-regular in text/subtle,
            like the placeholder. Hidden from assistive tech, which hears the status below instead. */}
        {noResults && (
          <div aria-hidden className="cursor-default px-3 py-2 text-body-sm-regular text-text-subtle">
            {emptyText}
          </div>
        )}
      </Popover>
      {/* Announces an empty result, which the list itself can't (a listbox holds only options). */}
      <span role="status" className="sr-only">
        {noResults && emptyText}
      </span>
      {name !== undefined && (
        /* What a form submits: the chosen value, under `name`. Disabled, like the input, so a disabled combobox submits nothing. */
        <input type="hidden" name={name} form={form} value={current ?? ''} disabled={disabled} />
      )}
    </>
  );
});
Combobox.displayName = 'Combobox';
