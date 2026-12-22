import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../icon';

/**
 * AttachmentPill — a file waiting to be sent with a message, from the new CAF
 * design (Dispute detail's composer, `.att-chip`). The composer lists one
 * pill per picked file above its Attach / Send bar; × takes a file off before
 * sending. Files already sent show as FileChip rows instead.
 *
 * - The pill: 32 high (the design's 34 snaps to Chip's and the small
 *   Button's 32), fully rounded, `surface.neutral.faint` with a 1px
 *   `neutral.outline.border` stroke inside, 12px before the icon (design: 10)
 *   and 4px after the × (design: 6), 8px between its parts.
 * - The icon: a 16px file glyph (design: 14) in `text.subtle`, chosen from the
 *   name's extension (`file-csv`, `file-zip`, otherwise `file-text`), or the
 *   one you pass in `icon`. Decorative.
 * - The name: Label/sm-semibold (Chip's; the design's 13 snaps to 14),
 *   `text.primary`, one line. A long name ends in an ellipsis where the pill
 *   runs out of room, and the full name stays in the ×'s label and a
 *   `title`.
 * - × (when you pass `onRemove`): a 24px round button named "Remove <file
 *   name>", `text.subtle`; hovered, `neutral.tonal`'s hover fill and
 *   `text.primary`. The focus ring is `stroke.focused`, 2px outside.
 * - `disabled` (while the message sends): the × can't be pressed and turns
 *   `text.disabled`. The name and icon keep their colours: the file is still
 *   attached, and its name stays readable.
 *
 * Put several in a wrapping row, 6px apart (`flex flex-wrap gap-1.5`), as
 * Chip's group does.
 */

const ICON_BY_EXTENSION: Record<string, IconName> = { csv: 'file-csv', zip: 'file-zip' };

/** The file glyph for a name: by its extension, `file-text` otherwise. */
export function attachmentIcon(fileName: string): IconName {
  const extension = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '';
  return ICON_BY_EXTENSION[extension] ?? 'file-text';
}

export interface AttachmentPillProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The file's name, e.g. "bank-statement-nov.pdf". */
  fileName: string;
  /** The glyph; by default it follows the name's extension. */
  icon?: IconName;
  /** Shows the × and is called when it's pressed. */
  onRemove?: () => void;
  /** The ×'s accessible name. Default "Remove <file name>". */
  removeLabel?: string;
  /** While the message sends: the × can't be pressed. */
  disabled?: boolean;
}

export const AttachmentPill = React.forwardRef<HTMLSpanElement, AttachmentPillProps>(function AttachmentPill(
  { fileName, icon, onRemove, removeLabel, disabled = false, className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      data-disabled={disabled || undefined}
      className={cn(
        'inline-flex h-8 max-w-full min-w-0 items-center gap-2 rounded-full bg-surface-neutral-faint pl-3 inset-ring inset-ring-neutral-outline-border-default',
        onRemove ? 'pr-1' : 'pr-3',
        'text-text-primary',
        className,
      )}
      {...props}
    >
      <Icon
        name={icon ?? attachmentIcon(fileName)}
        size={16}
        aria-hidden="true"
        className="shrink-0 text-text-subtle"
      />
      <span title={fileName} className="min-w-0 truncate text-label-sm-semibold">
        {fileName}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={removeLabel ?? `Remove ${fileName}`}
          disabled={disabled}
          onClick={onRemove}
          className={cn(
            'inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-subtle transition-colors',
            'enabled:hover:bg-neutral-tonal-surface-hover enabled:hover:text-text-primary',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
            'disabled:cursor-not-allowed disabled:text-text-disabled',
          )}
        >
          <Icon name="x" size={16} aria-hidden="true" />
        </button>
      )}
    </span>
  );
});
AttachmentPill.displayName = 'AttachmentPill';
