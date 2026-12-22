---
bump: minor
---

### Sidebar: a count on a link, and a mobile version

From the new CAF design:

- **SidebarLink** has a `count`, a number in a yellow pill at the end of the link (Disputes: 2), and `countLabel`, what screen readers hear for it ("2 to reply to"). Nothing shows at 0.
- **Sidebar** has `mobileMenu`: below 1024px it becomes a bar across the top, with the header and a Menu button. The button opens the groups and the account in place; following a link, Escape or the screen widening past 1024px closes them again. It is opt-in until the next major release, where it becomes the default.
- New tokens `neutral.sidebar.surface.badge` (yellow-500) and `neutral.sidebar.content.badge` (slate-950), the same in Light and Dark.

**Nothing changes for an existing Sidebar.** To use the mobile bar, add `mobileMenu` and stack the layout around the sidebar below 1024px (`flex flex-col lg:flex-row`), with any full-height class behind `lg:` (`lg:min-h-screen`).
