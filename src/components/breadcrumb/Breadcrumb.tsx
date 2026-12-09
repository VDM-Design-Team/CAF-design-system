import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * Breadcrumb — from the new CAF design (Dec 2026; Components board,
 * `.crumb`): the trail above a detail page's title ("Disputes › DSP-1042").
 *
 * - `Breadcrumb`: a `<nav aria-label="Breadcrumb">` around an ordered list.
 *   Each child is one step; a 16px `chevron-right` in `text.subtle` goes
 *   between them (design: 14, snapped), 6px apart. Body/sm-regular in
 *   `text.subtle` (design: 13, snapped to 14). It wraps when it doesn't fit.
 * - `BreadcrumbLink`: a step you can go back to, `text.subtle`; hovered,
 *   `text.primary` and underlined. `as` renders a router's `Link` instead
 *   of `<a>`.
 * - `BreadcrumbPage`: the page you are on, Body/sm-semibold in
 *   `text.primary`, with `aria-current="page"`. Not a link.
 *
 * A step that is neither (the design's "Design system") can be plain text.
 */
export interface BreadcrumbProps extends React.HTMLAttributes<HTMLElement> {
  /** The steps: BreadcrumbLinks, then a BreadcrumbPage. */
  children: React.ReactNode;
}

export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  { children, className, 'aria-label': label = 'Breadcrumb', ...props },
  ref,
) {
  const steps = React.Children.toArray(children).filter(Boolean);
  return (
    <nav ref={ref} aria-label={label} className={className} {...props}>
      <ol className="flex flex-wrap items-center gap-1.5 text-body-sm-regular text-text-subtle">
        {steps.map((step, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <Icon name="chevron-right" size={16} className="shrink-0" />}
            {step}
          </li>
        ))}
      </ol>
    </nav>
  );
});
Breadcrumb.displayName = 'Breadcrumb';

/** BreadcrumbLink's props: those of the element or component it renders (`<a>` by default). */
export type BreadcrumbLinkProps<E extends React.ElementType = 'a'> = {
  /** The element or link component to render, e.g. a router's `Link`. Default `a`. */
  as?: E;
} & Omit<React.ComponentPropsWithRef<E>, 'as'>;

type BreadcrumbLinkComponent = (<E extends React.ElementType = 'a'>(
  props: BreadcrumbLinkProps<E>,
) => React.ReactElement | null) & { displayName?: string };

interface BreadcrumbLinkImplProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  as?: React.ElementType;
}

const BreadcrumbLinkImpl = React.forwardRef<Element, BreadcrumbLinkImplProps>(function BreadcrumbLink(
  { as: Component = 'a', className, ...props },
  ref,
) {
  return (
    <Component
      ref={ref}
      {...props}
      className={cn(
        'rounded-4 text-text-subtle underline-offset-3 transition-colors hover:text-text-primary hover:underline',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
        className,
      )}
    />
  );
});

export const BreadcrumbLink = BreadcrumbLinkImpl as unknown as BreadcrumbLinkComponent;
BreadcrumbLink.displayName = 'BreadcrumbLink';

export type BreadcrumbPageProps = React.HTMLAttributes<HTMLSpanElement>;

export const BreadcrumbPage = React.forwardRef<HTMLSpanElement, BreadcrumbPageProps>(function BreadcrumbPage(
  { className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      aria-current="page"
      className={cn('min-w-0 text-body-sm-semibold wrap-anywhere text-text-primary', className)}
      {...props}
    />
  );
});
BreadcrumbPage.displayName = 'BreadcrumbPage';
