---
bump: minor
---

### AI pre-fill (December 2026)

New `AiPrefillBanner` and `AiBadge`, from Create cost in the new CAF design, where AI reads a dropped invoice and fills in the form. The banner has three `status` values. `reading` shows a spinner and "Reading invoice with AI…". `prefilled` shows "Pre-filled N fields from <file>", says they're marked AI, and has a Dismiss button. `failed` is a Warning Alert with Try again and Use another file. Reading and pre-filled share one `role="status"` box, so a screen reader announces the change. `AiBadge` is the small "AI" mark after a field's label, and screen readers hear "filled in by AI". **TextInput** (and so TextField) gets an `ai` prop that gives the field a brand edge and tint; Focus and Error still show over it. For other field-shaped controls, use `aiFieldClasses`.

**Token:** in Dark, `stroke.brand.medium` is now caf-blue-300 (was caf-blue-500), so an AI field's edge shows against the card (5.33:1, was 2.15:1). FilterChip's selected edge, the token's other use, gets lighter in Dark too (was 2.15:1). Light is unchanged.
