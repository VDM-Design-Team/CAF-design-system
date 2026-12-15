---
bump: minor
---
### Load error (December 2026)

New component from the new CAF design's "Table controls":

- **LoadError**: what a list, table or panel shows in place of its content when it failed to load ("We couldn't load drafts"). EmptyState's sibling. `title` says what failed and `description` why and what to do. `status` and `reference` add "Error 503 · Reference CAF-7Q2X-COST" on one line, with the reference in a `<code>` that selects in one click. `onRetry` shows Try again (Primary), busy with "Trying again…" while `retrying`; `actions` adds your own, such as a Contact support Button. `icon` defaults to `offline-cloud`. The title is a paragraph, as on EmptyState. The text is `role="alert"`, with the buttons outside it so that Try again turning busy doesn't make a screen reader read the alert again. It is centred and at most 512 wide, with a 48px tile in the critical tonal pair, the title in Title/md-semibold and the description in Body/sm-regular, text.subtle.
