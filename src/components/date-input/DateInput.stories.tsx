import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../button";
import { DateInput, type DateInputProps } from "./DateInput";

/* Today pinned, as in the Calendar stories: Thursday 24 September 2026. */
const SEP_24 = new Date(2026, 8, 24);

const meta = {
  title: "Components/DateInput",
  component: DateInput,
  parameters: {
    // Storybook's date control sends a number; `today` is pinned for stable snapshots.
    controls: { exclude: ["today"] },
    docs: {
      description: {
        component:
          "The field for one date, restyled to the new CAF design (Dec 2026): a button with the calendar icon and " +
          "the date written out (“Sep 21, 2026”), or `placeholder` (“Select date”) while there is none. It opens " +
          "the Calendar under it, with Today and Clear (optional fields) in the footer and an optional `hint`. " +
          "`min` / `max` (`yyyy-mm-dd`) make days outside them unavailable: “can’t be in the future” is " +
          "`max` = today. The value is `yyyy-mm-dd`, in (`value`, `defaultValue`) and out (`onValueChange`, the " +
          "form’s `name`). Enter, Space, ↓ or ↑ open it with focus on the date (else today); Escape closes it. " +
          'It is a `<button role="combobox">`. Breaking since the restyle: the date is picked, not typed, and the ref ' +
          "is the `<button>`.",
      },
    },
  },
  args: {
    "aria-label": "Starts At",
    today: SEP_24,
    onValueChange: fn(),
    onOpenChange: fn(),
  },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    min: { control: "text" },
    max: { control: "text" },
    open: { control: "boolean" },
    disabled: { control: "boolean" },
    "aria-invalid": { control: "boolean" },
  },
  decorators: [
    (Story) => (
      // Room under the field for the calendar.
      <div className="w-80 pb-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DateInput>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;
const day = (canvas: Canvas, name: string) =>
  canvas.getByRole("button", { name });
const field = (canvas: Canvas) =>
  canvas.getByRole("combobox", { name: /^Starts At/ });

/* A token's computed colour in the current theme. Measure before waitFor, never inside it:
   the probe is a DOM mutation, and waitFor reruns its callback on every mutation. */
function tokenColour(token: string) {
  const probe = document.createElement("span");
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/* The stroke drawn inside the edge (Tailwind's inset-ring), as computed box-shadow text. */
const insetStroke = (colour: string, width: 1 | 2) =>
  `${colour} 0px 0px 0px ${width}px inset`;

/* A date input with what it holds read back under it, and a button after it for Tab. */
function Example(props: Partial<DateInputProps>) {
  const [stored, setStored] = useState<string | null>(
    props.defaultValue ?? null,
  );
  return (
    <div className="flex flex-col items-start gap-3">
      <DateInput
        aria-label="Starts At"
        today={SEP_24}
        {...props}
        onValueChange={(value) => {
          props.onValueChange?.(value);
          setStored(value);
        }}
      />
      <p role="status" className="text-body-sm-regular text-text-secondary">
        Stored: {stored === null ? "none" : JSON.stringify(stored)}
      </p>
      <Button variant="outlined">Next</Button>
    </div>
  );
}

/**
 * A click opens the calendar on today (nothing is chosen yet), with focus on
 * it. Choosing a day writes it out ("Sep 21, 2026"), closes the calendar and
 * puts focus back on the field. The field's name carries the date.
 */
export const Playground: Story = {
  render: (args) => <Example {...args} />,
  play: async ({ args, canvas }) => {
    const button = field(canvas);
    await expect(button).toHaveAccessibleName("Starts At Select date");
    await expect(button).toHaveAttribute("aria-haspopup", "dialog");
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(button);
    const dialog = canvas.getByRole("dialog", { name: "Starts At" });
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(button).toHaveAttribute("aria-controls", dialog.id);
    await waitFor(() =>
      expect(day(canvas, "Thursday 24 September 2026")).toHaveFocus(),
    );

    await userEvent.click(day(canvas, "Monday 21 September 2026"));
    await expect(args.onValueChange).toHaveBeenLastCalledWith("2026-09-21");
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
    await expect(button).toHaveFocus();
    await expect(button).toHaveTextContent("Sep 21, 2026");
    await expect(button).toHaveAccessibleName("Starts At Sep 21, 2026");
    await expect(canvas.getByRole("status")).toHaveTextContent(
      'Stored: "2026-09-21"',
    );

    // Opening again lands on the date. A click on the field closes it.
    await userEvent.click(button);
    await waitFor(() =>
      expect(day(canvas, "Monday 21 September 2026")).toHaveFocus(),
    );
    await userEvent.click(button);
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};

/**
 * From the keyboard: ↓ opens the calendar on today; the arrows move; Enter
 * chooses. Escape closes without choosing, and focus comes back. Enter and
 * Space on the field open it too (it's a button).
 */
export const Keyboard: Story = {
  render: (args) => <Example {...args} />,
  play: async ({ args, canvas }) => {
    const button = field(canvas);
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(day(canvas, "Thursday 24 September 2026")).toHaveFocus(),
    );
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{Enter}");
    await expect(args.onValueChange).toHaveBeenLastCalledWith("2026-09-22");
    await expect(button).toHaveFocus();
    await expect(button).toHaveTextContent("Sep 22, 2026");

    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(day(canvas, "Tuesday 22 September 2026")).toHaveFocus(),
    );
    await userEvent.keyboard("{ArrowRight}{Escape}");
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
    await expect(button).toHaveFocus();
    await expect(args.onValueChange).toHaveBeenCalledTimes(1);

    await userEvent.keyboard("[Space]");
    await waitFor(() =>
      expect(day(canvas, "Tuesday 22 September 2026")).toHaveFocus(),
    );
    await userEvent.keyboard("{Escape}");
  },
};

/**
 * The footer: Today picks today; Clear (an optional field with a date)
 * empties it, and the placeholder comes back. Both close the calendar.
 */
export const TodayAndClear: Story = {
  args: { defaultValue: "2026-09-02" },
  render: (args) => <Example {...args} />,
  play: async ({ args, canvas }) => {
    const button = field(canvas);
    await expect(button).toHaveTextContent("Sep 2, 2026");
    await userEvent.click(button);
    await userEvent.click(canvas.getByRole("button", { name: "Today" }));
    await expect(args.onValueChange).toHaveBeenLastCalledWith("2026-09-24");
    await expect(button).toHaveTextContent("Sep 24, 2026");
    await expect(button).toHaveFocus();

    await userEvent.click(button);
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(args.onValueChange).toHaveBeenLastCalledWith("");
    await expect(button).toHaveTextContent("Select date");
    await expect(canvas.getByRole("status")).toHaveTextContent('Stored: ""');

    // Nothing to clear: no Clear.
    await userEvent.click(button);
    await expect(
      canvas.queryByRole("button", { name: "Clear" }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
  },
};

/** A required field has no Clear: only Today. */
export const Required: Story = {
  args: { defaultValue: "2026-09-02", required: true, defaultOpen: true },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveAttribute("aria-required", "true");
    await expect(canvas.getByRole("button", { name: "Today" })).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Clear" }),
    ).not.toBeInTheDocument();
  },
};

/**
 * “Can’t be in the future”: `max` is today, with the `hint` in the footer.
 * Later days are unavailable. With `min` after today, Today is disabled too.
 */
export const CantBeInTheFuture: Story = {
  args: {
    max: "2026-09-24",
    hint: "Can’t be in the future",
    defaultOpen: true,
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText("Can’t be in the future")).toBeVisible();
    const tomorrow = day(canvas, "Friday 25 September 2026");
    await expect(tomorrow).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(tomorrow);
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await expect(canvas.getByRole("button", { name: "Today" })).toBeEnabled();
  },
};

export const TodayOutsideMin: Story = {
  args: { min: "2026-10-01", defaultOpen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Today" })).toBeDisabled();
  },
};

/** Controlled: `value` from outside shows as it is; the user's pick goes to `onValueChange`. */
export const Controlled: Story = {
  render: function Render(args) {
    const [value, setValue] = useState<string | null>("2026-09-01");
    return (
      <div className="flex flex-col items-start gap-3">
        <DateInput
          {...args}
          value={value}
          onValueChange={(next) => {
            args.onValueChange?.(next);
            setValue(next || null);
          }}
        />
        <Button variant="outlined" onClick={() => setValue("2026-11-30")}>
          Set Nov 30
        </Button>
      </div>
    );
  },
  play: async ({ args, canvas }) => {
    const button = field(canvas);
    await expect(button).toHaveTextContent("Sep 1, 2026");
    await userEvent.click(canvas.getByRole("button", { name: "Set Nov 30" }));
    await expect(button).toHaveTextContent("Nov 30, 2026");
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await userEvent.click(button);
    await userEvent.click(day(canvas, "Monday 2 November 2026"));
    await expect(args.onValueChange).toHaveBeenLastCalledWith("2026-11-02");
    await expect(button).toHaveTextContent("Nov 2, 2026");
  },
};

/** A `value` that isn't a real `yyyy-mm-dd` date shows as none. */
export const InvalidValue: Story = {
  args: { value: "2026-02-30" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveTextContent("Select date");
  },
};

/** Disabled: no calendar, and a form gets nothing. */
export const Disabled: Story = {
  args: { defaultValue: "2026-09-01", disabled: true, name: "startsAt" },
  play: async ({ args, canvas, canvasElement }) => {
    const button = field(canvas);
    await expect(button).toBeDisabled();
    await userEvent.click(button, { pointerEventsCheck: 0 });
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
    await expect(args.onOpenChange).not.toHaveBeenCalled();
    await expect(
      canvasElement.querySelector('input[type="hidden"]'),
    ).toBeDisabled();
  },
};

/** With a `name`, a form submits the date as `yyyy-mm-dd` ("" for none). */
export const SubmitsWithForm: Story = {
  render: function Render(args) {
    const [submitted, setSubmitted] = useState<string | null>(null);
    return (
      <form
        className="flex flex-col items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(
            String(new FormData(event.currentTarget).get("startsAt")),
          );
        }}
      >
        <DateInput {...args} name="startsAt" />
        <Button type="submit">Save</Button>
        <p role="status">
          {submitted === null ? "" : `Submitted: ${JSON.stringify(submitted)}`}
        </p>
      </form>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("status")).toHaveTextContent('Submitted: ""');
    await userEvent.click(field(canvas));
    await userEvent.click(day(canvas, "Tuesday 8 September 2026"));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("status")).toHaveTextContent(
      'Submitted: "2026-09-08"',
    );
  },
};

/* ── Every state, in Light and Dark ──────────────────────────────────────
   Each field checked against its tokens: the fill, the ring (colour and
   width), the text and icon colours. Hover and Focus are forced with the
   pseudo-states addon and checked in afterEach. */

const STATES = [
  {
    state: "Default",
    props: {},
    ring: ["stroke-field", 1],
    text: "text-subtle",
    fill: "surface-elevated-secondary",
  },
  {
    state: "Filled",
    props: { defaultValue: "2026-11-23" },
    ring: ["stroke-field", 1],
    text: "text-primary",
    fill: "surface-elevated-secondary",
  },
  {
    state: "Hover",
    props: { defaultValue: "2026-11-23", "data-pseudo": "hover" },
    ring: ["stroke-strong", 1],
    text: "text-primary",
    fill: "surface-elevated-secondary",
  },
  {
    state: "Focus",
    props: { defaultValue: "2026-11-23", "data-pseudo": "focus" },
    ring: ["stroke-focused", 2],
    text: "text-primary",
    fill: "surface-elevated-secondary",
  },
  {
    state: "Error",
    props: { defaultValue: "2026-11-23", "aria-invalid": true },
    ring: ["accent-critical-outline-border-default", 2],
    text: "text-primary",
    fill: "surface-elevated-secondary",
  },
  {
    state: "Disabled",
    props: { defaultValue: "2026-11-23", disabled: true },
    ring: ["neutral-outline-border-disabled", 1],
    text: "text-disabled",
    fill: "neutral-tonal-surface-disabled",
  },
] as const;

const grid = (theme: "light" | "dark"): Story => ({
  name: `States — ${theme === "light" ? "Light" : "Dark"}`,
  render: () => (
    <div className="flex w-fit flex-col gap-4 rounded-12 bg-surface-elevated p-4">
      {STATES.map(({ state, props }) => (
        <div
          key={state}
          className="flex w-64 flex-col gap-2"
          data-state={state}
        >
          <span className="text-caption-md-medium text-text-secondary">
            {state}
          </span>
          <DateInput aria-label={state} today={SEP_24} {...props} />
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: "body",
      hover: ['[data-pseudo="hover"]'],
      focusVisible: ['[data-pseudo="focus"]'],
    },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === "dark" ? ["!autodocs"] : [],
  afterEach: async ({ canvasElement }) => {
    const want = STATES.map(({ state, ring, text, fill }) => ({
      state,
      ring: insetStroke(tokenColour(ring[0]), ring[1]),
      text: tokenColour(text),
      fill: tokenColour(fill),
      icon: tokenColour(state === "Disabled" ? "text-disabled" : "text-subtle"),
    }));
    await waitFor(
      () => {
        for (const { state, ring, text, fill, icon } of want) {
          const cell = canvasElement.querySelector<HTMLElement>(
            `[data-state="${state}"]`,
          )!;
          const button = cell.querySelector<HTMLElement>("button")!;
          const style = getComputedStyle(button);
          expect(style.boxShadow).toContain(ring);
          expect(style.backgroundColor).toBe(fill);
          expect(style.borderRadius).toBe("8px");
          expect(button.getBoundingClientRect().height).toBe(40);
          expect(getComputedStyle(button.querySelector("span")!).color).toBe(
            text,
          );
          expect(getComputedStyle(button.querySelector("svg")!).color).toBe(
            icon,
          );
        }
        // The addon applies the forced Hover and Focus a moment after the story renders.
      },
      { timeout: 3000 },
    );
    const filled = canvasElement.querySelector('[data-state="Filled"] button')!;
    await expect(filled).toHaveTextContent("Nov 23, 2026");
    await expect(getComputedStyle(filled).fontVariantNumeric).toBe(
      "tabular-nums",
    );
  },
});

export const StatesLight = grid("light");
export const StatesDark = grid("dark");

/* ── Open, in Light and Dark: the calendar under the field ─────────────── */

const open = (theme: "light" | "dark"): Story => ({
  name: `Open — ${theme === "light" ? "Light" : "Dark"}`,
  args: {
    defaultValue: "2026-09-19",
    defaultOpen: true,
    max: "2026-09-24",
    hint: "Can’t be in the future",
  },
  globals: { theme },
  parameters: { controls: { disable: true } },
  tags: theme === "dark" ? ["!autodocs"] : [],
  play: async ({ canvas }) => {
    const want = {
      ring: insetStroke(tokenColour("stroke-focused"), 2),
      brand: tokenColour("action-secondary-content-default"),
      subtle: tokenColour("text-subtle"),
    };
    const button = field(canvas);
    const dialog = canvas.getByRole("dialog", { name: "Starts At" });
    const panel = dialog.querySelector<HTMLElement>('[role="group"]')!;
    const today = canvas.getByRole("button", { name: "Today" });
    const clear = canvas.getByRole("button", { name: "Clear" });
    await waitFor(() => {
      expect(getComputedStyle(button).boxShadow).toContain(want.ring);
      for (const link of [today, clear]) {
        expect(getComputedStyle(link).color).toBe(want.brand);
        expect(getComputedStyle(link).fontWeight).toBe("700");
        expect(link.getBoundingClientRect().height).toBe(32);
      }
      expect(
        getComputedStyle(canvas.getByText("Can’t be in the future")).color,
      ).toBe(want.subtle);
    });
    // 304 wide, 4 under the field, flush left; defaultOpen doesn't take focus.
    const p = panel.getBoundingClientRect();
    const f = button.getBoundingClientRect();
    await expect(p.width).toBe(304);
    await expect(Math.abs(p.top - f.bottom - 4)).toBeLessThan(0.6);
    await expect(Math.abs(p.left - f.left)).toBeLessThan(0.6);
    await expect(button).not.toHaveFocus();
    await expect(
      day(canvas, "Saturday 19 September 2026").closest('[role="gridcell"]'),
    ).toHaveAttribute("aria-selected", "true");
  },
});

export const OpenLight = open("light");
export const OpenDark = open("dark");
