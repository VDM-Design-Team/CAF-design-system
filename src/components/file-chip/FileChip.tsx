import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { Icon } from '../icon';
import { IconButton } from '../icon-button';

/**
 * FileChip — built from the CAF Figma library, page "Form": `File Chip`
 * (State × Action), one uploaded or attached file. Under a file upload field
 * a chip can be removed before saving; in the Invoices dialog it has a
 * Download action (pattern 10, "File upload & attachments").
 *
 * Restyled for the new CAF design (Dec 2026; Components board, "File
 * upload", `.file`): a file row.
 * - The row: `surface.neutral.faint` fill, a 1px `stroke.subtle` border
 *   drawn inside, radius 8 (design: 10), 8px above and below and 12 at the
 *   sides (design: 10 / 12), 12px between its parts, at least 44 tall.
 * - An icon tile: 36×36, radius 8, the brand tint
 *   (`action.secondary.surface.hover`) with the CAF `file-text` glyph (20px)
 *   in `action.secondary.content.default`.
 * - File Name → `fileName`: Body/sm-semibold (was medium), `text.primary`. A
 *   long name wraps, breaking anywhere, so the whole name shows.
 * - Meta → `meta`: the size (`formatFileSize(file.size)`), the type, or the
 *   reason a file was rejected. Caption/md-regular, `text.subtle`.
 * - `state="error"`, a rejected file: the border in
 *   `accent.critical.outline`, the tile and the Meta in
 *   `accent.critical.tonal`.
 * - `progress` (0–100), a file still uploading: a 4px bar under the name,
 *   the `action.tertiary.content` fill on a `neutral.tonal` track (as
 *   Spinner's indicator: `action.primary` is 1.97:1 on it in Dark), with
 *   `role="progressbar"`. Leave it out once the file is in.
 * - `action`: `remove` (default; the × shows when you pass `onRemove`, an
 *   IconButton named "Remove <file name>") or `download` (a small Tonal
 *   "Download" Button named "Download <file name>"; `onDownload` runs on
 *   click).
 *
 * It fills its container's width, as the patterns place it. Up to 1.2.0 it
 * followed the CAF Figma library; where it departed, the reason is in
 * docs/figma-sync.md ("FileChip").
 */
const fileChip = cva(
  [
    'flex min-h-11 w-full min-w-0 items-center gap-3 rounded-8 bg-surface-neutral-faint px-3 py-2',
    'inset-ring',
  ],
  {
    variants: {
      state: {
        /* A file: stroke.subtle. */
        default: 'inset-ring-stroke-subtle',
        /* A rejected file: the accent.critical.outline border. */
        error: 'inset-ring-accent-critical-outline-border-default',
      },
    },
    defaultVariants: { state: 'default' },
  },
);

/** A file's size as Figma writes it in Meta: "820 B", "245 KB", "1.2 MB". */
export function formatFileSize(bytes: number) {
  const units = ['KB', 'MB', 'GB'];
  if (bytes < 1024) return `${bytes} B`;
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return unit === 0 ? `${Math.round(size)} KB` : `${size.toFixed(1)} ${units[unit]}`;
}

export interface FileChipProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Figma File Name: the file's name, wrapped onto more lines when it doesn't fit. */
  fileName: string;
  /** Figma Meta: the size or type, or for State=Error the reason the file was rejected. */
  meta?: React.ReactNode;
  /** Figma State: `default`, or `error` for a rejected file. */
  state?: 'default' | 'error';
  /** A file still uploading: how far, 0–100. Shows a progress bar under the name. */
  progress?: number;
  /** Figma Action: `remove` (the ×, default) or `download` (a Download button). */
  action?: 'remove' | 'download';
  /** Figma Show Remove: with Action=Remove, the × shows when this is given. Called when it is pressed. */
  onRemove?: () => void;
  /** Action=Download: called when Download is pressed. */
  onDownload?: () => void;
}

export const FileChip = React.forwardRef<HTMLDivElement, FileChipProps>(function FileChip(
  { fileName, meta, state = 'default', progress, action = 'remove', onRemove, onDownload, className, ...props },
  ref,
) {
  const shows = meta !== undefined && meta !== null && meta !== '';
  const uploading = progress !== undefined && progress !== null;
  const percent = uploading ? Math.min(100, Math.max(0, Math.round(progress))) : 0;
  return (
    <div ref={ref} className={cn(fileChip({ state }), className)} data-state={state} {...props}>
      {/* The icon tile: 36, radius 8, the brand tint (critical tonal for a rejected file). */}
      <span
        aria-hidden="true"
        data-part="icon"
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-8',
          state === 'error'
            ? 'bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default'
            : 'bg-action-secondary-surface-hover text-action-secondary-content-default',
        )}
      >
        <Icon name="file-text" size={20} />
      </span>
      {/* Text: the name over the meta (or the progress bar), 2px apart. */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-body-sm-semibold wrap-anywhere text-text-primary">{fileName}</p>
        {uploading && (
          <div
            role="progressbar"
            aria-label={`Uploading ${fileName}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            data-part="progress"
            className="my-1 h-1 w-full overflow-hidden rounded-full bg-neutral-tonal-surface-default"
          >
            <div
              className="h-full rounded-full bg-action-tertiary-content-default motion-safe:transition-[width]"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
        {shows && (
          <p
            className={cn(
              'text-caption-md-regular',
              state === 'error' ? 'text-accent-critical-tonal-content-default' : 'text-text-subtle',
            )}
          >
            {meta}
          </p>
        )}
      </div>
      {action === 'remove' && onRemove && (
        <IconButton
          icon="x"
          label={`Remove ${fileName}`}
          size={32}
          /* No tooltip: the × keeps its own colours, which a tooltip's wrapper wouldn't take. */
          tooltip={false}
          onClick={onRemove}
          /* The × is text.subtle; hovered, it takes IconButton ghost's own glyph, text.secondary,
             over its hover fill. The -8px margin keeps the glyph near the edge. */
          className="-mr-2 text-text-subtle enabled:hover:text-text-secondary"
        />
      )}
      {action === 'download' && (
        <Button
          size="small"
          variant="tonal"
          leftIcon={<Icon name="download-simple" size={16} />}
          aria-label={`Download ${fileName}`}
          onClick={onDownload}
        >
          Download
        </Button>
      )}
    </div>
  );
});
FileChip.displayName = 'FileChip';

export const FILE_CHIP_STATES = ['default', 'error'] as const;
export const FILE_CHIP_ACTIONS = ['remove', 'download'] as const;
