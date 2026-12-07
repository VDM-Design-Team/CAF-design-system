import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * MenuSeparator — a line between groups of MenuItems, from the new CAF design
 * (Dec 2026; Components board, `.menu-sep`). Use it before the destructive
 * item, or between groups of actions.
 *
 * Design → code: 1px `stroke.subtle`, 6px above and below, 4px in from the
 * sides (`my-1.5 mx-1`). `role="separator"`, which menus allow; the arrow
 * keys skip it.
 */
export const MenuSeparator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      {...props}
      ref={ref}
      role="separator"
      className={cn('mx-1 my-1.5 border-t border-stroke-subtle', className)}
    />
  ),
);
MenuSeparator.displayName = 'MenuSeparator';
