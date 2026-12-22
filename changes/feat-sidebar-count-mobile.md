---
bump: minor
---

### Sidebar: a count on a link, and a mobile version

From the new CAF design:

- **SidebarLink** has a `count`, a number in a yellow pill at the end of the link (Disputes: 2), and `countLabel`, what screen readers hear for it ("2 to reply to"). Nothing shows at 0.
- **Sidebar** collapses below 1024px to a bar across the top: the header and a Menu button. The button opens the groups and the account in place, and following a link closes them again.
- New tokens `neutral.sidebar.surface.badge` (yellow-500) and `neutral.sidebar.content.badge` (slate-950), the same in Light and Dark.

**If you already use Sidebar:** below 1024px it is now as wide as the page, so the layout around it has to stack there (`flex flex-col lg:flex-row`). Put a full-height class behind `lg:` too (`lg:min-h-screen`). From 1024px up nothing changes.
