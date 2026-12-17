---
bump: minor
---
### Thread: a conversation with notes and events

From the new design's dispute detail page (the Conversation card).

- `Thread` is the ordered list of messages and events.
- `ThreadMessage` is one message:
  - a 36px Avatar (`authorVariant="org"` for the team);
  - the name, `authorRole`, an optional `badge` and the `time`;
  - the text, keeping its line breaks;
  - `attachments` (FileChips with Download).
- `note` turns a message into an internal note: the text sits in a warning-tinted box led by a lock and "Internal note".
- `ThreadEvent` is something that happened ("Assigned to Maria Kyriakou on Nov 12, 2026 at 10:06"), in the secondary text colour.
