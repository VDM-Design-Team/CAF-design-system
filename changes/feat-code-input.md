---
bump: minor
---
### CodeInput and CodeInputField: a one-time code in separate boxes

New `CodeInput`, from the new design's partner portal sign-in ("Enter your code"). It shows six boxes (`length` to change), and one native input lies invisible over them, so typing, pasting the whole code and the phone's code suggestion (`autoComplete="one-time-code"`) all work. Only digits are kept. The box the next digit goes in shows the focus ring and a caret. `aria-invalid` rings every box in red, `disabled` is the locked look for a code that expired or was tried too often, and `onComplete` fires when the last digit goes in.

`CodeInputField` wraps it in FormField: a label, a helper, and an `error` that takes the helper's place.
