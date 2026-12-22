import * as React from 'react';
import { cn } from '../../lib/cn';
import { Alert } from '../alert';
import { Button } from '../button';
import { Icon } from '../icon';
import { Spinner } from '../spinner';

/**
 * AI pre-fill — from the new CAF design (Create cost): a dropped invoice is
 * read by AI, which fills in the form. Three pieces:
 *
 * - `AiPrefillBanner` sits under the invoice and says where the reading is.
 *   `status`:
 *   - `reading`: a spinner and "Reading invoice with AI…".
 *   - `prefilled`: the CAF AI mark, "Pre-filled N fields from <file>", that
 *     they're marked AI, and a Dismiss button (`onDismiss`).
 *   - `failed`: a Warning Alert ("We couldn’t read this invoice") with Try
 *     again (`onRetry`) and Use another file (`onUseAnotherFile`).
 *   Reading and pre-filled share one `role="status"` box, so the change from
 *   one to the other is announced; failed is the Alert's `role="alert"`.
 * - `AiBadge` is the small "AI" mark after a field's label. Screen readers
 *   hear "filled in by AI" (`srLabel`) instead of the two letters.
 * - TextInput's `ai` (and `aiFieldClasses` for other field-shaped controls)
 *   gives the field the brand edge and tint.
 *
 * The design's #F0F0FF tint is surface.brand-base, its text #302C98 is
 * text.brand-strong, and its #4842EB icon is text.brand-medium. The badge
 * takes surface.brand-faint, one step darker, so it still shows inside the
 * banner. The banner adds a stroke.brand-subtle edge, as Alert has one, so
 * it holds its shape on a tinted page in Dark.
 *
 * The AI field's edge is stroke.brand-medium: caf-blue-400 in Light (4.98:1
 * on the card) and caf-blue-300 in Dark (5.33:1). Dark was caf-blue-500, 2.15:1,
 * fainter than a plain field's edge (22 Dec 2026).
 */

export type AiPrefillStatus = 'reading' | 'prefilled' | 'failed';

export interface AiBadgeProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** What screen readers hear in place of "AI". Default "filled in by AI". */
  srLabel?: string;
}

export const AiBadge = React.forwardRef<HTMLSpanElement, AiBadgeProps>(
  ({ srLabel = 'filled in by AI', className, ...props }, ref) => (
    <span
      ref={ref}
      data-ai-badge=""
      className={cn(
        /* The design's `.ai`: 20 tall, 6px sides, radius 6, Caption/md-bold. */
        'inline-flex h-5 shrink-0 items-center rounded-6 bg-surface-brand-faint px-1.5 align-middle',
        'text-caption-md-bold text-text-brand-strong',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true">AI</span>
      <span className="sr-only">{srLabel}</span>
    </span>
  ),
);
AiBadge.displayName = 'AiBadge';

export interface AiPrefillBannerProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title' | 'children' | 'role'
> {
  /** Where the reading is. */
  status: AiPrefillStatus;
  /** The invoice's file name, for the pre-filled message. */
  fileName?: string;
  /** How many fields AI filled in, for the pre-filled message. */
  fieldCount?: number;
  /** Reading: the text. Default "Reading invoice with AI…". */
  readingLabel?: React.ReactNode;
  /** Pre-filled: the whole message, in place of the default built from `fileName` and `fieldCount`. */
  prefilledMessage?: React.ReactNode;
  /** Pre-filled: called by Dismiss. Without it, there is no Dismiss. */
  onDismiss?: () => void;
  /** Pre-filled: Dismiss's label. Default "Dismiss". */
  dismissLabel?: string;
  /** Failed: the title. Default "We couldn’t read this invoice". */
  failedTitle?: React.ReactNode;
  /** Failed: the message. */
  failedMessage?: React.ReactNode;
  /** Failed: called by Try again. Without it, there is no Try again. */
  onRetry?: () => void;
  /** Failed: Try again's label. Default "Try again". */
  retryLabel?: string;
  /** Failed: called by Use another file. Without it, there is no link. */
  onUseAnotherFile?: () => void;
  /** Failed: Use another file's label. Default "Use another file". */
  useAnotherFileLabel?: string;
}

export const AiPrefillBanner = React.forwardRef<HTMLDivElement, AiPrefillBannerProps>(
  (
    {
      status,
      fileName,
      fieldCount,
      readingLabel = 'Reading invoice with AI…',
      prefilledMessage,
      onDismiss,
      dismissLabel = 'Dismiss',
      failedTitle = 'We couldn’t read this invoice',
      failedMessage = 'Fill in the details yourself, or try another file. A sharper scan or the original PDF usually works better.',
      onRetry,
      retryLabel = 'Try again',
      onUseAnotherFile,
      useAnotherFileLabel = 'Use another file',
      className,
      ...props
    },
    ref,
  ) => {
    if (status === 'failed') {
      const actions = (onRetry || onUseAnotherFile) && (
        <>
          {onRetry && (
            <Button variant="outlined" size="small" leftIcon={<Icon name="retry" size={16} />} onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
          {onUseAnotherFile && (
            <Button variant="text" size="small" onClick={onUseAnotherFile}>
              {useAnotherFileLabel}
            </Button>
          )}
        </>
      );
      return (
        <Alert
          ref={ref}
          type="warning"
          title={failedTitle}
          message={failedMessage}
          actions={actions || undefined}
          data-ai-prefill="failed"
          className={className}
          {...props}
        />
      );
    }

    const fields = fieldCount === undefined ? 'the fields' : `${fieldCount} ${fieldCount === 1 ? 'field' : 'fields'}`;
    const message = prefilledMessage ?? (
      <>
        <strong className="text-body-sm-bold">
          Pre-filled {fields}
          {fileName ? ` from ${fileName}` : ''}.
        </strong>{' '}
        They’re marked <AiBadge srLabel="AI" />. Check them before you submit.
      </>
    );

    return (
      <div
        ref={ref}
        role="status"
        data-ai-prefill={status}
        className={cn(
          /* The design's `.banner`: radius 12, 14 / 16 padding (GDL: 12 / 16), 12 between, Body/sm. */
          'flex items-start gap-3 rounded-12 px-4 py-3 text-body-sm-regular',
          'bg-surface-brand-base inset-ring inset-ring-stroke-brand-subtle',
          status === 'reading' ? 'text-text-brand-strong' : 'text-text-primary',
          className,
        )}
        {...props}
      >
        {status === 'reading' ? (
          <>
            {/* The banner is the live region; the spinner's own status would announce "Loading" over it. */}
            <Spinner size={16} aria-hidden="true" className="my-0.5" />
            <span className="text-body-sm-semibold">{readingLabel}</span>
          </>
        ) : (
          <>
            <span className="flex h-5 shrink-0 items-center text-text-brand-medium">
              <Icon name="caf-ai" size={20} />
            </span>
            <p className="min-w-0 flex-1">{message}</p>
            {onDismiss && (
              /* -my-1.5: the 32px button sits in the 20px first line without making the banner taller. */
              <Button variant="text" size="small" className="-my-1.5 shrink-0" onClick={onDismiss}>
                {dismissLabel}
              </Button>
            )}
          </>
        )}
      </div>
    );
  },
);
AiPrefillBanner.displayName = 'AiPrefillBanner';

export const AI_PREFILL_STATUSES = ['reading', 'prefilled', 'failed'] as const;
