---
bump: minor
---
### Dialogs and confirmations from the new CAF design (December 2026)

**ModalDialog** has rounder corners (16px, was 12) and a deeper shadow
(Elevation 5, was 4). Its title is bigger and bolder (20px bold, was 18px
semibold), the body has 20px above and below (was 24), and the footer's
buttons are 8px apart (was 12). SideSheet shares the header and footer, so
its title and buttons change the same way.

**ModalConfirm** takes the same corners, shadow and title. The message is in
`text.subtle`, and the buttons sit 24px under the text, 8px apart. New:
- `busy` (and `busyLabel`): the confirming button shows a spinner while the
  action runs and ignores a second click.
- `error`: when the action fails, say what failed ("We couldn't delete cost
  #6841"). An error Alert shows under the message with `errorMessage`
  (default "Nothing changed. Check your connection, then try again."), and
  the confirming button reads `retryLabel` ("Try again").

**The scrim** behind dialogs, side sheets and the mobile menu is dark in
Light too: `surface.overlay` is slate-950 at 45% (was a light slate-200
wash). Dark doesn't change.

These look different, in Light and Dark: every dialog (Add cost center, Add
user, Create announcement, Cost breakdown, Audit logs, Export details,
Changelog, Payment schedules), every confirmation (Approve, Reject, Stop,
Delete), and the Edit recurring cost side sheet.
