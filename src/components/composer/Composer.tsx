import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { Icon } from '../icon';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control';

/**
 * Composer — from the new CAF design (Dec 2026): the reply box under the
 * Conversation on the dispute detail page (`.composer`). Write a reply to the
 * partner or an internal note, attach files, send.
 *
 * - The header: an optional `heading` (Label/md-semibold) and, unless
 *   `showModes` is false, a SegmentedControl ("Message type") with Reply and
 *   Internal note, each with its icon. When the Composer is under 384 wide
 *   (a phone), the switch fills the row and drops the icons, so both labels
 *   fit. `mode` / `defaultMode` /
 *   `onModeChange`; `modeLabels` changes the words.
 * - `alert`: an Alert between the header and the box, for "Couldn't send"
 *   with Try again. The text and files stay where they are.
 * - The box: the Textarea's look around everything (surface.elevated-secondary,
 *   radius 12 (design: 14), a 1px stroke.field ring; 12px above and below,
 *   16 at the sides (design: 14 / 16), 12 between its rows (design: 10)).
 *   It takes the focused ring while the text has focus, and the critical one
 *   while there is an `error`.
 *   - The text: a bare textarea, Body/md (design: 15px), 4 rows, grows by
 *     dragging. `value` / `defaultValue` / `onValueChange`. `label` names it
 *     (required; the design has no visible label), `placeholder`. In note
 *     mode the placeholder takes accent.warning.tonal.content: text.subtle is
 *     under 4.5:1 on the tint (4.43 Light, 3.38 Dark).
 *   - `attachments`: AttachmentPills for files picked but not sent (an
 *     array, or a fragment), 6px apart, as a list named `attachmentsLabel`
 *     ("Attachments").
 *   - `children`: options under the text, such as the reply's "Ask the
 *     partner for information" CheckboxField.
 *   - The bar: Attach (a small text Button with the attach icon; it opens the
 *     file picker, `accept` and `multiple`, and calls `onFilesSelected`), the
 *     `hint` in Caption/md text.secondary (it describes the text, after the
 *     error), and Send (`sendLabel`, a Button;
 *     `busy` shows its spinner). ⌘/Ctrl + Enter in the text sends too.
 * - `note` mode: the box takes the warning tonal surface and its outline
 *   border, so a note can't pass for a reply (design: `.composer[data-note]`).
 * - `error`: the message under the box, as FormField's: the alert icon and
 *   Caption/md-semibold in accent.critical.tonal.content. It makes the text
 *   `aria-invalid` and describes it.
 * - Focus: when an `error` appears while Send has focus (an empty Send), focus
 *   moves to the text, so a screen reader reads the error. Removing a file
 *   moves focus to the × that takes its place, else the one before it, else
 *   Attach (else the text), as after a deleted row, so a keyboard user isn't
 *   sent back to the top of the page. Apps can't do either: the text and
 *   Attach are Composer's.
 * - It is `w-full`: a query container takes no width from its content, so in
 *   a flex row it would shrink to nothing.
 */

/* The files in `attachments`, with fragments opened: `attachments={<>…</>}` lists each file, not 1. */
function files(node: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(node).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? files(child.props.children)
      : [child],
  );
}

export type ComposerMode = 'reply' | 'note';

export interface ComposerProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'> {
  /** Names the text box ("Reply to Brightdesk Studio"). */
  label: string;
  /** A visible heading before the mode switch ("Reply"). */
  heading?: React.ReactNode;
  /** The heading's level. Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** Show the Reply / Internal note switch. Default true. */
  showModes?: boolean;
  /** The mode (controlled). */
  mode?: ComposerMode;
  /** The mode at first (uncontrolled). Default reply. */
  defaultMode?: ComposerMode;
  onModeChange?: (mode: ComposerMode) => void;
  /** The switch's words. Default "Reply to partner", "Internal note", group "Message type". */
  modeLabels?: { reply?: string; note?: string; group?: string };
  /** The text (controlled). */
  value?: string;
  /** The text at first (uncontrolled). */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** Files picked but not sent: AttachmentPills (an array, or a fragment): one list item each. */
  attachments?: React.ReactNode;
  /** The attachments list's name. Default "Attachments". */
  attachmentsLabel?: string;
  /** Called with the files picked in Attach's file picker. Without it, there is no Attach. */
  onFilesSelected?: (files: File[]) => void;
  /** The file picker's `accept`. */
  accept?: string;
  /** Attach's label. Default "Attach". */
  attachLabel?: string;
  /** A short note in the bar, before Send ("Brightdesk Studio gets an email"). */
  hint?: React.ReactNode;
  /** Send's label. Default "Send reply", or "Add note" in note mode. */
  sendLabel?: React.ReactNode;
  /** Called on Send and on ⌘/Ctrl + Enter. */
  onSend?: () => void;
  /** Sending: Send shows its spinner and ignores clicks. */
  busy?: boolean;
  /** The error under the box ("Write a message first."). */
  error?: React.ReactNode;
  /** An Alert between the header and the box ("Couldn't send"). */
  alert?: React.ReactNode;
  /** Turns the text box and buttons off. */
  disabled?: boolean;
}

export const Composer = React.forwardRef<HTMLElement, ComposerProps>(function Composer(
  {
    label,
    heading,
    headingLevel = 2,
    showModes = true,
    mode: modeProp,
    defaultMode = 'reply',
    onModeChange,
    modeLabels,
    value: valueProp,
    defaultValue = '',
    onValueChange,
    placeholder,
    attachments,
    attachmentsLabel = 'Attachments',
    onFilesSelected,
    accept,
    attachLabel = 'Attach',
    hint,
    sendLabel,
    onSend,
    busy = false,
    error,
    alert,
    disabled = false,
    children,
    className,
    ...props
  },
  ref,
) {
  const id = React.useId();
  const headingId = `${id}-heading`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const fileInput = React.useRef<HTMLInputElement>(null);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const attachRef = React.useRef<HTMLButtonElement>(null);
  const sendRef = React.useRef<HTMLButtonElement>(null);

  const [modeState, setModeState] = React.useState<ComposerMode>(defaultMode);
  const mode = modeProp ?? modeState;
  const note = mode === 'note';
  const setMode = (next: string) => {
    if (modeProp === undefined) setModeState(next as ComposerMode);
    onModeChange?.(next as ComposerMode);
  };

  const [valueState, setValueState] = React.useState(defaultValue);
  const value = valueProp ?? valueState;
  const setValue = (next: string) => {
    if (valueProp === undefined) setValueState(next);
    onValueChange?.(next);
  };

  const invalid = error !== undefined && error !== null && error !== false && error !== '';
  const fileChips = files(attachments);

  /* An empty Send: the error appears while Send has focus, so focus moves to the text it describes. */
  const wasInvalid = React.useRef(invalid);
  React.useEffect(() => {
    if (invalid && !wasInvalid.current && document.activeElement === sendRef.current) textRef.current?.focus();
    wasInvalid.current = invalid;
  }, [invalid]);

  /* A file removed by a button in its item: if focus went with it, it moves to the item that takes
     its place, else the one before, else Attach, else the text. */
  const pressedAt = React.useRef<number | null>(null);
  const lastCount = React.useRef(fileChips.length);
  React.useLayoutEffect(() => {
    const at = pressedAt.current;
    const removed = fileChips.length < lastCount.current;
    pressedAt.current = null;
    lastCount.current = fileChips.length;
    const active = document.activeElement;
    if (at === null || !removed || (active && active !== document.body)) return;
    const items = listRef.current?.children ?? [];
    const next = items[Math.min(at, items.length - 1)]?.querySelector<HTMLElement>('button');
    (next ?? attachRef.current ?? textRef.current)?.focus();
  }, [fileChips.length]);
  const labels = { reply: 'Reply to partner', note: 'Internal note', group: 'Message type', ...modeLabels };
  const Heading = `h${headingLevel}` as const;
  const send = () => {
    if (!busy && !disabled) onSend?.();
  };

  return (
    <section
      ref={ref}
      aria-labelledby={heading ? headingId : undefined}
      aria-label={heading ? undefined : label}
      data-mode={mode}
      className={cn('@container flex w-full flex-col gap-3', className)}
      {...props}
    >
      {(heading || showModes) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {heading && (
            <Heading id={headingId} className="m-0 text-label-md-semibold text-text-primary">
              {heading}
            </Heading>
          )}
          {showModes && (
            <SegmentedControl
              aria-label={labels.group}
              selected={mode}
              onSelectedChange={setMode}
              className="@max-sm:w-full"
            >
              {/* Under 384 wide (a phone), the icons go and the two segments share the row, so both labels fit. */}
              <SegmentedControlItem value="reply" className="@max-sm:flex-1">
                <Icon name="reply" size={16} className="@max-sm:hidden" />
                {labels.reply}
              </SegmentedControlItem>
              <SegmentedControlItem value="note" className="@max-sm:flex-1">
                <Icon name="lock" size={16} className="@max-sm:hidden" />
                {labels.note}
              </SegmentedControlItem>
            </SegmentedControl>
          )}
        </div>
      )}
      {alert}
      <div
        data-composer-box=""
        className={cn(
          'flex flex-col gap-3 rounded-12 px-4 py-3 inset-ring',
          note
            ? 'bg-accent-warning-tonal-surface-default inset-ring-accent-warning-outline-border-default'
            : 'bg-surface-elevated-secondary inset-ring-stroke-field',
          /* Focus on the text: the 2px focused ring, as Textarea's. */
          'has-[textarea:focus]:inset-ring-2 has-[textarea:focus]:inset-ring-stroke-focused',
          /* Error: the 2px critical ring, focused or not; focus then shows as an outline 2px off. */
          invalid &&
            'inset-ring-2 inset-ring-accent-critical-outline-border-default has-[textarea:focus]:inset-ring-accent-critical-outline-border-default has-[textarea:focus]:outline-2 has-[textarea:focus]:outline-offset-2 has-[textarea:focus]:outline-solid has-[textarea:focus]:outline-stroke-focused',
          disabled && 'bg-neutral-tonal-surface-disabled inset-ring-neutral-outline-border-disabled',
        )}
      >
        <textarea
          ref={textRef}
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={[invalid && errorId, hint && hintId].filter(Boolean).join(' ') || undefined}
          rows={4}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              send();
            }
          }}
          className={cn(
            'block w-full min-w-0 resize-y bg-transparent p-0 text-body-md-regular text-text-primary outline-hidden',
            'placeholder:text-text-subtle disabled:cursor-not-allowed disabled:text-text-disabled',
            note && !disabled && 'placeholder:text-accent-warning-tonal-content-default',
          )}
        />
        {fileChips.length > 0 && (
          <ul
            ref={listRef}
            aria-label={attachmentsLabel}
            className="m-0 flex list-none flex-wrap gap-1.5 p-0"
            onClickCapture={(event) => {
              const target = event.target as Node;
              pressedAt.current = Array.from(event.currentTarget.children).findIndex((li) => li.contains(target));
            }}
          >
            {fileChips.map((file, i) => (
              <li key={i} className="min-w-0">
                {file}
              </li>
            ))}
          </ul>
        )}
        {children}
        <div data-composer-bar="" className="flex flex-wrap items-center gap-2">
          {onFilesSelected && (
            <>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={accept}
                hidden
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => {
                  const picked = Array.from(event.target.files ?? []);
                  if (picked.length) onFilesSelected(picked);
                  event.target.value = '';
                }}
              />
              <Button
                ref={attachRef}
                type="button"
                variant="text"
                size="small"
                leftIcon={<Icon name="attach" size={16} />}
                disabled={disabled}
                onClick={() => fileInput.current?.click()}
              >
                {attachLabel}
              </Button>
            </>
          )}
          <span id={hint ? hintId : undefined} data-composer-hint="" className="mr-auto min-w-0 text-caption-md-regular text-text-secondary">
            {hint}
          </span>
          <Button ref={sendRef} type="button" busy={busy} disabled={disabled} onClick={send}>
            {sendLabel ?? (note ? 'Add note' : 'Send reply')}
          </Button>
        </div>
      </div>
      {invalid && (
        <p
          id={errorId}
          className="m-0 flex items-start gap-1.5 text-caption-md-semibold text-accent-critical-tonal-content-default"
        >
          <Icon name="alert-filled" size={16} />
          <span>{error}</span>
        </p>
      )}
    </section>
  );
});
Composer.displayName = 'Composer';
