---
bump: minor
---
### Underline tabs and status filter tabs (December 2026)

New components from the new CAF design:

- **UnderlineTabs**: tabs whose selected tab has a brand underline, as on cost detail (Details / Breakdown / Invoices / Activity). It behaves like Tabs: a tablist, arrow keys, and selection that follows focus.
- **FilterTabs** and **FilterTab**: the status row above Costs and Disputes (All / Pending / To be paid / …), with the same look. They filter the list instead of swapping panels, so they are a group of pressed buttons, as in the design.
- **TabItem** takes a `count`: a number after the label in a 20px `neutral.tonal` pill ("Breakdown 2"). Tabs and FormTabNavigation are unchanged.

The selected label is `text.brand.strong` over a 2px `stroke.brand.strong` bar, on a `stroke.subtle` line. The design's 14px sides are 12px, on GDL's scale. The count pill uses the `neutral.tonal` pair instead of the design's grey, so its text passes 4.5:1 in both themes (on the design's grey, `text.subtle` is 4.05:1 in Light).
