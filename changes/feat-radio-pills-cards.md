---
bump: minor
---
### Pill radios and radio cards (December 2026)

From the new CAF design's "Radio buttons", which uses three looks for three jobs:

- **RadioGroup `variant`**: `default` (the list of radios, unchanged), `pill` or `card`. The label, helper, error, `required` and `disabled` work the same in all three, and so does the keyboard (one tab stop; the arrow keys move and choose). Options take a new `badge` for cards.
- **RadioPill**: one short option as a 44-high pill, for 2 to 6 choices in a row (Create cost's payment method). It uses Chip's colours: a `neutral.outline` stroke, the brand stroke on hover, and the inverted neutral fill once chosen, so the choice doesn't rely on colour alone. The radio inside is hidden, and the focus ring goes round the pill. A chosen pill in a disabled group uses `neutral.filled`'s disabled pair, whose Dark fill is now slate-600 (it was slate-800, the colour of a card, so the pill disappeared).
- **RadioCard**: an option with a title, a sentence and an optional badge ("Suggested"), for choices that need explaining (a partner's "What's wrong?"). The card has radius 12, the Radio beside the title, a 2px `stroke.focused` stroke on the brand tint once chosen, and the critical stroke while the group has an error. In a group the cards sit one to a row, or two once the group is 512px wide.
