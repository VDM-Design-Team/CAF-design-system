import * as React from 'react';
import { cn } from '../../lib/cn';
import { popoverSurface } from '../popover';

/**
 * SelectMenu — built from the CAF Figma library, page "Form": `Select / Menu`,
 * the open list of a select or combobox. It is a `<div role="listbox">` of
 * SelectOptions, on the same surface as every CAF overlay (Popover's, which is
 * Menu / Dropdown's). Select renders it in a Popover, under its trigger; on
 * its own it is the list for a control that positions it and drives the keys
 * itself (a combobox).
 *
 * Figma → code:
 * - Fill    → surface.elevated, the overlay surface (since 3 Nov 2026,
 *   decision menu-surface; Figma's Select / Menu still binds
 *   surface.neutral.faint: docs/figma-sync.md, "SelectMenu")
 * - Stroke  → 1px inside stroke.subtle (an inset ring)
 * - Radius  → radius.12 (new CAF design, Dec 2026; was 8)
 * - Effect  → Elevation Dark/3 → `shadow-elevation-3`, as on Menu / Dropdown
 * - Padding → space.6 on every side; options touch (new CAF design, Dec 2026;
 *   Figma had 2px between them). Only the active option is tinted now.
 * - Option instances → SelectOption `children`. Figma's "hide extra rows" is
 *   leaving them out.
 *
 * Code adds a height limit Figma doesn't have: past space.256 (six 40px
 * options) the list scrolls, so a long list (currencies, countries) stays on
 * the screen. Name it: `aria-label`, or `aria-labelledby` pointing at the
 * field's label. Where code departs from Figma, the reason is in
 * docs/figma-sync.md ("SelectMenu").
 */

/**
 * Select / Menu's layout: a column of options, scrolling past space.256.
 * Scroll anchoring is off: the keys scroll the list to the option they're on,
 * and the browser mustn't move it after that. With anchoring on, a font that
 * finished loading once the list had opened shifted it 1px, clipping the
 * option at the edge.
 */
export const selectMenuLayout = 'flex max-h-64 flex-col overflow-y-auto [overflow-anchor:none]';

export type SelectMenuProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'role'>;

export const SelectMenu = React.forwardRef<HTMLDivElement, SelectMenuProps>(({ className, ...props }, ref) => (
  <div ref={ref} role="listbox" {...props} className={cn(popoverSurface, selectMenuLayout, className)} />
));
SelectMenu.displayName = 'SelectMenu';
