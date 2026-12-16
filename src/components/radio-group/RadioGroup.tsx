import * as React from 'react';
import { cn } from '../../lib/cn';
import { FormHelperText } from '../form-field';
import { joinIds } from '../form-field/useFormField';
import { FormLabel } from '../form-label';
import { RadioCard } from '../radio-card';
import { RadioOption } from '../radio-option';
import { RadioPill } from '../radio-pill';

/**
 * RadioGroup — built from the CAF Figma library, page "Selection Controls":
 * `Form / Radio Group` (State), a label over a row of Radio Options with the
 * Helper under them (Create Announcement's "Target Audience": All, Admin,
 * User).
 *
 * Figma → code:
 * - Label → `label`: the exposed `_Form Label` (Body/sm-regular in
 *   text/secondary), rendered with FormLabel as the fieldset's `<legend>`.
 *   Its Required → `required`; see below.
 * - Options → `options`, one RadioOption each, in a row 24px apart
 *   (Figma: raw 24 → space/24). A plain string is `{ value: s, label: s }`.
 * - Each Radio Option's Selected → `value` (controlled, with
 *   `onValueChange`) or `defaultValue` (uncontrolled).
 * - Show Helper + Helper → `helper`: Caption/md-regular in text/subtle.
 * - Label, options and Helper are 8px apart (Figma: raw 8 → space/8).
 *
 * Code adds what a form needs:
 * - `required`: _Form Label's marker after the label, `required` on every
 *   radio (the browser won't submit the form until one is chosen) and
 *   `aria-required` on the group.
 * - `error` (Figma's State=Error and Error text): the message, in the
 *   Helper's place and type, in the critical colour (as FormField does), with `aria-invalid` on the
 *   group and its radios, which then show Radio's Error stroke (Radio
 *   Option's Error=true).
 * - `disabled`: the fieldset's own, which disables every radio.
 *
 * `variant` (new design, Dec 2026, "Radio buttons": three looks for three
 * jobs):
 * - `default`: the Radio Options above, a plain list for settings.
 * - `pill`: RadioPills in a wrapping row, 8px apart, for 2 to 6 short
 *   options (Create cost's payment method). Descriptions aren't shown.
 * - `card`: RadioCards, for options that each need a sentence, with an
 *   optional `badge` ("Suggested"). One column, two once the group is 512px
 *   wide (a container query, so it fits a dialog or a side sheet), 12px
 *   apart (the design's 10 snaps to 12).
 * The label, helper, error, required and disabled work the same in all three.
 *
 * It is a `<fieldset role="radiogroup">` named by its legend, with the
 * Helper in `aria-describedby`. The radios are native and share a `name`
 * (generated when omitted), so the browser gives the arrow keys (they move
 * and choose), one tab stop and the form value: pass `name` and the chosen
 * `value` is submitted under it. `onValueChange` gets the value the user
 * chooses. The ref is the fieldset's.
 *
 * Every colour is the semantic variable the Figma layer is bound to. Where
 * code departs from Figma, the reason is in docs/figma-sync.md ("RadioGroup").
 */

/** One choice. A plain string is shorthand for `{ value: s, label: s }`. */
export interface RadioGroupOptionData {
  value: string;
  /** Figma Radio Option's Label: the text that names the radio. */
  label: React.ReactNode;
  /** A line under the label that explains the option. When any option has one, the options stack in a column. */
  description?: React.ReactNode;
  /** `variant="card"` only: a Tag at the card's end, such as "Suggested". */
  badge?: React.ReactNode;
  disabled?: boolean;
}

export type RadioGroupVariant = 'default' | 'pill' | 'card';

export interface RadioGroupProps
  extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange' | 'defaultValue' | 'children'> {
  /** Figma Label: names the group. */
  label: React.ReactNode;
  /** `default` (a list of radios), `pill` (short options as pills) or `card` (options with a sentence each). */
  variant?: RadioGroupVariant;
  /** Figma Radio Options: one per entry, in order. */
  options: ReadonlyArray<string | RadioGroupOptionData>;
  /** Controlled: the chosen option's `value`, or `null` for none. Pair with `onValueChange`. */
  value?: string | null;
  /** Uncontrolled: the option chosen at first. */
  defaultValue?: string;
  /** Called with the option's `value` when the user chooses it. */
  onValueChange?: (value: string) => void;
  /** The radios' shared `name`: the chosen `value` is submitted under it. Generated when omitted. */
  name?: string;
  /** Figma Show Helper + Helper: guidance under the options. `error` takes its place. */
  helper?: React.ReactNode;
  /** The error message, in the Helper's place. Makes the group and its radios `aria-invalid`. */
  error?: React.ReactNode;
  /** _Form Label's Required marker; the radios are `required` and the group `aria-required`. */
  required?: boolean;
}

const shows = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';
const toOption = (option: string | RadioGroupOptionData) =>
  typeof option === 'string' ? { value: option, label: option } : option;

export const RadioGroup = React.forwardRef<HTMLFieldSetElement, RadioGroupProps>(function RadioGroup(
  {
    label,
    variant = 'default',
    options,
    value,
    defaultValue,
    onValueChange,
    name,
    helper,
    error,
    required = false,
    className,
    'aria-describedby': describedBy,
    ...props
  },
  ref,
) {
  const uid = React.useId();
  const groupName = name ?? `${uid}-radio`;
  const labelId = `${uid}-label`;
  const invalid = shows(error);
  const resolved = options.map(toOption);
  const described = resolved.some((option) => option.description != null && option.description !== '');
  const message = invalid ? error : helper;
  const messageId = shows(message) ? `${uid}-message` : undefined;
  const controlled = value !== undefined;
  /* What every variant's option gets: the shared name, its value and label, and the group's state. */
  const optionProps = (option: RadioGroupOptionData) => ({
    name: groupName,
    value: option.value,
    label: option.label,
    disabled: option.disabled,
    required: required || undefined,
    'aria-invalid': invalid || undefined,
    ...(controlled ? { checked: value === option.value } : { defaultChecked: defaultValue === option.value }),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.currentTarget.checked) onValueChange?.(option.value);
    },
  });

  return (
    <fieldset
      ref={ref}
      role="radiogroup"
      aria-labelledby={labelId}
      aria-describedby={joinIds(messageId, describedBy)}
      aria-required={required || undefined}
      aria-invalid={invalid || undefined}
      /* Label, Options and Helper: a column 8px apart. */
      className={cn('flex min-w-0 flex-col gap-2', className)}
      {...props}
    >
      {/* The rendered legend isn't a flex item, so it keeps the 8px with a margin. */}
      <FormLabel as="legend" id={labelId} required={required} className="mb-2">
        {label}
      </FormLabel>
      {variant === 'card' ? (
        /* Cards: one column, two from a 512px-wide group, 12px apart. */
        <div className="@container">
          <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2">
            {resolved.map((option) => (
              <RadioCard key={option.value} {...optionProps(option)} description={option.description} badge={option.badge} />
            ))}
          </div>
        </div>
      ) : variant === 'pill' ? (
        /* Pills: a wrapping row, 8px apart. */
        <div className="flex flex-wrap gap-2">
          {resolved.map((option) => (
            <RadioPill key={option.value} {...optionProps(option)} />
          ))}
        </div>
      ) : (
        /* Options: a row, 24px apart. It wraps on a narrow screen, with the group's 8px between rows.
           Options with a description stack in a column, 12px apart. */
        <div className={cn(described ? 'flex flex-col gap-3' : 'flex flex-wrap gap-x-6 gap-y-2')}>
          {resolved.map((option) => (
            <RadioOption key={option.value} {...optionProps(option)} description={option.description} />
          ))}
        </div>
      )}
      {messageId && (
        <FormHelperText id={messageId} className={cn(invalid && 'text-accent-critical-tonal-content-default')}>
          {message}
        </FormHelperText>
      )}
    </fieldset>
  );
});
RadioGroup.displayName = 'RadioGroup';
