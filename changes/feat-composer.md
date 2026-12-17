---
bump: minor
---
### Composer: reply to a partner or add an internal note

From the new design's dispute detail page, under the Conversation.

- A Reply / Internal note switch (SegmentedControl), with an optional heading.
- The text box (Body/md, 4 rows) in a box with the Textarea's look. The box takes the focused ring while you type and the critical ring while there is an `error`.
- `attachments` for files picked but not sent, and `children` for options (such as "Ask the partner for information").
- A bar with Attach (opens the file picker and calls `onFilesSelected`), a `hint`, and Send. `busy` shows Send's spinner, and ⌘/Ctrl + Enter also sends.
- Note mode tints the box with the warning colours, and Send reads "Add note".
- `error` shows the message under the box. `alert` places an Alert ("Couldn't send", with Try again) above it.
