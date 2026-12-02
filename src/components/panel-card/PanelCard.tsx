import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * PanelCard — the surface around a form page's sections and the Settings
 * page's content. Built from the CAF Figma library, page "Layout":
 * `Card / Panel`; restyled for the new CAF design (Dec 2026; `.card`).
 *
 * Design → code:
 * - Content → `children`, stacked 20px apart (space.20).
 * - surface.base fill, a 1px stroke.subtle stroke inside, radius 16, padding
 *   24 (space.24); 16 on a phone (design: 18), below the `sm` breakpoint.
 *
 * It takes its container's width; Figma's 578 is the form cards' width, so
 * set a max width where a page needs one. Where code departs from Figma, the
 * reason is in docs/figma-sync.md ("PanelCard").
 */
export type PanelCardProps = React.HTMLAttributes<HTMLDivElement>;

export const PanelCard = React.forwardRef<HTMLDivElement, PanelCardProps>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex flex-col gap-5 rounded-16 bg-surface-base p-4 sm:p-6 inset-ring inset-ring-stroke-subtle',
      className,
    )}
    {...props}
  />
));
PanelCard.displayName = 'PanelCard';
