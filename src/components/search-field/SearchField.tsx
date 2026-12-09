import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';
import { TextInput, type TextInputProps } from '../text-input';

/**
 * SearchField — from the new CAF design (Dec 2026, "Search with clear"): a
 * search box with a leading magnifying glass and a clear (×) button, used
 * above list pages ("Search by cost, invoice or ID") where the filter row no
 * longer sits in a framed bar.
 *
 * It is a TextInput (40px, radius 8, the field border, every state of the
 * field) with room for the icon and the clear button:
 * - The icon: `magnifying-glass` at 16px in text.subtle, 12px from the edge;
 *   the text starts 8px after it. text.disabled while disabled.
 * - The clear button shows while the box has a value (not when disabled or
 *   read-only). 28px, radius 6, the × at 16px (the design's 14 snapped to the
 *   icon sizes) in text.subtle; hovered, the secondary hover fill and
 *   text.primary, as a ghost IconButton. It empties the box (firing
 *   `onChange` with "") and calls `onClear`. Escape does the same.
 *
 * `label` names the box (`aria-label`): it has no visible label. It is an
 * `<input role="searchbox">`, so browsers don't add their own clear button.
 * `className` styles the wrapper (set its width there); every other prop and
 * the ref go to the `<input>`.
 */
export interface SearchFieldProps extends Omit<TextInputProps, 'type' | 'className'> {
  /** The box's accessible name, e.g. "Search costs". Required: there is no visible label. */
  label: string;
  /** The clear button's accessible name. Default "Clear search". */
  clearLabel?: string;
  /** Called after the clear button or Escape empties the box. `onChange` has already fired with "". */
  onClear?: () => void;
  /** Merged onto the wrapper with `cn()`. */
  className?: string;
}

/** Point several refs at one node. */
function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { label, clearLabel = 'Clear search', onClear, className, value, defaultValue, onChange, onKeyDown, ...props },
  ref,
) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const controlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = React.useState(() => String(defaultValue ?? ''));
  const filled = String(controlled ? (value ?? '') : uncontrolled) !== '';
  const clearable = filled && !props.disabled && !props.readOnly;

  /* Empty the box the way typing would, so `onChange` fires with "" whether
     or not the value is controlled, then keep focus in the box: the clear
     button is about to disappear. */
  const clear = () => {
    const input = inputRef.current;
    if (!input) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
    onClear?.();
  };

  return (
    <div className={cn('relative w-full min-w-0', className)}>
      <Icon
        name="magnifying-glass"
        size={16}
        className={cn(
          'pointer-events-none absolute top-1/2 left-3 -translate-y-1/2',
          props.disabled ? 'text-text-disabled' : 'text-text-subtle',
        )}
      />
      <TextInput
        {...props}
        ref={mergeRefs(inputRef, ref)}
        type="text"
        role="searchbox"
        enterKeyHint="search"
        aria-label={props['aria-label'] ?? label}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          if (!controlled) setUncontrolled(event.target.value);
          onChange?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== 'Escape' || !clearable) return;
          event.preventDefault();
          clear();
        }}
        /* The text starts 8px after the 16px icon; with the clear button, it stops before it. */
        className={cn('pl-9', clearable && 'pr-9')}
      />
      {clearable && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={clear}
          className={cn(
            'absolute top-1/2 right-1.5 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-6',
            'text-text-subtle transition-colors hover:bg-action-secondary-surface-hover hover:text-text-primary',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
          )}
        >
          <Icon name="x" size={16} />
        </button>
      )}
    </div>
  );
});
SearchField.displayName = 'SearchField';
