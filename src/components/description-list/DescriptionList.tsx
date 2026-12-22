import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * DescriptionList — the label and value pairs of a record's details (Export
 * Details; the Details tab of Cost detail in the new CAF design, `.dl`).
 *
 * - `<DescriptionList>` is a `<dl>`: two equal columns, 24px apart, rows 16px
 *   apart. Below 448px of its own width it is one column, so it follows the
 *   drawer, dialog or card it sits in, not the screen.
 * - `<DescriptionListItem>` is one pair: `label` (a `<dt>`) above `value` (a
 *   `<dd>`), 2px apart. The pair is wrapped in a `<div>`, as HTML allows in a
 *   `<dl>`. `variant` is for the values the design draws more quietly.
 * - `<DescriptionListSection>` is a titled group of them ("Request",
 *   "Beneficiary"), with a rule between one section and the next. Put a
 *   drawer's or dialog's sections in one `<div>`: its body spaces its own
 *   children 16px apart, which would add to the space above the rule.
 *
 * Values wrap, and a long one with no spaces (a file name, an email) breaks.
 *
 * Snapped from the design: values Body/md (16px; design 15px), rows 16px apart
 * (18), a section's title Caption/md (12px; 13px) and 12px above its list (14).
 * The design makes the list one column under 424px; code uses 448, the nearest
 * container step.
 */
export interface DescriptionListProps extends React.HTMLAttributes<HTMLDListElement> {
  /** Goes on the box around the `<dl>`, whose width decides the columns. */
  className?: string;
}

export const DescriptionList = React.forwardRef<HTMLDListElement, DescriptionListProps>(
  ({ className, ...props }, ref) => (
    <div className={cn('@container w-full', className)}>
      <dl ref={ref} className="grid grid-cols-1 gap-x-6 gap-y-4 @md:grid-cols-2" {...props} />
    </div>
  ),
);
DescriptionList.displayName = 'DescriptionList';

export interface DescriptionListItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What the value is, e.g. "Invoice number". */
  label: React.ReactNode;
  /** The value: text, or any content, such as a Tag or a MaskedValue. */
  value: React.ReactNode;
  /**
   * How the value reads. `default` is semibold. `note` is running text, in the
   * regular weight, and keeps its line breaks (Notes). `empty` is for a value
   * that isn't there ("None", "—"), regular and quieter.
   */
  variant?: 'default' | 'note' | 'empty';
}

const valueClasses = {
  default: 'text-body-md-semibold text-text-primary',
  note: 'text-body-md-regular whitespace-pre-line text-text-primary',
  empty: 'text-body-md-regular text-text-subtle',
};

export const DescriptionListItem = React.forwardRef<HTMLDivElement, DescriptionListItemProps>(
  ({ label, value, variant = 'default', className, ...props }, ref) => (
    <div ref={ref} className={cn('flex min-w-0 flex-col gap-0.5', className)} {...props}>
      <dt className="text-caption-md-semibold text-text-subtle">{label}</dt>
      {/* Fills the column and wraps. */}
      <dd className={cn('break-words', valueClasses[variant])}>{value}</dd>
    </div>
  ),
);
DescriptionListItem.displayName = 'DescriptionListItem';

export interface DescriptionListSectionProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The section's name, e.g. "Beneficiary". Shown in capitals. */
  title: React.ReactNode;
  /** The title's heading level. Default 3, under a drawer's or dialog's own title. */
  headingLevel?: 2 | 3 | 4;
}

export const DescriptionListSection = React.forwardRef<HTMLElement, DescriptionListSectionProps>(
  ({ title, headingLevel = 3, className, children, ...props }, ref) => {
    const id = React.useId();
    const Heading = `h${headingLevel}` as const;
    return (
      /* After the first: 28px, a rule, 24px. */
      <section
        ref={ref}
        aria-labelledby={id}
        className={cn('not-first:mt-7 not-first:border-t not-first:border-stroke-subtle not-first:pt-6', className)}
        {...props}
      >
        <Heading id={id} className="mb-3 text-caption-md-bold text-text-subtle uppercase">
          {title}
        </Heading>
        {children}
      </section>
    );
  },
);
DescriptionListSection.displayName = 'DescriptionListSection';
