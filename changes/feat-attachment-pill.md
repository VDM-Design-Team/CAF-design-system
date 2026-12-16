---
bump: minor
---
### Attachment pill (December 2026)

New `AttachmentPill`: a file waiting to be sent with a message, from the new design's composer (Dispute detail). It's a 32-high rounded pill on the faint neutral fill with a 1px stroke. The 16px file icon follows the extension (`file-csv`, `file-zip`, otherwise `file-text`; `attachmentIcon(name)` gives the same choice). The name is in Label/sm-semibold on one line, with an ellipsis when it runs out of room. With `onRemove`, a round 24px × named "Remove <file name>" takes the file off; `disabled` stops it while the message sends, and the name stays readable. Files already sent keep using FileChip.
