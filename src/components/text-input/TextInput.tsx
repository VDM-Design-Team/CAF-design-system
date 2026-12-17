import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFormFieldControl } from '../form-field';

/**
 * TextInput — built from the CAF Figma library, page "Form": `_Text Input`
 * (State, with a Value), the single-line field that forms and filters share.
 * Form / Field – Text puts it under a label; Filter / Field puts it in the
 * filter bar.
 *
 * Figma → code (it is a native `<input>`, so every state is the element's own):
 * - State=Default  → empty: the `placeholder` shows, in text/subtle.
 * - State=Filled   → a value (`value` or `defaultValue`), in text/primary.
 * - State=Focus    → `:focus`: a 2px stroke/focused stroke inside the edge.
 * - State=Error    → `aria-invalid`: the accent/critical/outline border.
 * - State=Disabled → the native `disabled` attribute: the disabled fill and stroke, the text in text/disabled.
 * - Value          → `placeholder` while empty, the value once filled.
 *
 * - `ai` (code only) → the value was filled in by AI and not yet checked: the
 *   new design's `.field-ai`, a stroke.brand-medium edge on surface.brand-base.
 *   Pair it with an AiBadge in the label (see AI pre-fill). Focus and Error
 *   still win.
 *
 * It fills its container's width, as the fields place it. Give it a name: a
 * `<label htmlFor>` (Form / Field does this) or `aria-label`. Inside a
 * FormField (TextField is one) it takes the field's id, message, error and
 * required from the field (`useFormFieldControl`); its own props win.
 *
 * Every colour is the semantic variable the Figma layer is bound to. Where
 * code departs from Figma, the reason is in docs/figma-sync.md ("TextInput").
 */
const textInputClasses = [
  /* Every state: surface.elevated-secondary fill, radius 8, Body/sm-regular,
     12px sides. Figma hugs 10px padding around Inter's auto line height (39px);
     code is 40px on GDL's 20px line height, with the text centred. */
  'h-10 w-full min-w-0 rounded-8 bg-surface-elevated-secondary px-3 text-body-sm-regular',
  /* State=Default and Filled: the value in text.primary, the placeholder in
     text.subtle, a 1px stroke.subtle stroke inside the edge. */
  'text-text-primary placeholder:text-text-subtle inset-ring inset-ring-stroke-field',
  /* State=Focus: a 2px stroke.focused stroke inside the edge. It replaces the
     browser's outline, which stays transparent so forced-colours mode still shows one. */
  'outline-hidden focus:inset-ring-2 focus:inset-ring-stroke-focused',
  /* State=Error: a 2px accent.critical.outline border (the new design's 1px border
     plus 1px inset), focused or not, so the error stays visible as you type. */
  'aria-invalid:inset-ring-2 aria-invalid:inset-ring-accent-critical-outline-border-default',
  /* Error + Focus: the red border stays, so focus shows as the 2px stroke.focused ring outside
     it, 2px off, as on Button (WCAG 2.4.7). */
  'aria-invalid:focus:outline-2 aria-invalid:focus:outline-offset-2 aria-invalid:focus:outline-solid aria-invalid:focus:outline-stroke-focused',
  /* State=Disabled: the neutral.tonal disabled fill, a 1px
     neutral.outline.border.disabled stroke, and the value and the placeholder
     in text.disabled. No opacity. */
  'disabled:cursor-not-allowed disabled:bg-neutral-tonal-surface-disabled disabled:inset-ring-neutral-outline-border-disabled',
  'disabled:text-text-disabled disabled:placeholder:text-text-disabled',
];

/** The AI-filled look, for any field-shaped control (TextInput's `ai`, a SelectTrigger's `className`). */
export const aiFieldClasses = 'bg-surface-brand-base inset-ring-stroke-brand-medium';

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** The value was filled in by AI: the brand edge and tint, until someone edits it. */
  ai?: boolean;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(({ ai = false, ...ownProps }, ref) => {
  const { className, type = 'text', ...props } = useFormFieldControl(ownProps);
  return (
    <input
      ref={ref}
      type={type}
      data-ai={ai || undefined}
      className={cn(textInputClasses, ai && aiFieldClasses, className)}
      {...props}
    />
  );
});
TextInput.displayName = 'TextInput';
