---
bump: minor
---
### PasswordField, NewPasswordField and PasswordStrength

From the new design's Sign in, Reset password and Settings screens.

- `PasswordField` (and `PasswordInput` on its own): a password input with an eye button that shows and hides what was typed. It warns "Caps Lock is on" while it has focus, and takes TextField's `label`, `required`, `helper`, `error`, `action` and `valid`.
- `NewPasswordField`: the new-password pattern. The new password comes with a strength box, a confirm field says "Passwords match", and one eye button shows both. You decide and word the errors yourself.
- `PasswordStrength`: a five-part meter (Weak / Medium / Strong) and the rules checklist. The rules are 8 or more characters, plus 3 of lowercase, uppercase, number and special character.
- `checkPassword(value)`: runs the same rules, so a form can check before it sends.
