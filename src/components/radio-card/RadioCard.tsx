import * as React from 'react';
import { cn } from '../../lib/cn';
import { joinIds } from '../form-field/useFormField';
import { Radio, type RadioProps } from '../radio';
import { Tag } from '../tag';

/**
 * RadioCard — from the new CAF design (Dec 2026, "Radio buttons", `.rcard`):
 * one choice drawn as a card, for options that each need a sentence (a
 * partner's "What's wrong?" in a new dispute). RadioGroup's `variant="card"`
 * renders one per option, in a grid.
 *
 * It is a `<label>` card around a Radio, so a click anywhere on the card
 * chooses it, as on CheckboxField's bordered card:
 * - Radio: the 20px Radio, level with the title's first line, 12px before
 *   the text. It keeps its own states and focus ring.
 * - `label` → the title: Body/sm-semibold in text.primary. It alone names
 *   the radio (`aria-labelledby`).
 * - `description` → Caption/md-regular in text.secondary, 2px under the
 *   title. It describes the radio (`aria-describedby`).
 * - `badge` → a Tag (info) at the end of the title's line, such as
 *   "Suggested"; on a narrow card it drops under the title. It is read with
 *   the description.
 * - The card: surface.elevated, radius 12, 16px across and 12px down (the
 *   design's 14 snaps to 12), a 1px neutral.outline.border.default stroke
 *   inside the edge.
 * - Hover (an enabled card that isn't the chosen one): the stroke in
 *   stroke.brand.strong.
 * - Checked: a 2px stroke.focused stroke on surface.brand.faint, the new
 *   design's chosen card. (CheckboxField's bordered card is still the older
 *   look: radius 8, a 1px stroke.focused stroke and no tint.)
 * - `aria-invalid` (RadioGroup's `error`): the stroke in
 *   accent.critical.outline.border while unchecked, also on hover.
 * - Disabled: neutral.tonal's disabled fill, neutral.outline's disabled
 *   stroke, and the text in text.disabled.
 *
 * `className` styles the card; every other prop, and the ref, go to the
 * `<input>`.
 */
const card = [
  'group/radio-card flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-12 px-4 py-3 transition-colors',
  /* Resting */
  'bg-surface-elevated inset-ring inset-ring-neutral-outline-border-default',
  /* Hover: an enabled card that isn't the chosen one */
  'hover:not-has-checked:has-enabled:inset-ring-stroke-brand-strong',
  /* Checked: a 2px focused stroke on the brand tint */
  'has-checked:inset-ring-2 has-checked:inset-ring-stroke-focused has-checked:bg-surface-brand-faint',
  /* Disabled */
  'has-disabled:cursor-not-allowed has-disabled:bg-neutral-tonal-surface-disabled has-disabled:inset-ring-neutral-outline-border-disabled',
];

/* Error: the critical stroke while unchecked, hovered or not. */
const invalidCard =
  'not-has-checked:has-enabled:inset-ring-accent-critical-outline-border-default hover:not-has-checked:has-enabled:inset-ring-accent-critical-outline-border-default';

/* Disabled: the text turns text.disabled (the card's own disabled radio, or a disabled fieldset's). */
const disabledText = 'group-has-disabled/radio-card:text-text-disabled';

export interface RadioCardProps extends Omit<RadioProps, 'className' | 'style'> {
  /** The card's title, which names the radio. */
  label: React.ReactNode;
  /** The sentence under the title that explains the option. */
  description?: React.ReactNode;
  /** A Tag at the card's end, such as "Suggested". */
  badge?: React.ReactNode;
  /** Styles the card (the `<label>`). */
  className?: string;
  style?: React.CSSProperties;
}

const shows = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

export const RadioCard = React.forwardRef<HTMLInputElement, RadioCardProps>(
  ({ label, description, badge, className, style, 'aria-describedby': describedBy, ...radio }, ref) => {
    const uid = React.useId();
    const labelId = `${uid}-label`;
    const descriptionId = shows(description) ? `${uid}-description` : undefined;
    const badgeId = shows(badge) ? `${uid}-badge` : undefined;
    const invalid = radio['aria-invalid'] === true || radio['aria-invalid'] === 'true';
    return (
      <label className={cn(card, invalid && invalidCard, className)} style={style}>
        <Radio
          ref={ref}
          aria-labelledby={labelId}
          aria-describedby={joinIds(descriptionId, badgeId, describedBy)}
          {...radio}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          {/* The title, with the badge at the row's end; the badge drops under the title when the card is narrow. */}
          <span className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <span id={labelId} className={cn('min-w-0 text-body-sm-semibold text-text-primary', disabledText)}>
              {label}
            </span>
            {badgeId && (
              <Tag id={badgeId} status="info">
                {badge}
              </Tag>
            )}
          </span>
          {descriptionId && (
            <span id={descriptionId} className={cn('text-caption-md-regular text-text-secondary', disabledText)}>
              {description}
            </span>
          )}
        </span>
      </label>
    );
  },
);
RadioCard.displayName = 'RadioCard';
