import * as React from 'react';
import { cn } from '../../lib/cn';
import { FormField, FormFieldStatusIcon, type FormFieldProps } from '../form-field';
import { Textarea, type TextareaProps } from '../textarea';

/**
 * TextareaField — built from the CAF Figma library, page "Form":
 * `Form / Field – Textarea`, a labelled multi-line input (Notes in Edit
 * Recurring Cost, Reason (optional) in Change Status). It is FormField
 * around a Textarea.
 *
 * Figma → code:
 * - _Form Label's Label and Required → `label`, `required`.
 * - _Textarea's Value and State → the textarea's own props: `placeholder`
 *   (Default), `value` / `defaultValue` (Filled), `:focus` (Focus),
 *   `disabled` (Disabled). Error is `error` (below). Its 96px height is
 *   `rows` (4).
 * - Show Helper + Helper → `helper`. The message in the Helper with the
 *   textarea at State=Error is `error`, which also makes it `aria-invalid`.
 *
 * New CAF design (Nov 2026):
 * - `maxLength` shows a counter ("0/500") at the end of the label row, in
 *   Caption/md-regular, text/secondary, with tabular figures. Screen readers
 *   don't read it: the textarea is described by the limit in words ("Up to
 *   500 characters"), and near the limit a polite live region says what's
 *   left ("20 characters left", then "Limit reached"). The count is read from
 *   the textarea, so it follows a form reset and the browser restoring a page.
 * - `error` also puts an alert icon in the textarea's top end corner.
 *
 * Every other prop goes to the `<textarea>`, and so does the ref: `name`,
 * `rows`, `value` / `defaultValue` / `onChange`, `maxLength`… `id` is the
 * textarea's (the label points at it); `className` styles the field.
 * `required` shows the marker and sets the textarea's native `required`.
 *
 * The bindings are FormField's and Textarea's. Where code departs from
 * Figma, the reason is in docs/figma-sync.md ("TextareaField").
 */
export interface TextareaFieldProps
  extends
    Omit<TextareaProps, 'className'>,
    Pick<FormFieldProps, 'label' | 'helper' | 'error' | 'action' | 'className'> {}

const shows = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';
const length = (value: TextareaProps['value']) => (value == null ? 0 : String(value).length);
const plural = (n: number, word: string) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;

function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>): React.RefCallback<T> {
  return (node) => {
    for (const r of refs) {
      if (typeof r === 'function') r(node);
      else if (r) (r as React.RefObject<T | null>).current = node;
    }
  };
}

export const TextareaField = React.forwardRef<HTMLTextAreaElement, TextareaFieldProps>(function TextareaField(
  { label, required, helper, error, action, id, className, ...textarea },
  ref,
) {
  const { maxLength, value, defaultValue, onChange } = textarea;
  const uid = React.useId();
  const element = React.useRef<HTMLTextAreaElement>(null);
  const setRefs = React.useMemo(() => mergeRefs(ref, element), [ref]);
  // The counter follows `value` when controlled, and otherwise the textarea's own text: typing, and also a
  // form reset or the browser restoring the page, which change it without an input event.
  const [typed, setTyped] = React.useState(() => length(defaultValue));
  React.useEffect(() => {
    const node = element.current;
    if (!node || maxLength === undefined) return;
    const read = () => setTyped(node.value.length);
    read();
    const form = node.form;
    // `reset` fires before the form clears its fields, so read once it has.
    const onReset = () => setTimeout(read);
    form?.addEventListener('reset', onReset);
    window.addEventListener('pageshow', read);
    return () => {
      form?.removeEventListener('reset', onReset);
      window.removeEventListener('pageshow', read);
    };
  }, [maxLength]);
  const count = value !== undefined ? length(value) : typed;
  const limitId = `${uid}-limit`;
  let counter: React.ReactNode = null;
  if (maxLength !== undefined) {
    const left = Math.max(maxLength - count, 0);
    // Near the limit (the last fifth, at most 20), what's left is announced in words.
    const near = Math.min(20, Math.floor(maxLength / 5));
    counter = (
      <>
        <span aria-hidden="true" className="ms-auto text-caption-md-regular whitespace-nowrap text-text-secondary tabular-nums">
          {count}/{maxLength}
        </span>
        <span id={limitId} className="sr-only">
          Up to {plural(maxLength, 'character')}
        </span>
        <span aria-live="polite" data-part="limit-status" className="sr-only">
          {left === 0 ? 'Limit reached' : left <= near ? `${plural(left, 'character')} left` : ''}
        </span>
      </>
    );
  }
  const invalid = shows(error);
  return (
    <FormField
      label={label}
      required={required}
      helper={helper}
      error={error}
      action={
        counter ? (
          <>
            {action}
            {counter}
          </>
        ) : (
          action
        )
      }
      htmlFor={id}
      className={className}
    >
      <div className="relative">
        <Textarea
          ref={setRefs}
          className={cn(invalid && 'pr-10')}
          {...textarea}
          aria-describedby={
            [maxLength !== undefined && limitId, textarea['aria-describedby']].filter(Boolean).join(' ') || undefined
          }
          onChange={(event) => {
            setTyped(event.currentTarget.value.length);
            onChange?.(event);
          }}
        />
        {invalid && <FormFieldStatusIcon state="invalid" multiline />}
      </div>
    </FormField>
  );
});
TextareaField.displayName = 'TextareaField';
