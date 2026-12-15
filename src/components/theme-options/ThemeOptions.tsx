import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * ThemeOptions — the theme picker on Settings › Appearance in the new CAF
 * design: three radio cards, Light, Dark and System, each with a small
 * picture of the app in that theme (`.theme-grid`, `.theme`, `.prev`).
 *
 * - A fieldset of native radios (`name`, default "theme"), so arrow keys move
 *   between the cards and pick. Its legend, "Theme" (`legend`), is for
 *   screen readers only: the section heading above shows it.
 * - Controlled: `value` is the theme picked, `onValueChange` gets the one the
 *   user picks. It never switches the theme itself; the app does that (the
 *   `.dark` class on <html>), remembers it, and for System follows
 *   `prefers-color-scheme`.
 * - The cards share a row, each at least 128px (space.128), wrapping when
 *   the column is narrower; on a phone (under `sm`) they stack, each the full
 *   width. Gap space.12.
 *
 * ThemeOption is one card: a label around the radio.
 * - surface.elevated, a neutral.outline.border.default border, radius 12;
 *   Hover stroke.brand.strong (both as on RadioCard, so the card's edge
 *   keeps 3:1). Picked: stroke.brand.strong, 2px (border and ring), and a
 *   24px check badge in action.primary at the top right of the picture.
 *   Keyboard focus: the stroke.focused outline around the card.
 * - The picture (80 high, radius 8, aria-hidden) draws the app in its own
 *   theme whatever the page's theme, so it uses the core colours the
 *   semantic tokens give in that theme (as Logo uses core colours): canvas
 *   (surface.canvas), sidebar (neutral.sidebar.surface), title
 *   (text.primary), two lines (stroke.default) and a primary button
 *   (action.primary.surface). The States stories check them against those
 *   tokens. System shows Light and Dark side by side.
 * - Then the name (Label/md-semibold, text.primary), which names the radio,
 *   and a hint (Caption/md-regular, text.secondary), which describes it.
 */

export type ThemeOptionTheme = 'light' | 'dark' | 'system';

/** The themes in the design's order. */
export const THEME_OPTION_THEMES = ['light', 'dark', 'system'] as const satisfies readonly ThemeOptionTheme[];

/** The design's names and hints. */
export const THEME_OPTION_TEXT = {
  light: { label: 'Light', description: 'Bright and clear' },
  dark: { label: 'Dark', description: 'Easier at night' },
  system: { label: 'System', description: 'Match this device' },
} as const satisfies Record<ThemeOptionTheme, { label: string; description: string }>;

/* The picture's colours per theme: what surface.canvas, neutral.sidebar.surface, text.primary,
   stroke.default and action.primary.surface resolve to in that theme (the States stories check it).
   Core colours, because the picture must not follow the page's theme. */
const PREVIEW = {
  light: {
    canvas: 'bg-slate-50',
    side: 'bg-slate-900',
    title: 'bg-slate-950',
    line: 'bg-slate-300',
    button: 'bg-caf-blue-500',
  },
  dark: {
    canvas: 'bg-slate-900',
    side: 'bg-slate-950',
    title: 'bg-monochrome-white',
    line: 'bg-slate-600',
    button: 'bg-caf-blue-on-dark-500',
  },
  system: {
    canvas: 'bg-linear-to-r from-slate-50 from-50% to-slate-900 to-50%',
    side: 'bg-slate-900',
    title: 'bg-caf-blue-300',
    line: 'bg-slate-400',
    button: 'bg-caf-blue-500',
  },
} as const satisfies Record<ThemeOptionTheme, Record<'canvas' | 'side' | 'title' | 'line' | 'button', string>>;

function Preview({ theme }: { theme: ThemeOptionTheme }) {
  const c = PREVIEW[theme];
  return (
    <span
      aria-hidden="true"
      data-theme-preview={theme}
      className="flex h-20 overflow-hidden rounded-8 border border-stroke-subtle"
    >
      <span className={cn('w-1/4 shrink-0', c.side)} />
      <span className={cn('flex flex-1 flex-col gap-1.5 p-2', c.canvas)}>
        <span className={cn('h-1.5 w-3/4 rounded-full', c.title)} />
        <span className={cn('h-1.5 w-11/12 rounded-full', c.line)} />
        <span className={cn('h-1.5 w-1/2 rounded-full', c.line)} />
        <span className={cn('mt-auto h-1.5 w-1/3 rounded-full', c.button)} />
      </span>
    </span>
  );
}

export interface ThemeOptionProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value'> {
  /** Which theme the card offers; it sets the picture and the default text. */
  theme: ThemeOptionTheme;
  /** Default: the design's name ("Light", "Dark", "System"). */
  label?: React.ReactNode;
  /** Default: the design's hint ("Bright and clear", …). */
  description?: React.ReactNode;
}

export const ThemeOption = React.forwardRef<HTMLInputElement, ThemeOptionProps>(
  ({ theme, label, description, className, id, ...props }, ref) => {
    const autoId = React.useId();
    const nameId = `${id ?? autoId}-name`;
    const hintId = `${id ?? autoId}-hint`;
    return (
      <label
        data-theme-option={theme}
        className={cn(
          'relative flex min-w-0 grow basis-full cursor-pointer sm:basis-32 flex-col gap-3 rounded-12 border border-neutral-outline-border-default bg-surface-elevated p-2 pb-3',
          'transition-colors motion-reduce:transition-none hover:border-stroke-brand-strong',
          'has-checked:border-stroke-brand-strong has-checked:ring-1 has-checked:ring-stroke-brand-strong',
          'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-stroke-focused',
          className,
        )}
      >
        <input
          ref={ref}
          id={id}
          type="radio"
          value={theme}
          aria-labelledby={nameId}
          aria-describedby={hintId}
          className="peer sr-only"
          {...props}
        />
        <Preview theme={theme} />
        <span
          aria-hidden="true"
          data-theme-check=""
          className="absolute top-4 right-4 hidden size-6 items-center justify-center rounded-full bg-action-primary-surface-default text-action-primary-content-default peer-checked:flex"
        >
          <Icon name="check" size={16} />
        </span>
        <span className="flex flex-col px-0.5">
          <span id={nameId} className="text-label-md-semibold text-text-primary">
            {label ?? THEME_OPTION_TEXT[theme].label}
          </span>
          <span id={hintId} className="text-caption-md-regular text-text-secondary">
            {description ?? THEME_OPTION_TEXT[theme].description}
          </span>
        </span>
      </label>
    );
  },
);
ThemeOption.displayName = 'ThemeOption';

export interface ThemeOptionsProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange'> {
  /** The theme picked. */
  value: ThemeOptionTheme;
  /** Gets the theme the user picks. */
  onValueChange?: (theme: ThemeOptionTheme) => void;
  /** The radios' name. Default "theme". */
  name?: string;
  /** For screen readers. Default "Theme". */
  legend?: string;
}

export const ThemeOptions = React.forwardRef<HTMLFieldSetElement, ThemeOptionsProps>(
  ({ value, onValueChange, name = 'theme', legend = 'Theme', className, ...props }, ref) => (
    <fieldset ref={ref} className={cn('m-0 flex min-w-0 flex-wrap gap-3 border-0 p-0', className)} {...props}>
      <legend className="sr-only">{legend}</legend>
      {THEME_OPTION_THEMES.map((theme) => (
        <ThemeOption
          key={theme}
          theme={theme}
          name={name}
          checked={value === theme}
          onChange={() => onValueChange?.(theme)}
        />
      ))}
    </fieldset>
  ),
);
ThemeOptions.displayName = 'ThemeOptions';
