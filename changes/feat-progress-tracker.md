---
bump: minor
---
### ProgressTracker: where something is in a fixed series of steps

New `ProgressTracker`, from the new design's partner portal cost page ("Where it is": Submitted → Approved → Paid). Each step has a round marker, a title, an optional note and a `state`:
- `done`: a brand fill with a check;
- `current`: a brand ring and halo around the number;
- `waiting`: the warning colours;
- `stopped`: a critical fill with a ×;
- `todo`: a plain ring.

The steps sit in a row joined by lines, brand-coloured after a done step. In a container narrower than 576px they stack, and `orientation` fixes either layout. It's an ordered list: the step where things are is `aria-current="step"`, and each step's state is read before its title.
