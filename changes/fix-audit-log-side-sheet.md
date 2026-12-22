---
bump: minor
---

### Audit log in a side sheet; Close lines up with the title (December 2026)

- **SideSheet** has `actions`: icon buttons in the header before Close, as ModalDialog's.
- **ModalDialog and SideSheet**: Close, and any `actions`, are centred on the title's first line. They sat 5px too low. A one-line header is as high as before (77px).
- The **audit log** pattern is a Timeline in a small SideSheet, as in the new CAF design. It was a table in a large ModalDialog. A pattern, so nothing exported changes.
