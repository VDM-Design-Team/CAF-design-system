---
bump: patch
---

### ChangeDiff: no broken words on a phone (December 2026)

In a space under 320px, **ChangeDiff** stacks each row: the field, then Before and After under it. Its three columns were too narrow there and broke values inside a word ("Unkno-wn"). Wider than that it looks the same. The table now sits in a `<div>` (for the container query); `className`, the ref and the other props still go to the table.
