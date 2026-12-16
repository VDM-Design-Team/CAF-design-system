---
bump: minor
---
### Number stepper (December 2026)

New components from the new CAF design:

- **NumberStepper**: a whole number with − and + either side, as Create cost's Repeat schedule draws "Repeat every [3] months". It is a spinbutton. ↑ / ↓ step by `step`, Page Up / Page Down step by ten, and Home / End go to `min` / `max`. The number can be typed: on blur or Enter, a number outside the range is brought into it, empty clears it (`null`), and anything else goes back. − and + are disabled at `min` / `max`. They aren't tab stops and keep focus in the field. `value` / `defaultValue` / `onValueChange` hold the number, and `name` submits it.
- **NumberStepperField**: a labelled NumberStepper with `helper` and `error`, like AmountField.

It is one 40-high box: 44-wide buttons in the field's fill and `stroke.field` border, the brand tint on hover, and `neutral.tonal` disabled. The field is TextInput with square corners and the number centred in tabular figures, so it has TextInput's focus, error and disabled rings.
