---
bump: minor
---

### Combobox: the new CAF design's behaviour (December 2026)

**Combobox** (and so ComboboxField) now behaves as Create cost's Location field does in the new CAF design:

- **Starts-with first.** Typing lists the options that start with the text first, then those that contain it later on, each group in `options` order ("h" lists Hungary before Philippines).
- **Opens on focus.** Clicking or tabbing into the field shows the full list. Nothing is chosen yet, so no option is active, and Enter right after Tab doesn't take the first option; ↓ goes to the first and ↑ to the last. When an option is chosen, the list opens on it. With an error it stays closed, so when a form moves focus to its first error the message stays in view; typing, ↓ / ↑ or a click open it.
- **`freeText`** (new prop): the options are suggestions, and whatever is typed is the value, sent to `onValueChange` as you type and submitted under `name`. When nothing matches, the list hides instead of saying "No results". Escape keeps the text.

The strict default is unchanged otherwise: the value is always one of the options, and "No results" (`emptyText`) still shows when nothing matches.
