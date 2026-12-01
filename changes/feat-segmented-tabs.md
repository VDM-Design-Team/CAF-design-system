---
bump: minor
---
### Segmented tabs from the new CAF design (December 2026)

**Tabs** (the segmented tabs, like All / Recurring / Single above the Costs
list) is now a fully rounded grey track, 40px high, with the selected tab
raised on it as a white pill (a lighter slate in Dark) with a soft shadow. It
was a white bar with the selected tab filled in brand blue. Tabs that aren't
selected have a muted label, which darkens on hover instead of filling. Each
tab is a 32px pill with a 14px semibold label (was 14px body).

New semantic colours, Light and Dark: `neutral.segmented.surface.default`
(the track), `neutral.segmented.surface.selected` (the selected pill) and
`neutral.segmented.content.default` / `.selected` (the labels). They pass AA
in both themes.

These look different: the cost-type tabs on the Costs list and every other
place Tabs is used. The form tabs on New cost (FormTabNavigation) don't
change.
