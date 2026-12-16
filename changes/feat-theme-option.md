---
bump: minor
---

### Theme options (December 2026)

New `ThemeOptions`: the theme picker from the new CAF design's Settings › Appearance. It shows three radio cards (Light, Dark, System), each with a small picture of the app in that theme, a name and a hint. It's controlled (`value`, `onValueChange`) and leaves switching the theme to the app. A picked card gets a 2px brand border and a check badge. The cards wrap one under the other on a phone. `ThemeOption` is one card.
