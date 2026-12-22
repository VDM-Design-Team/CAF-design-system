---
bump: minor
---
### Cost detail lists: DescriptionList sections and MaskedValue (December 2026)

From the Details tab of Cost detail in the new CAF design.

- **DescriptionList** is one column when it is narrower than 448px, by its own width; it was always two. Values are Body/md-semibold (16px, was 14px medium) and labels semibold. Export Details changes with it.
- **DescriptionListItem** has a `variant`: `note` for running text that keeps its line breaks, `empty` for a value that isn't there ("None").
- **DescriptionListSection** (new) titles a group ("Request", "Beneficiary") and puts a rule between groups.
- **MaskedValue** (new) keeps a value such as an IBAN hidden until someone presses Show, and hides it again when the value changes. `maskIban` makes the masked form.

`DescriptionList`'s `className` now goes on a box around the `<dl>`, whose width decides the columns. A width class works as before; a grid class (`grid-cols-*`, `gap-*`) no longer does. The box fills its parent, so give it a width inside a parent that shrinks to fit.
