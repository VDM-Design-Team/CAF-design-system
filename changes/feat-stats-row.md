---
bump: minor
---

### Stats (December 2026)

New `Stats` and `Stat`: the row of totals above a list in the new CAF design (Exports: Total, Ready, Preparing, Failed; Announcements). `Stats` is a `<dl>`, and each `Stat` is a card with a label, the value in Heading/lg-bold with tabular figures, and an optional coloured dot (`tone`: success, warning, critical, info, pending). The cards share the width, wrap when there's no room and stack on a phone. **StatCard** and **StatRow** are deprecated: use `Stat` inside `Stats`. They stay exported until a major release removes them.
