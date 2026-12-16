---
bump: patch
---
### Select, FilterSelect and Combobox: the option the keys are on stays fully in view

A long list scrolls to the option the keys are on. If a font finished loading after the list opened, the browser's scroll anchoring moved the list back 1px and clipped that option's edge. The list now turns scroll anchoring off (`overflow-anchor: none`), so it stays where the keys put it. This was also what made the Select "Long list" story fail now and then in CI.
