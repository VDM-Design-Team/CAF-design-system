---
bump: minor
---
### Avatar and Breadcrumb, from the new CAF design (December 2026)

New **Avatar**: a person's or an organisation's initials in a 36px circle.
`variant="person"` (default) uses the brand tint; `variant="org"` an
inverted neutral (dark in Light, light in Dark). It is decorative, as it
always sits beside the name. `initials(name)` is exported.

New **Breadcrumb**, **BreadcrumbLink** and **BreadcrumbPage**: the trail
above a detail page's title ("Disputes › DSP-1042"). Steps are 14px
`text.subtle` with a chevron between them; the current page is semibold
`text.primary` with `aria-current="page"`. `BreadcrumbLink` takes a router's
`Link` through `as`.

Nothing on the existing screens changes yet; the users and partners tables,
the sidebar footer and the dispute and cost detail pages will use them.
