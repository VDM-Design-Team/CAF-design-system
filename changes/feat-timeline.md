---
bump: minor
---
### Timeline: what happened to something, by day

From the new design's cost detail (Activity tab) and audit log drawer.

- `Timeline` stacks the days.
- `TimelineGroup` is one day: a section named by its heading, then an ordered list of events.
- `TimelineItem` is one event:
  - who did it, as a 32px Avatar, or an `icon` for something CAF did;
  - the sentence;
  - an optional `status` change;
  - the `time`;
  - `changes` (ChangeDiffRows), shown as "N fields changed" with a "Show changes" link that opens a ChangeDiff.
- `TimelineStatusChange` puts two StatusPills with an arrow between them, read as "Pending to To be paid".
