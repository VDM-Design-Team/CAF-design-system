import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFormField, useFormFieldControl } from '../form-field';
import { joinIds } from '../form-field/useFormField';
import { Icon } from '../icon';

/**
 * FileUploadZone — built from the CAF Figma library, page "Form":
 * `_File Upload Zone` (Title, Hint), the dashed drop target that
 * Form / Field – File Upload puts under its label (Attach invoice, Upload
 * CSV File). It hands over the files chosen or dropped and nothing more:
 * uploading, the file list and validation are the caller's (FileUploadField
 * adds the list).
 *
 * Restyled for the new CAF design (Dec 2026; Components board, "File
 * upload", `.drop`):
 * - The zone: radius 12 (was 8), 24px above and below and 20 at the sides,
 *   6px between its lines, the `surface.neutral.faint` fill, a 1px dashed
 *   `stroke.field` border (design: 1.5px; GDL's strokes are 1 and 2).
 * - An icon tile on top: 40×40, round, the brand tint
 *   (`action.secondary.surface.hover`) with the CAF `cloud-upload` glyph in
 *   `action.secondary.content.default`. On hover and
 *   drag-over the tile takes the next step, `action.secondary.surface.pressed`
 *   and `.content.pressed`, so it doesn't vanish into the tinted zone.
 * - Title → `title`: Body/md-semibold (16 / 600; design 15), `text.primary`.
 *   The default is the design's "Drop files here, or browse", with "browse"
 *   underlined in the brand colour (the whole zone opens the dialog).
 * - Hint → `hint`: the accepted types and size limit, Body/sm-regular
 *   (design 13), `text.subtle` (e.g. "PDF, JPG or PNG, up to 10 MB each").
 * - Hover → the brand tint fill and an `action.secondary.border.hover`
 *   border; an invalid zone keeps its red border.
 * - Drag-over (a file held over it) → the hover fill and a 2px
 *   `stroke.focused` border, so the target stands out.
 * - Error → the input is `aria-invalid` (FormField sets it): the dashed
 *   border in `accent.critical.outline.border.default`.
 * - Disabled → `disabled`: no fill change, the text and glyph in
 *   `text.disabled`, the border `stroke.subtle`. The zone is
 *   `aria-disabled`, so its text reads as an inactive control's (WCAG 1.4.3
 *   exempts it).
 *
 * It is a native `<input type="file">`, visually hidden but real: Tab
 * reaches it and Enter or Space opens the browse dialog, clicking anywhere
 * on the zone does the same, and dropping files puts them in the input.
 * Every prop but `title`, `hint`, `onFilesChange` and `className` goes to the
 * input, and so does the ref: `name` (the files reach FormData), `multiple`,
 * `accept` (the dialog's filter; dropped files aren't filtered, see
 * `fileMatchesAccept`), `required`, `disabled`, `onChange`. `className`
 * styles the zone.
 *
 * Keyboard focus shows the focus ring around the zone.
 *
 * Inside a FormField (FileUploadField is one) the input takes the field's
 * id, message, error and required (`useFormFieldControl`), and the Hint is
 * added to its description. Outside a field it is named by its Title, unless
 * you pass `aria-label` or `aria-labelledby`.
 *
 * Up to 1.2.0 it followed the CAF Figma library; where it departed, the
 * reason is in docs/figma-sync.md ("FileUploadZone").
 */
const zoneClasses = [
  /* The zone: a centred column, 24 / 20 padding, 6px gap, radius 12, the faint fill.
     `relative` keeps the hidden input inside it. */
  'relative flex w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-12 px-5 py-6 text-center',
  'bg-surface-neutral-faint transition-colors',
  /* The 1px dashed stroke.field border. CSS can't set the dash pattern; the browser draws its own. */
  'border border-dashed border-stroke-field',
  /* Keyboard focus is on the hidden input; the zone shows the ring, as Button's. */
  'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-stroke-focused',
];

/* The design's title: "browse" in the brand colour, underlined, 3px under the text. */
const DEFAULT_TITLE = (
  <>
    Drop files here, or{' '}
    <span className="text-action-secondary-content-default underline underline-offset-3">browse</span>
  </>
);

/** Does `file` match an `accept` list (".pdf,image/*,text/csv")? An empty list accepts everything. */
export function fileMatchesAccept(file: File, accept?: string) {
  const tokens = (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) =>
    token.startsWith('.')
      ? name.endsWith(token)
      : token.endsWith('/*')
        ? type.startsWith(token.slice(0, -1))
        : type === token,
  );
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

/** Does a drag carry files (not text or a link)? */
const carriesFiles = (event: React.DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');

export interface FileUploadZoneProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'title' | 'className' | 'children'> {
  /** What to do. Default "Drop files here, or browse". */
  title?: React.ReactNode;
  /** Figma Hint: the accepted types and the size limit. Added to the input's description. */
  hint?: React.ReactNode;
  /** Called with the files chosen in the dialog or dropped on the zone (one, unless `multiple`). */
  onFilesChange?: (files: File[]) => void;
  /** Styles the zone, not the hidden input. */
  className?: string;
}

export const FileUploadZone = React.forwardRef<HTMLInputElement, FileUploadZoneProps>(function FileUploadZone(
  ownProps,
  ref,
) {
  const field = useFormField();
  const {
    title = DEFAULT_TITLE,
    hint,
    onFilesChange,
    className,
    onChange,
    multiple,
    disabled,
    'aria-describedby': describedBy,
    'aria-labelledby': labelledBy,
    'aria-invalid': ariaInvalid,
    ...input
  } = useFormFieldControl(ownProps);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const setRefs = React.useMemo(() => mergeRefs(ref, inputRef), [ref]);
  const uid = React.useId();
  const titleId = `${uid}-title`;
  const hintId = hint !== undefined && hint !== null && hint !== '' ? `${uid}-hint` : undefined;
  const [dragging, setDragging] = React.useState(false);
  const invalid = ariaInvalid === true || ariaInvalid === 'true';

  /* Outside a field, and with no name of its own, the Title names the input. */
  const named = Boolean(field || input['aria-label'] || labelledBy);

  const drop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const target = inputRef.current;
    if (disabled || !target) return;
    const files = Array.from(event.dataTransfer.files);
    const chosen = multiple ? files : files.slice(0, 1);
    if (!chosen.length) return;
    /* Put the dropped files in the native input, so the form submits them,
       then run the same change as the dialog does. */
    const transfer = new DataTransfer();
    for (const file of chosen) transfer.items.add(file);
    target.files = transfer.files;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.dispatchEvent(new Event('change', { bubbles: true }));
  };

  return (
    <div
      className={cn(
        zoneClasses,
        'group/zone',
        /* Hover: the brand tint and border; an invalid zone keeps its red border. */
        !disabled && 'hover:bg-action-secondary-surface-hover',
        !disabled && !invalid && 'hover:border-action-secondary-border-hover',
        /* Error: the input is aria-invalid. */
        invalid && 'border-accent-critical-outline-border-default',
        /* Drag-over: a file is held over the zone, 2px stroke.focused on the tint. It wins over Error,
           so the target shows. */
        dragging && 'border-2 border-stroke-focused bg-action-secondary-surface-hover',
        /* Disabled: stroke.subtle (no hover or drag-over while disabled). */
        disabled && 'cursor-not-allowed border-stroke-subtle',
        className,
      )}
      data-dragging={dragging ? '' : undefined}
      /* The zone is the control the user sees: while its input is disabled, its title and hint
         are an inactive component's text (WCAG 1.4.3 exempts them; axe reads this). */
      aria-disabled={disabled || undefined}
      onClick={(event) => {
        /* A click on the input itself (a label's, or Enter / Space) already opens the dialog. */
        if (event.target !== inputRef.current) inputRef.current?.click();
      }}
      onDragEnter={(event) => {
        if (disabled || !carriesFiles(event)) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (disabled || !carriesFiles(event)) return;
        /* Allows the drop. */
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setDragging(true);
      }}
      onDragLeave={(event) => {
        /* Moving between the zone's own children fires this too. */
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={drop}
    >
      <input
        ref={setRefs}
        type="file"
        className="sr-only"
        multiple={multiple}
        disabled={disabled}
        aria-invalid={ariaInvalid}
        aria-labelledby={named ? labelledBy : titleId}
        aria-describedby={joinIds(hintId, describedBy)}
        onChange={(event) => {
          onChange?.(event);
          onFilesChange?.(Array.from(event.currentTarget.files ?? []));
        }}
        {...input}
      />
      {/* The icon tile: 40, round, the brand tint, cloud-upload 20px; text.disabled while disabled. */}
      <span
        aria-hidden="true"
        data-part="icon"
        className={cn(
          'inline-flex size-10 items-center justify-center rounded-20',
          disabled
            ? 'bg-surface-neutral-faint text-text-disabled'
            : dragging
              ? 'bg-action-secondary-surface-pressed text-action-secondary-content-pressed'
              : 'bg-action-secondary-surface-hover text-action-secondary-content-default group-hover/zone:bg-action-secondary-surface-pressed group-hover/zone:text-action-secondary-content-pressed',
        )}
      >
        <Icon name="cloud-upload" size={20} />
      </span>
      {/* Title: Body/md-semibold, text.primary; text.disabled (and "browse" too) while disabled. */}
      <p
        id={titleId}
        className={cn(
          'text-body-md-semibold',
          disabled ? 'text-text-disabled *:text-text-disabled' : 'text-text-primary',
        )}
      >
        {title}
      </p>
      {/* Hint: Body/sm-regular, text.subtle; text.disabled while disabled. On the brand tint (hover and
          drag-over) text.subtle is below AA, so the hint takes text.secondary there. */}
      {hintId && (
        <p
          id={hintId}
          className={cn(
            'text-body-sm-regular',
            disabled
              ? 'text-text-disabled'
              : dragging
                ? 'text-text-secondary'
                : 'text-text-subtle group-hover/zone:text-text-secondary',
          )}
        >
          {hint}
        </p>
      )}
    </div>
  );
});
FileUploadZone.displayName = 'FileUploadZone';
