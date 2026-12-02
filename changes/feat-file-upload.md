---
bump: minor
---
### File upload and the file row from the new CAF design (December 2026)

**FileUploadZone** has rounder corners (12px, was 8) and a faint fill, with
a round brand-tinted icon tile on top (the CAF cloud-upload icon). The
default title is the design's "Drop files here, or browse", with "browse"
underlined in the brand colour; it's 16px semibold in `text.primary` (was
14px regular in `text.secondary`). The hint is 14px (was 12). On hover the
zone takes the brand tint and a brand border; a file held over it adds the
2px focus-colour border, as before. On the tint the hint turns `text.secondary`,
so it stays above 4.5:1.

**FileChip** becomes the design's file row: a 36px brand-tinted icon tile,
the name in semibold (it wraps instead of being cut short), 12px between
its parts. A rejected file's tile turns red too. New: `progress` (0–100)
shows an upload progress bar under the name.

These look different, in Light and Dark: Attach invoice on New cost, Bulk
upload's CSV field, and the Invoices dialog's file list.
