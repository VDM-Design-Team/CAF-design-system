---
bump: minor
---
### Alerts and toasts from the new CAF design (December 2026)

**Alert** has rounder corners (12px, was 8). The title is bold and takes the
alert's colour, and the message is now 14px in the main text colour (was 12px
in the alert's colour). The success and error icons are filled. An action no
longer sits on the right as a Text button: it's an underlined link in the
alert's colour, on a row under the text (beside it in the compact size). New:
`actions`, for your own buttons on that row, e.g. a Small "Try again".

**Toast** is a dark card in Light and Dark, with rounder corners (12px, was
8). The success and error icons are filled. The action ("Undo", "Try again")
is a grey pill button instead of blue link text. The toast is a little
taller (56px, was 48), so the close button has room.

These look different: every alert and toast, including Audit Logs' "This cost
was deleted", Add New User's temporary password note, and the Save, Upload
and Export toasts.
