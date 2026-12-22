import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * Sidebar — the dark app navigation down the left of the signed-in app, new
 * with the CAF design refresh (canvas "Signed-in app", 23 Nov 2026). It
 * replaces the Top Bar and Nav Bar on desktop. Its colours follow the colour
 * decisions of 23 Nov 2026: slate-900 in Light, slate-950 in Dark
 * (`neutral.sidebar.*`), so it is dark in both themes.
 *
 * - Sidebar → `<aside>`, named by `aria-label` ("App navigation"). `header`
 *   holds the home link (`<Logo inverse>` in a link); `footer`, under a
 *   line, holds the account (who is signed in, the theme toggle, the
 *   account menu). `children` are SidebarGroups.
 * - SidebarGroup → a labelled group of links ("Costs", "Manage", "System"):
 *   the label is a visible heading, and the links are a list named by it.
 *   Put the groups in one `<nav aria-label="Main">`, which Sidebar does.
 * - SidebarLink → one link, with an optional leading icon. `active` marks
 *   the current page (`aria-current="page"`) with the selected pair. `count`
 *   puts a number in a yellow pill at the end (Disputes: 2), and `countLabel`
 *   is what screen readers hear for it ("2 to reply to"). None at 0.
 *
 * `mobileMenu` (opt-in until the next major release, then the default):
 * below 1024px (`lg`; the design switches at 900) it is a bar across the
 * top: the header and a Menu button, which opens the groups and the footer
 * in place, pushing the page down. Following a link in the groups, Escape,
 * or the screen widening past 1024px closes it again. Turn it on together
 * with a layout that stacks at the same width: `flex flex-col lg:flex-row`.
 * Without it, Sidebar is 256 wide at every width, as before.
 *
 * Hover uses the selected pair too: the design draws hover as a fainter tint
 * of the current item's, and there is no hover token yet. The focus ring is
 * neutral.sidebar.content.selected, white in Light and Dark, as the design's.
 * stroke.focused (caf-blue-500) is too dark on the sidebar, and
 * stroke.inverse flips to slate-900 in Dark, which vanishes on slate-950.
 */
export interface SidebarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'aria-label'> {
  /** Names the landmark, e.g. "App navigation". */
  'aria-label': string;
  /** The top: the home link, with `<Logo inverse>`. */
  header?: React.ReactNode;
  /** The bottom, under a line: the account. */
  footer?: React.ReactNode;
  /** Names the `<nav>` that holds the groups. Default "Main". */
  navLabel?: string;
  /**
   * Below 1024px, a bar across the top with a Menu button. Stack the layout around it at the same
   * width (`flex flex-col lg:flex-row`). Default false: 256 wide at every width. It becomes the
   * default at the next major release.
   */
  mobileMenu?: boolean;
}

export const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  { className, header, footer, navLabel = 'Main', mobileMenu = false, children, ...props },
  ref,
) {
  const menuId = React.useId();
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);
  /* Only used below lg, with mobileMenu: from lg up, the groups always show. */
  const [open, setOpen] = React.useState(false);

  /* The menu only exists below lg: close it when the screen widens (a tablet turned), as AppHeader does. */
  React.useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const onChange = () => {
      if (desktop.matches) setOpen(false);
    };
    onChange();
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, [open]);

  /* Escape closes it, and the focus goes back to the Menu button. */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    props.onKeyDown?.(event);
    if (!open || event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    menuButtonRef.current?.focus();
    setOpen(false);
  };

  /* A link was followed: close the menu, which hides the link, so the focus goes to the button first.
     Not when it opens elsewhere (a new tab or window). */
  const handleNavClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target as Element).closest('a')) return;
    menuButtonRef.current?.focus();
    setOpen(false);
  };

  const groups = (
    <>
      <nav aria-label={navLabel} onClick={mobileMenu ? handleNavClick : undefined} className="flex flex-col gap-5">
        {children}
      </nav>
      {footer && (
        /* mt-auto: the footer sits at the bottom. The line is the selected item's fill, faint on the sidebar. */
        <div className="mt-auto flex items-center gap-2 border-t border-neutral-sidebar-surface-selected px-2 pt-4">
          {footer}
        </div>
      )}
    </>
  );

  if (!mobileMenu) {
    return (
      <aside
        ref={ref}
        className={cn(
          /* 256 wide, 20 / 12 padding, 20 between header, groups and footer. */
          'flex w-64 shrink-0 flex-col gap-5 px-3 py-5',
          'bg-neutral-sidebar-surface-default text-neutral-sidebar-content-default',
          className,
        )}
        {...props}
      >
        {header && <div className="flex min-h-10 items-center justify-between gap-3 px-2">{header}</div>}
        {groups}
      </aside>
    );
  }

  return (
    <aside
      ref={ref}
      className={cn(
        /* Below lg: a bar as wide as the page, 12 / 16 padding, 12 to the open menu. */
        'flex w-full shrink-0 flex-col gap-3 px-4 py-3',
        /* 256 wide, 20 / 12 padding, 20 between header, groups and footer. */
        'lg:w-64 lg:gap-5 lg:px-3 lg:py-5',
        'bg-neutral-sidebar-surface-default text-neutral-sidebar-content-default',
        className,
      )}
      {...props}
      onKeyDown={handleKeyDown}
    >
      <div className={cn('flex min-h-10 items-center justify-between gap-3 px-2', !header && 'lg:hidden')}>
        {header}
        <button
          ref={menuButtonRef}
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen(!open)}
          className={cn(
            'ml-auto inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-8 transition-colors lg:hidden',
            'hover:bg-neutral-sidebar-surface-selected hover:text-neutral-sidebar-content-selected',
            'aria-expanded:bg-neutral-sidebar-surface-selected aria-expanded:text-neutral-sidebar-content-selected',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-sidebar-content-selected',
          )}
        >
          <Icon name="menu" size={24} />
        </button>
      </div>
      <div id={menuId} className={cn('flex flex-1 flex-col gap-5', !open && 'max-lg:hidden')}>
        {groups}
      </div>
    </aside>
  );
});
Sidebar.displayName = 'Sidebar';

export interface SidebarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The group's visible heading, e.g. "Costs". It also names the list. */
  label: string;
}

export const SidebarGroup = React.forwardRef<HTMLDivElement, SidebarGroupProps>(function SidebarGroup(
  { className, label, children, ...props },
  ref,
) {
  const id = React.useId();
  return (
    <div ref={ref} className={cn('flex flex-col gap-2', className)} {...props}>
      <h2 id={id} className="px-3 text-caption-sm-bold uppercase">
        {label}
      </h2>
      <ul aria-labelledby={id} className="flex flex-col gap-0.5">
        {React.Children.toArray(children).map((child, index) => (
          <li key={React.isValidElement(child) && child.key != null ? child.key : index} className="flex">
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
});
SidebarGroup.displayName = 'SidebarGroup';

interface SidebarLinkOwnProps {
  /** The current page: `aria-current="page"` and the selected pair. */
  active?: boolean;
  /** A leading icon, e.g. `<Icon name="currency-circle-dollar" />`. It is decorative. */
  icon?: React.ReactNode;
  /** A number in a yellow pill at the end of the link: things waiting for the viewer. Nothing shows at 0. */
  count?: number;
  /** What screen readers hear for the count, e.g. "2 to reply to". Default: the number. */
  countLabel?: string;
}

/** SidebarLink's props: its own, plus those of the element or component it renders (`<a>` by default). */
export type SidebarLinkProps<E extends React.ElementType = 'a'> = SidebarLinkOwnProps & {
  /** The element or link component to render, e.g. a router's `Link`. Default `a`. */
  as?: E;
} & Omit<React.ComponentPropsWithRef<E>, keyof SidebarLinkOwnProps | 'as'>;

type SidebarLinkComponent = (<E extends React.ElementType = 'a'>(
  props: SidebarLinkProps<E>,
) => React.ReactElement | null) & { displayName?: string };

interface SidebarLinkImplProps extends SidebarLinkOwnProps, React.AnchorHTMLAttributes<HTMLAnchorElement> {
  as?: React.ElementType;
}

const SidebarLinkImpl = React.forwardRef<Element, SidebarLinkImplProps>(function SidebarLink(
  { as: Component = 'a', active = false, icon, count = 0, countLabel, className, children, ...props },
  ref,
) {
  return (
    <Component
      ref={ref}
      aria-current={active ? 'page' : undefined}
      {...props}
      className={cn(
        /* 40 high, 12 at the sides, 12 between icon and label, radius 8. */
        'flex min-h-10 w-full items-center gap-3 rounded-8 px-3 text-label-md-semibold transition-colors',
        active
          ? 'bg-neutral-sidebar-surface-selected text-neutral-sidebar-content-selected'
          : 'text-neutral-sidebar-content-default hover:bg-neutral-sidebar-surface-selected hover:text-neutral-sidebar-content-selected',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-sidebar-content-selected',
        className,
      )}
    >
      {icon && (
        <span aria-hidden="true" className="flex shrink-0">
          {icon}
        </span>
      )}
      {children}
      {count > 0 && (
        /* 20 high, at least 20 wide, 6 at the sides. The design's 11px snaps to Caption/md-bold (12). */
        <span className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-neutral-sidebar-surface-badge px-1.5 text-caption-md-bold text-neutral-sidebar-content-badge tabular-nums">
          <span aria-hidden={countLabel ? true : undefined}>{count.toLocaleString('en')}</span>
          {countLabel && <span className="sr-only">{countLabel}</span>}
        </span>
      )}
    </Component>
  );
});

export const SidebarLink = SidebarLinkImpl as unknown as SidebarLinkComponent;
SidebarLink.displayName = 'SidebarLink';
