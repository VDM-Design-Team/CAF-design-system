import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * MaskedValue — a value that stays hidden until someone asks for it: the IBAN
 * in Cost detail's Beneficiary section, in the new CAF design ("CY17 •••• ••••
 * •••• 7600", then Show). Made for a DescriptionListItem's `value`.
 *
 * - Hidden, only `masked` is on the page: `value` isn't in the HTML until
 *   Show is pressed. It has still reached the browser, so this guards against
 *   someone looking at the screen, not against a user who mustn't have it.
 * - When `value` changes (the next cost in the drawer) it is hidden again. Two
 *   costs can share an IBAN, and then it stays as it was: give it the record's
 *   id as `key` to hide it for every record.
 * - The button's name says what it shows or hides ("Show IBAN account
 *   number"). The name changes with the state, so it isn't a pressed toggle
 *   too (the design has both, which reads as "Hide, pressed").
 * - A screen reader hears "CY17 hidden 7600", not twelve bullets.
 *
 * Design → code: the button's 13px → Caption/md-semibold (12px), as
 * Timeline's link; its target is 24px high (WCAG 2.5.8).
 */
export interface MaskedValueProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The full value, e.g. "CY17 0020 0128 0000 0012 0052 7600". */
  value: string;
  /** What shows while it's hidden, with • for the hidden characters. `maskIban(value)` makes an IBAN's. */
  masked: string;
  /** What the value is, for the button's name, e.g. "IBAN account number". */
  label: string;
  /** The button's words, and what a screen reader hears for the bullets. Default "Show", "Hide", "hidden". */
  labels?: { show: string; hide: string; hidden: string };
}

export const MaskedValue = React.forwardRef<HTMLSpanElement, MaskedValueProps>(function MaskedValue(
  { value, masked, label, labels = { show: 'Show', hide: 'Hide', hidden: 'hidden' }, className, ...props },
  ref,
) {
  const [shown, setShown] = React.useState(false);
  /* Another value starts hidden. Reset while rendering, so it is never on screen for a frame. */
  const [lastValue, setLastValue] = React.useState(value);
  const changed = value !== lastValue;
  if (changed) {
    setLastValue(value);
    setShown(false);
  }
  return (
    /* Plain running text, so when a long value wraps the button follows its last characters. */
    <span ref={ref} className={cn('relative', className)} {...props}>
      {shown && !changed ? (
        <span className="break-words tabular-nums">{value}</span>
      ) : (
        <span className="break-words tabular-nums">
          <span aria-hidden="true">{masked}</span>
          <span className="sr-only">{masked.replace(/\s*•[•\s]*/g, ` ${labels.hidden} `).trim()}</span>
        </span>
      )}
      <button
        type="button"
        onClick={() => setShown(!shown)}
        className={cn(
          'relative ms-2 cursor-pointer rounded-4 text-caption-md-semibold text-text-link-default underline underline-offset-2',
          'hover:text-text-link-hover hover:no-underline',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
          /* A target 24px high, centred on the word and outside the layout. */
          'before:absolute before:top-1/2 before:left-1/2 before:h-6 before:w-full before:min-w-6 before:-translate-x-1/2 before:-translate-y-1/2',
        )}
      >
        {shown ? labels.hide : labels.show}
        <span className="sr-only"> {label}</span>
      </button>
    </span>
  );
});
MaskedValue.displayName = 'MaskedValue';

/**
 * An IBAN with its middle hidden: the country and check digits, three groups
 * of bullets whatever its length, and the last four characters. One too short
 * to hide anything that way is hidden whole.
 */
export function maskIban(iban: string) {
  const plain = iban.replace(/\s/g, '');
  if (plain.length <= 12) return '•••• •••• ••••';
  return `${plain.slice(0, 4)} •••• •••• •••• ${plain.slice(-4)}`;
}
