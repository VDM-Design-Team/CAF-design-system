---
bump: minor
---
### Error summary (December 2026)

New component from the new CAF design's "Alerts, summaries and toasts":

- **ErrorSummary**: the box at the top of a long form that lists what to fix after a submit ("Fix 2 things to send your dispute"). `errors` is one `{ fieldId, message }` per problem, and each item is a button that focuses its field and scrolls it into view. For a fieldset, such as a radio group, it focuses the chosen radio or the first control. `title` defaults to "Fix 1 thing" / "Fix N things". It takes focus when it appears (`autoFocus`, default true), so a screen reader reads it and Tab goes to the first item; give it a new `key` to take focus again on a later submit. It is `role="alert"`, named by its title, and renders nothing when there are no errors. It uses Alert's error colours (the critical tonal fill and outline, radius 12, the filled alert icon), with the title in Body/md-bold and the items underlined in text.primary, turning critical on hover.
