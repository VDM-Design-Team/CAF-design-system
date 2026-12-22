import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/** A password's character types, as the new-password rules count them. */
export type PasswordCharacterType = 'lowercase' | 'uppercase' | 'number' | 'symbol';

export interface PasswordCheck {
  /** It is `minLength` characters or longer. */
  length: boolean;
  /** Which character types it has. */
  types: Record<PasswordCharacterType, boolean>;
  /** How many rules it meets: the length, plus one per type (0–5). */
  score: number;
  /** It meets the length and at least `minTypes` types: it can be saved. */
  valid: boolean;
  /** none (empty), weak (score under 3), medium (3–4) or strong (all 5). */
  strength: 'none' | 'weak' | 'medium' | 'strong';
}

const TYPE_TESTS: Record<PasswordCharacterType, RegExp> = {
  lowercase: /\p{Ll}/u,
  uppercase: /\p{Lu}/u,
  number: /\p{Nd}/u,
  // Anything that is not a letter, a digit or a space.
  symbol: /[^\p{L}\p{Nd}\s]/u,
};

/**
 * The new CAF design's password rules (Reset password, Settings): at least
 * `minLength` characters (8), plus at least `minTypes` (3) of lowercase,
 * uppercase, number and special character. The strength follows the score.
 */
export function checkPassword(value: string, { minLength = 8, minTypes = 3 } = {}): PasswordCheck {
  const types = Object.fromEntries(
    Object.entries(TYPE_TESTS).map(([type, test]) => [type, test.test(value)]),
  ) as PasswordCheck['types'];
  const length = value.length >= minLength;
  const typeCount = Object.values(types).filter(Boolean).length;
  const score = typeCount + (length ? 1 : 0);
  return {
    length,
    types,
    score,
    valid: length && typeCount >= minTypes,
    strength: !value ? 'none' : score < 3 ? 'weak' : score < 5 ? 'medium' : 'strong',
  };
}

const STRENGTH = {
  none: { label: 'Strength', segment: '', text: 'text-text-secondary' },
  weak: {
    label: 'Weak',
    segment: 'bg-accent-critical-outline-border-default',
    text: 'text-accent-critical-tonal-content-default',
  },
  medium: {
    label: 'Medium',
    segment: 'bg-accent-warning-outline-border-default',
    text: 'text-accent-warning-tonal-content-default',
  },
  strong: {
    label: 'Strong',
    segment: 'bg-accent-success-outline-border-default',
    text: 'text-accent-success-tonal-content-default',
  },
} as const;

/**
 * PasswordStrength — the box under a new password (new CAF design, Reset
 * password and Settings): a five-part meter with the strength in words, and
 * the rules with a check beside each one met.
 *
 * - Meter: one part per rule met (`checkPassword`'s score), in the strength's
 *   colour (weak red, medium amber, strong green); the rest stroke.subtle. The
 *   word beside it (Weak / Medium / Strong) says the same, so the meter is
 *   hidden from screen readers.
 * - Rules: "8 or more characters", then "Plus at least 3 of these:" and the
 *   four types. A met rule turns green with a filled check; one not met has an
 *   empty circle. Each rule ends with "(met)" or "(not yet)" for screen readers.
 * - The box: surface.base with a stroke.subtle ring, radius 12. The rules go
 *   in two columns once the box is 416px wide (384px inside its padding, `@sm`),
 *   as in the design's 440px form; narrower, one column. As a query
 *   container it takes no width from its content, so it is `w-full`: in a
 *   flex row or a grid it would otherwise collapse to its padding.
 *
 * Point the password input's `aria-describedby` at its `id` (NewPasswordField
 * does), so the rules are read with the field. It doesn't announce changes as
 * you type.
 *
 * Snapped from the design: text Caption/md (12px; design 13px), padding
 * 12 × 16 (design 14 × 16), gaps 8 (design 10).
 */
export interface PasswordStrengthProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The password to check. */
  value: string;
  /** Default 8. */
  minLength?: number;
  /** How many of the four character types it needs. Default 3. */
  minTypes?: number;
  /** The words, for another language. */
  labels?: Partial<{
    strength: Record<PasswordCheck['strength'], string>;
    length: string;
    typesIntro: string;
    types: Record<PasswordCharacterType, string>;
    met: string;
    notMet: string;
  }>;
}

export const PasswordStrength = React.forwardRef<HTMLDivElement, PasswordStrengthProps>(function PasswordStrength(
  { value, minLength = 8, minTypes = 3, labels = {}, className, ...props },
  ref,
) {
  const check = checkPassword(value, { minLength, minTypes });
  const tone = STRENGTH[check.strength];
  const words = {
    strength: labels.strength ?? {
      none: STRENGTH.none.label,
      weak: STRENGTH.weak.label,
      medium: STRENGTH.medium.label,
      strong: STRENGTH.strong.label,
    },
    length: labels.length ?? `${minLength} or more characters`,
    typesIntro: labels.typesIntro ?? `Plus at least ${minTypes} of these:`,
    types: labels.types ?? {
      lowercase: 'Lowercase letter',
      uppercase: 'Uppercase letter',
      number: 'Number',
      symbol: 'Special character (!@#$%^&*)',
    },
    met: labels.met ?? '(met)',
    notMet: labels.notMet ?? '(not yet)',
  };
  const rule = (met: boolean, text: string, key: string) => (
    <li
      key={key}
      data-rule={key}
      data-met={met || undefined}
      className={cn(
        'flex items-center gap-2',
        met ? 'text-accent-success-tonal-content-default' : 'text-text-secondary',
      )}
    >
      <Icon name={met ? 'success-filled' : 'circle'} size={16} />
      <span>
        {text}
        <span className="sr-only"> {met ? words.met : words.notMet}</span>
      </span>
    </li>
  );

  return (
    <div
      ref={ref}
      data-strength={check.strength}
      className={cn(
        '@container flex w-full flex-col gap-2 rounded-12 bg-surface-base px-4 py-3 inset-ring inset-ring-stroke-subtle',
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="flex flex-1 gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              data-segment=""
              data-on={(value && i < check.score) || undefined}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none',
                value && i < check.score ? tone.segment : 'bg-stroke-subtle',
              )}
            />
          ))}
        </div>
        <span data-strength-label="" className={cn('min-w-16 shrink-0 text-right text-caption-md-bold', tone.text)}>
          {words.strength[check.strength]}
        </span>
      </div>
      <ul className="m-0 grid list-none gap-x-4 gap-y-1.5 p-0 text-caption-md-regular @sm:grid-cols-2">
        {rule(check.length, words.length, 'length')}
        <li className="mt-0.5 text-caption-md-bold text-text-secondary @sm:col-span-2">{words.typesIntro}</li>
        {(Object.keys(words.types) as PasswordCharacterType[]).map((type) =>
          rule(check.types[type], words.types[type], type),
        )}
      </ul>
    </div>
  );
});
PasswordStrength.displayName = 'PasswordStrength';
