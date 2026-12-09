---
bump: minor
---
### Search field and amount input (December 2026)

New components from the new CAF design:

- **SearchField**: a text field with a leading magnifying glass and a clear (×) button that shows while there is a query. The × or Escape empties it and calls `onClear`. Use it for the search above list pages.
- **AmountInput** and **AmountField**: a money field with the currency code (`currency`) before the number, in tabular figures, with the decimal keypad on phones. Screen readers hear the currency as the input's description. AmountField adds the label, helper and error, as TextField does.

Both build on TextInput, so they share its border, focus, error and disabled states. The design's 14px × is 16px (CAF icon size).
