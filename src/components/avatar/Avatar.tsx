import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * Avatar — from the new CAF design (Dec 2026; Components board, `.av`): a
 * person's or an organisation's initials in a circle. It sits beside the
 * name it stands for (the users and partners tables, the sidebar footer),
 * so it is decorative: screen readers skip it and read the name next to it.
 *
 * - The circle: 36 (`size-9`), round.
 * - The initials: Body/sm-bold (design: 13/700, snapped to 14).
 * - `variant="person"` (default): the brand tint, `surface.brand.faint`
 *   with `text.brand.strong`.
 * - `variant="org"`: an inverted neutral, `surface.neutral.stronger` with
 *   `text.inverted.primary` (design: the sidebar navy in Light, a light
 *   fill in Dark; the token flips the same way).
 *
 * `initials(name)` is exported: the first letters of the first and last
 * words, upper-cased ("Maria dos Santos" → "MS", "Acme" → "A").
 */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return (first + last).toUpperCase();
}

export interface AvatarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The person's or organisation's name. The avatar shows its initials. */
  name: string;
  /** `person` (default), or `org` for a partner or company. */
  variant?: 'person' | 'org';
}

export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { name, variant = 'person', className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-variant={variant}
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-body-sm-bold select-none',
        variant === 'org'
          ? 'bg-surface-neutral-stronger text-text-inverted-primary'
          : 'bg-surface-brand-faint text-text-brand-strong',
        className,
      )}
      {...props}
    >
      {initials(name)}
    </span>
  );
});
Avatar.displayName = 'Avatar';

export const AVATAR_VARIANTS = ['person', 'org'] as const;
