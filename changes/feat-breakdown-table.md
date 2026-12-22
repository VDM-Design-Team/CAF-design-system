---
bump: minor
---
### BreakdownTable: a cost's lines and their Total (December 2026)

From the Breakdown tab of Cost detail in the new CAF design.

- **BreakdownTable** (new) lists how a cost is split: each line with its cost center, its period and its amount, then the Total. Each line is a `BreakdownTableRow`.
- Narrower than 448px, each period moves under its line and the Period column goes, so the amounts stay in view on a phone.
- **TableList** has a `footer` for a last row such as a Total.

No existing screen looks different, in Light or Dark.
