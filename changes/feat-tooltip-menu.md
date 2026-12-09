---
bump: minor
---
### Tooltips and menus from the new CAF design (December 2026)

**Tooltip** has no arrow any more, its label is semibold, and it sits a
little further from what it points at (8px, was 4). It is still dark in Light
and light in Dark.

**Menus** (MenuDropdown, RowActionsMenu) have rounder corners (12px, was 8)
and no gap between items. An item turns the brand tint on hover (was grey);
a destructive item turns a red tint. Items are 36px high with radius 8 (was 6).
New on MenuItem: `icon`, a CAF icon before the label, and `disabled`, for an
action that can't be taken now (it stays reachable with the arrow keys; a
click does nothing). New: **MenuSeparator**, a line between groups of items.

Every floating panel built on Popover takes the 12px corners too: the Select,
Combobox and filter menus, the date picker's panel and the account menu.

These look different: every tooltip (the icon buttons' labels included), every
row ••• menu, the Export and Change status menus, the account menu, and the
Select, Combobox and filter menus.
