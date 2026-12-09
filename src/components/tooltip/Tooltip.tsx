import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * Tooltip — a short hint on hover. Built from the CAF Figma library, page
 * "Feedback": `Tooltip` (459:388); restyled for the new CAF design (Dec 2026;
 * Components board, "Tooltips"): no arrow, a semibold label, 8px from its
 * target.
 *
 * Figma → code:
 * - Text      → `text`, the hint. Plain text, never anything interactive: a
 *   tooltip can't be reached on touch and it disappears.
 * - Placement → `placement`: `top` (default; the tooltip above its target)
 *   or `bottom`.
 * - Body      → fill `surface.neutral.stronger`, label `text.inverted.primary`
 *   in Caption/md-semibold (design: 12 / 600), radius `radius.6`, padding
 *   `space.6` top and bottom and `space.8` at the sides (design: 6 / 10).
 *   Dark in Light and light in Dark, as the design draws it.
 * - No arrow (the design has none).
 * - The target is `children`: one focusable element, such as a Button or an
 *   IconButton. It is cloned to carry `aria-describedby`.
 *
 * Behaviour (hand-built like VCP's Tooltip and CAF's Popover: no positioning
 * library, no portal, no new dependency):
 * - It opens on hover, after a short pause, and at once on keyboard focus
 *   (`:focus-visible`), so a mouse click doesn't leave it stuck open.
 * - It closes on Escape (focus stays on the target), when the pointer leaves
 *   and when the target loses focus. The pointer can move onto the tooltip
 *   without closing it: the `space.8` gap to the target is the tooltip's own
 *   padding, so there is no dead zone (WCAG 1.4.13).
 * - `role="tooltip"`, and the target is described by it (unless `describes`
 *   is false: the text only repeats the target's name, as on an IconButton). Closed, it is
 *   `hidden`: still the target's description, never in the way.
 * - Centred on the target, `space.8` away. It flips to the other side when
 *   there's no room and more on the other side, and it is nudged back inside
 *   the viewport at the sides.
 * - No portal: a parent with `overflow: hidden` or `auto` clips it.
 *
 * Every class is a token utility. Where code departs from Figma, the reason is
 * in docs/figma-sync.md ("Tooltip").
 */

/** The positioner: centred on the target, `space.8` away (as padding, so the pointer can cross it). */
const tooltip = cva('absolute left-1/2 z-50 flex w-max max-w-64 -translate-x-1/2 flex-col items-center text-left', {
  variants: {
    placement: { top: 'bottom-full pb-2', bottom: 'top-full pt-2' },
  },
  defaultVariants: { placement: 'top' },
});

/* Body: surface.neutral.stronger fill, text.inverted.primary label in Caption/md-semibold, radius 6, padding 6 / 8. */
const body =
  'rounded-6 bg-surface-neutral-stronger px-2 py-1.5 text-caption-md-semibold text-text-inverted-primary wrap-break-word';

/* A pause before hover opens it, so a sweep across a toolbar doesn't flash every tooltip. Focus never waits. */
const HOVER_DELAY = 300;

export type TooltipPlacement = 'top' | 'bottom';

export interface TooltipProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children' | 'content'> {
  /** Figma's Text: the hint. Plain text; nothing interactive. */
  text: React.ReactNode;
  /** Figma's Placement: above (default) or below the target. Flips when the viewport has no room. */
  placement?: TooltipPlacement;
  /** The target: one focusable element (a Button, an IconButton, a link). It gets `aria-describedby`. */
  children: React.ReactElement<any>;
  /** Controlled open state. Pair with `onOpenChange`. */
  open?: boolean;
  /** Uncontrolled starting state: open on first render (screenshots, Storybook). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Whether the tooltip describes its target (default). `false` when the text only repeats the
   * target's accessible name, as on an IconButton: the target then doesn't get `aria-describedby`,
   * and the tooltip is hidden from screen readers, so its name isn't read twice.
   */
  describes?: boolean;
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

export const Tooltip = React.forwardRef<HTMLSpanElement, TooltipProps>(function Tooltip(
  {
    text,
    placement = 'top',
    children,
    open,
    defaultOpen = false,
    onOpenChange,
    describes = true,
    className,
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const isOpen = open !== undefined ? open : uncontrolled;

  /* The rendered open state, for timers and listeners: a change to the state it's already in is not reported. */
  const current = React.useRef(isOpen);
  current.current = isOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (current.current === next) return;
      if (open === undefined) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange],
  );

  const tooltipId = `${React.useId()}-tooltip`;
  const wrapperRef = React.useRef<HTMLSpanElement | null>(null);
  const tipRef = React.useRef<HTMLSpanElement | null>(null);

  /* Why it's open: the pointer is over it, or the target has keyboard focus. Either keeps it open. */
  const hovered = React.useRef(false);
  const focused = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = React.useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  React.useEffect(() => clearTimer, [clearTimer]);

  /* Escape dismisses it, wherever focus is (a hovered tooltip has none near it). When the key
     comes from its own target, Escape belongs to the tooltip: it doesn't also close the dialog
     or menu behind it. On window, capturing, so it runs before Overlay's and the menus'
     document listeners, which were added earlier and would otherwise see the key first.
     With `describes={false}` (an IconButton's label) it hides and lets the key through: the
     tooltip is hidden from screen readers and only repeats the name, so Escape on a dialog's ✕
     still closes the dialog, as it does without the tooltip. */
  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (describes && event.target instanceof Node && wrapperRef.current?.contains(event.target))
        event.stopPropagation();
      clearTimer();
      setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, setOpen, clearTimer, describes]);

  /* Flip and nudge. Measured before paint from the target's box and the tooltip's size, so it
     never shows on the wrong side first; re-measured on resize and on any scroll while open.
     The gap to the viewport's sides is space.4 (Edges checks it). */
  const [layout, setLayout] = React.useState({ side: placement, shift: 0 });
  React.useLayoutEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const anchor = wrapperRef.current;
      const tip = tipRef.current;
      if (!anchor || !tip) return;
      const box = anchor.getBoundingClientRect();
      const gap = 4;
      const { width, height } = tip.getBoundingClientRect();
      const viewWidth = document.documentElement.clientWidth;
      const viewHeight = document.documentElement.clientHeight;

      const above = box.top;
      const below = viewHeight - box.bottom;
      let side = placement;
      if (placement === 'top' && height > above && below > above) side = 'bottom';
      if (placement === 'bottom' && height > below && above > below) side = 'top';

      const centre = box.left + box.width / 2;
      const overLeft = gap - (centre - width / 2);
      const overRight = centre + width / 2 - (viewWidth - gap);
      const shift = overLeft > 0 ? overLeft : overRight > 0 ? -overRight : 0;

      setLayout((prev) => (prev.side === side && prev.shift === shift ? prev : { side, shift }));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    /* Also when the target, the tooltip or the page's layout changes size (a font loading,
       content moving the target): resize and scroll don't fire then. A frame later, so a
       change that place() makes can't loop the observer. */
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    });
    for (const el of [wrapperRef.current, tipRef.current, document.body]) if (el) observer.observe(el);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [isOpen, placement]);

  const handleMouseEnter = (event: React.MouseEvent<HTMLSpanElement>) => {
    onMouseEnter?.(event);
    hovered.current = true;
    clearTimer();
    timer.current = setTimeout(() => setOpen(true), HOVER_DELAY);
  };
  const handleMouseLeave = (event: React.MouseEvent<HTMLSpanElement>) => {
    onMouseLeave?.(event);
    hovered.current = false;
    clearTimer();
    if (!focused.current) setOpen(false);
  };
  /* React's onFocus / onBlur bubble from the target, so they live on the wrapper. Only keyboard
     focus opens it; if the browser can't tell, it opens (the safe direction). */
  const handleFocus = (event: React.FocusEvent<HTMLSpanElement>) => {
    onFocus?.(event);
    let keyboard = true;
    try {
      keyboard = (event.target as Element).matches(':focus-visible');
    } catch {
      keyboard = true;
    }
    if (!keyboard) return;
    focused.current = true;
    clearTimer();
    setOpen(true);
  };
  const handleBlur = (event: React.FocusEvent<HTMLSpanElement>) => {
    onBlur?.(event);
    focused.current = false;
    if (hovered.current) return;
    clearTimer();
    setOpen(false);
  };

  const target = React.Children.only(children);
  const describedBy = describes
    ? [target.props?.['aria-describedby'], tooltipId].filter(Boolean).join(' ')
    : target.props?.['aria-describedby'];

  return (
    <span
      {...props}
      ref={mergeRefs<HTMLSpanElement>(wrapperRef, ref)}
      className={cn('relative inline-flex', className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {React.cloneElement(target, { 'aria-describedby': describedBy })}
      <span
        ref={tipRef}
        id={tooltipId}
        role={describes ? 'tooltip' : undefined}
        aria-hidden={describes ? undefined : true}
        hidden={!isOpen}
        data-placement={layout.side}
        className={tooltip({ placement: layout.side })}
        style={layout.shift ? { marginLeft: layout.shift } : undefined}
      >
        <span data-tooltip-body="" className={body}>
          {text}
        </span>
      </span>
    </span>
  );
});
Tooltip.displayName = 'Tooltip';

export const TOOLTIP_PLACEMENTS = ['top', 'bottom'] as const;
