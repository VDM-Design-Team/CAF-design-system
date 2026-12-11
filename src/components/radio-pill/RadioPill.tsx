import * as React from 'react';
import { cn } from '../../lib/cn';
import type { RadioProps } from '../radio';

/**
 * RadioPill — from the new CAF design (Dec 2026, "Radio buttons", `.method`):
 * one choice drawn as a pill, for 2 to 6 short options in a row (Create
 * cost's payment method: Wire transfer, YourSafe, SEPA, ACH, Credit card).
 * RadioGroup's `variant="pill"` renders one per option.
 *
 * It is a `<label>` around a native radio that is hidden but still focused,
 * checked and submitted, so the keyboard, the form value and the accessible
 * name (the label text) are the browser's own. Pills that share a `name` are
 * one group: the arrow keys move and choose, and the group is one tab stop.
 *
 * The look is Chip's, at the design's 44px:
 * - Resting: neutral.outline.border.default stroke on surface.elevated, the
 *   label in text.primary, Label/sm-semibold (the design's 14/600).
 * - Hover (an enabled, unchecked pill): the stroke in stroke.brand.strong.
 * - Checked: filled with neutral.inverted (dark in Light, light in Dark), so
 *   the choice never relies on colour alone.
 * - Focus: the 2px stroke.focused ring around the pill, 2px out, while its
 *   radio has keyboard focus.
 * - `aria-invalid` (RadioGroup's `error`): the stroke in
 *   accent.critical.outline.border while unchecked, also on hover. The design
 *   has no invalid pill; this is the Radio's Error, so a group reads the same
 *   in every variant.
 * - Disabled (its own `disabled`, or a disabled fieldset): the neutral
 *   disabled pair; checked, neutral.filled's disabled pair.
 *
 * Sizes: 44 high (`h-11`), 16px each side (`px-4`), a full radius. `className`
 * styles the pill; every other prop, and the ref, go to the `<input>`.
 */
const pill = [
  'relative inline-flex h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border px-4',
  'text-label-sm-semibold transition-colors',
  /* Resting */
  'border-neutral-outline-border-default bg-surface-elevated text-text-primary',
  /* Hover: an enabled pill that isn't the chosen one */
  'hover:not-has-checked:has-enabled:border-stroke-brand-strong',
  /* Checked: the inverted neutral fill */
  'has-checked:border-neutral-inverted-surface-default has-checked:bg-neutral-inverted-surface-default has-checked:text-neutral-inverted-content-default',
  /* Focus: the ring goes round the pill, as the radio inside is hidden */
  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-stroke-focused',
  /* Disabled: the neutral disabled pair; checked, neutral.filled's */
  'has-disabled:cursor-not-allowed has-disabled:border-neutral-outline-border-disabled has-disabled:bg-neutral-tonal-surface-disabled has-disabled:text-text-disabled',
  'has-checked:has-disabled:border-neutral-filled-surface-disabled has-checked:has-disabled:bg-neutral-filled-surface-disabled has-checked:has-disabled:text-neutral-filled-content-disabled',
];

/* Error: the critical stroke while unchecked, hovered or not. */
const invalidPill =
  'not-has-checked:has-enabled:border-accent-critical-outline-border-default hover:not-has-checked:has-enabled:border-accent-critical-outline-border-default';

export interface RadioPillProps extends Omit<RadioProps, 'className' | 'style'> {
  /** The option's text, which names the radio. Keep it short: one or two words. */
  label: React.ReactNode;
  /** Styles the pill (the `<label>`). */
  className?: string;
  style?: React.CSSProperties;
}

export const RadioPill = React.forwardRef<HTMLInputElement, RadioPillProps>(
  ({ label, className, style, ...radio }, ref) => {
    const invalid = radio['aria-invalid'] === true || radio['aria-invalid'] === 'true';
    return (
      <label className={cn(pill, invalid && invalidPill, className)} style={style}>
        <input ref={ref} type="radio" className="sr-only" {...radio} />
        {label}
      </label>
    );
  },
);
RadioPill.displayName = 'RadioPill';
