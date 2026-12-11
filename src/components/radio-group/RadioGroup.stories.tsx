import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../button';
import { RadioGroup, type RadioGroupProps } from './RadioGroup';

/* Create Announcement's Target Audience (Patterns – Admin 05 and 14). */
const AUDIENCES = [
  { value: 'all', label: 'All' },
  { value: 'admin', label: 'Admin' },
  { value: 'user', label: 'User' },
];

const meta = {
  title: 'Components/RadioGroup',
  component: RadioGroup,
  parameters: {
    docs: {
      description: {
        component:
          'Built from the CAF Figma library, page **Selection Controls** (`Form / Radio Group`): a label over a row ' +
          'of Radio Options, with the Helper under them. `label` is Figma’s Label, `options` the Radio Options and ' +
          '`helper` Show Helper + Helper. The chosen option (each option’s Selected) is `value` + `onValueChange`, or ' +
          '`defaultValue`. Code adds `required` (_Form Label’s marker), `error` (the message in the Helper’s place) ' +
          'and `disabled`. It is a `<fieldset role="radiogroup">` of native radios that share `name`: the arrow keys ' +
          'move and choose, the group is one tab stop, and the chosen `value` is submitted under `name`.',
      },
    },
  },
  args: {
    label: 'Target Audience',
    options: AUDIENCES,
    helper: 'Who should see this announcement.',
    name: 'audience',
    onValueChange: fn(),
  },
  argTypes: {
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    helper: { control: 'text' },
    error: { control: 'text' },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A token's computed colour in the current theme. Measure before waitFor, never inside it:
   the probe is a DOM mutation, and waitFor reruns its callback on every mutation. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/* The stroke drawn inside the edge (Tailwind's inset-ring), as computed box-shadow text. */
const insetStroke = (colour: string, width: 1 | 6) => `${colour} 0px 0px 0px ${width}px inset`;

/** Uncontrolled, starting on All (Figma’s placement). The label names the group and the Helper describes it; a click chooses. */
export const Playground: Story = {
  args: { defaultValue: 'all' },
  play: async ({ args, canvas }) => {
    const group = canvas.getByRole('radiogroup', { name: 'Target Audience' });
    await expect(group).toHaveAccessibleDescription('Who should see this announcement.');
    await expect(canvas.getByRole('radio', { name: 'All' })).toBeChecked();
    await userEvent.click(canvas.getByText('Admin'));
    await expect(canvas.getByRole('radio', { name: 'Admin' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'All' })).not.toBeChecked();
    await expect(args.onValueChange).toHaveBeenCalledWith('admin');
  },
};

/** The keyboard is the browser’s: the group is one tab stop (the chosen radio), and ← → ↑ ↓ move, choose and wrap. */
/** Options with a description stack in a column, 12px apart, each line describing its radio. */
export const WithDescriptions: Story = {
  args: {
    label: 'Payment method',
    options: [
      { value: 'wire', label: 'Wire transfer', description: 'Paid to the IBAN on the invoice.' },
      { value: 'sepa', label: 'SEPA', description: 'For euro payments inside the SEPA area.' },
      { value: 'card', label: 'Credit card', description: 'Charged to the card on file.', disabled: true },
    ],
    defaultValue: 'wire',
  },
  play: async ({ canvas }) => {
    const [wire, sepa] = canvas.getAllByRole('radio');
    await expect(wire).toHaveAccessibleName('Wire transfer');
    await expect(wire).toHaveAccessibleDescription('Paid to the IBAN on the invoice.');
    const gap = sepa.closest('label')!.getBoundingClientRect().top - wire.closest('label')!.getBoundingClientRect().bottom;
    await expect(gap).toBe(12);
  },
};

export const Keyboard: Story = {
  args: { defaultValue: 'all' },
  render: (args) => (
    <div className="flex flex-col items-start gap-4">
      <Button variant="outlined">Before</Button>
      <RadioGroup {...args} />
      <Button variant="outlined">After</Button>
    </div>
  ),
  play: async ({ args, canvas }) => {
    const radio = (name: string) => canvas.getByRole('radio', { name });
    const focused = tokenColour('stroke-focused');
    await userEvent.click(canvas.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    await expect(radio('All')).toHaveFocus();
    await waitFor(() => {
      const style = getComputedStyle(radio('All'));
      expect(style.outlineStyle).toBe('solid');
      expect(style.outlineColor).toBe(focused);
    });
    await userEvent.keyboard('{ArrowRight}');
    await expect(radio('Admin')).toHaveFocus();
    await expect(radio('Admin')).toBeChecked();
    await expect(args.onValueChange).toHaveBeenLastCalledWith('admin');
    await userEvent.keyboard('{ArrowDown}');
    await expect(radio('User')).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radio('All')).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(radio('User')).toBeChecked();
    await userEvent.keyboard('{ArrowUp}');
    await expect(radio('Admin')).toBeChecked();
    // One tab stop: Tab leaves the group, Shift+Tab comes back to the chosen radio.
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect(radio('Admin')).toHaveFocus();
  },
};

function ControlledAudience(props: Partial<RadioGroupProps>) {
  const [audience, setAudience] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <RadioGroup
        label="Target Audience"
        options={AUDIENCES}
        value={audience}
        onValueChange={(value) => {
          props.onValueChange?.(value);
          setAudience(value);
        }}
      />
      <p className="text-body-sm-regular text-text-secondary" data-testid="audience">
        {audience ?? 'No audience chosen'}
      </p>
    </div>
  );
}

/** Controlled (`value` + `onValueChange`), starting with nothing chosen (`null`). */
export const Controlled: Story = {
  render: (args) => <ControlledAudience onValueChange={args.onValueChange} />,
  parameters: { controls: { disable: true } },
  play: async ({ args, canvas }) => {
    for (const radio of canvas.getAllByRole('radio')) await expect(radio).not.toBeChecked();
    await userEvent.click(canvas.getByRole('radio', { name: 'User' }));
    await expect(canvas.getByRole('radio', { name: 'User' })).toBeChecked();
    await expect(canvas.getByTestId('audience')).toHaveTextContent('user');
    await expect(args.onValueChange).toHaveBeenCalledWith('user');
  },
};

/** Error: the message in the Helper’s place; the group and its radios are `aria-invalid`. Required shows the marker. */
export const ErrorState: Story = {
  name: 'Error',
  args: { required: true, error: 'Choose who should see this announcement.' },
  play: async ({ canvas }) => {
    const group = canvas.getByRole('radiogroup', { name: 'Target Audience' });
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(group).toHaveAttribute('aria-required', 'true');
    await expect(group).toHaveAccessibleDescription('Choose who should see this announcement.');
    await expect(canvas.queryByText('Who should see this announcement.')).not.toBeInTheDocument();
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(radio).toBeRequired();
      await expect(radio).toHaveAttribute('aria-invalid', 'true');
    }
  },
};

/** Disabled: the fieldset disables every radio. One option can be disabled on its own too. */
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'all' },
  play: async ({ args, canvas }) => {
    for (const radio of canvas.getAllByRole('radio')) await expect(radio).toBeDisabled();
    await userEvent.click(canvas.getByText('User'));
    await expect(canvas.getByRole('radio', { name: 'All' })).toBeChecked();
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
};

export const DisabledOption: Story = {
  args: {
    defaultValue: 'all',
    options: [...AUDIENCES.slice(0, 2), { value: 'user', label: 'User', disabled: true }],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'User' })).toBeDisabled();
    // The arrow keys skip a disabled radio.
    await userEvent.click(canvas.getByRole('radio', { name: 'Admin' }));
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'All' })).toBeChecked();
  },
};

/* ── A real form ─────────────────────────────────────────────────────────── */

function AnnouncementForm() {
  const [submitted, setSubmitted] = useState<Record<string, FormDataEntryValue> | null>(null);
  return (
    <form
      className="flex flex-col items-start gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(Object.fromEntries(new FormData(event.currentTarget)));
      }}
    >
      <RadioGroup
        label="Target Audience"
        name="audience"
        options={AUDIENCES}
        required
        helper="Who should see this announcement."
      />
      <RadioGroup label="Priority" name="priority" options={['Normal', 'High']} defaultValue="Normal" disabled />
      <Button type="submit">Submit</Button>
      <output className="text-caption-md-regular text-text-secondary" data-testid="submitted">
        {submitted ? JSON.stringify(submitted) : 'Nothing submitted yet'}
      </output>
    </form>
  );
}

/**
 * The chosen `value` is submitted under `name`. A `required` group with nothing chosen stops the submit (the
 * browser’s own check, on the first radio), and a disabled group isn’t sent.
 */
export const SubmitsWithForm: Story = {
  render: () => <AnnouncementForm />,
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const submit = canvas.getByRole('button', { name: 'Submit' });
    const output = canvas.getByTestId('submitted');
    await userEvent.click(submit);
    await expect(output).toHaveTextContent('Nothing submitted yet');
    await expect(canvas.getByRole('radio', { name: 'All' })).toBeInvalid();
    await expect(canvas.getByRole('radio', { name: 'All' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.click(submit);
    await waitFor(() => expect(output).not.toHaveTextContent('Nothing submitted yet'));
    await expect(JSON.parse(output.textContent!)).toEqual({ audience: 'admin' });
  },
};

/* ── Every state, in Light and Dark ────────────────────────────────────────
   The group as Figma places it (Selected on All), then with Required, Error
   (Figma's State=Error) and code's Disabled. Hover is forced on Admin with
   storybook-addon-pseudo-states. */

const STATES = [
  { state: 'Default', props: {}, message: 'helper' },
  { state: 'No helper', props: { helper: undefined }, message: null },
  { state: 'Required', props: { required: true }, message: 'helper' },
  { state: 'Error', props: { required: true, error: 'Choose who should see this announcement.' }, message: 'error' },
  { state: 'Disabled', props: { disabled: true }, message: 'helper' },
] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-col gap-6">
      {STATES.map(({ state, props }) => (
        <RadioGroup
          key={state}
          label={`${state} group`}
          name={state}
          options={AUDIENCES}
          defaultValue="all"
          helper="Who should see this announcement."
          {...props}
          data-state={state}
        />
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: { rootSelector: 'body', hover: ['[data-state="Default"] input[value="admin"]'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced Hover on
  // STORY_RENDERED, which comes after play.
  afterEach: async ({ canvasElement }) => {
    const label = tokenColour('text-secondary');
    const marker = tokenColour('accent-critical-tonal-content-default');
    const option = tokenColour('text-primary');
    const helper = tokenColour('text-subtle');
    const errorText = tokenColour('accent-critical-tonal-content-default');
    const selected = insetStroke(tokenColour('action-primary-surface-default'), 6);
    const resting = insetStroke(tokenColour('stroke-field'), 1);
    const hover = insetStroke(tokenColour('stroke-focused'), 1);
    // Error: Radio's critical stroke on every unchecked radio (Radio Option Error=true).
    const invalid = insetStroke(tokenColour('accent-critical-outline-border-default'), 1);
    // Disabled: Radio's disabled stroke; the chosen one, surface.brand.medium (code's Disabled Selected).
    const restingDisabled = insetStroke(tokenColour('neutral-outline-border-disabled'), 1);
    const selectedDisabled = insetStroke(tokenColour('surface-brand-medium'), 6);
    await waitFor(
      () => {
        for (const { state, props, message } of STATES) {
          const group = canvasElement.querySelector<HTMLFieldSetElement>(`fieldset[data-state="${state}"]`)!;
          const legend = group.querySelector('legend')!;
          const row = legend.nextElementSibling!;
          const options = [...row.querySelectorAll('label')];
          const radios = [...row.querySelectorAll('input')];
          const note = group.querySelector('p');
          // Label: Body/sm-regular, text.secondary (the _Form Label look); the marker when Required.
          expect(getComputedStyle(legend).color).toBe(label);
          expect(getComputedStyle(legend).fontSize).toBe('14px');
          const star = legend.querySelector('[aria-hidden]');
          if ('required' in props) expect(getComputedStyle(star!).color).toBe(marker);
          else expect(star).toBeNull();
          // Label → options → Helper: 8px apart. Options: a row, 24px apart.
          expect(row.getBoundingClientRect().top - legend.getBoundingClientRect().bottom).toBe(8);
          for (let i = 1; i < options.length; i++)
            expect(options[i].getBoundingClientRect().left - options[i - 1].getBoundingClientRect().right).toBe(24);
          expect(options.map((o) => getComputedStyle(o).color)).toEqual(options.map(() => option));
          // The radios: All is Selected; Admin is Hover in the first group; Error and Disabled are Radio's.
          const rest = state === 'Disabled' ? restingDisabled : state === 'Error' ? invalid : resting;
          expect(getComputedStyle(radios[0]).boxShadow).toContain(state === 'Disabled' ? selectedDisabled : selected);
          expect(getComputedStyle(radios[1]).boxShadow).toContain(state === 'Default' ? hover : rest);
          expect(getComputedStyle(radios[2]).boxShadow).toContain(rest);
          for (const radio of radios) expect(getComputedStyle(radio.parentElement!).opacity).toBe('1');
          // The Helper (or the error in its place): Caption/md-regular, 8px under the options; text.subtle, or critical for the error.
          if (!message) {
            expect(note).toBeNull();
            continue;
          }
          expect(getComputedStyle(note!).color).toBe(message === 'error' ? errorText : helper);
          expect(getComputedStyle(note!).fontSize).toBe('12px');
          expect(note!.getBoundingClientRect().top - row.getBoundingClientRect().bottom).toBe(8);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/* ── Pills and cards (new design, Dec 2026) ──────────────────────────────── */

const METHODS = ['Wire transfer', 'YourSafe', 'SEPA', 'ACH', 'Credit card'];

/** `variant="pill"`: Create cost's payment method. Pills wrap in a row 8px apart; the keyboard is the same. */
export const Pills: Story = {
  args: { variant: 'pill', label: 'Payment method', options: METHODS, defaultValue: 'SEPA', helper: undefined, name: 'method' },
  play: async ({ args, canvas }) => {
    const group = canvas.getByRole('radiogroup', { name: 'Payment method' });
    const pills = [...group.querySelectorAll('label')];
    await expect(pills).toHaveLength(5);
    await expect(pills[1].getBoundingClientRect().left - pills[0].getBoundingClientRect().right).toBe(8);
    await userEvent.click(canvas.getByText('ACH'));
    await expect(canvas.getByRole('radio', { name: 'ACH' })).toBeChecked();
    await expect(args.onValueChange).toHaveBeenCalledWith('ACH');
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'Credit card' })).toBeChecked();
  },
};

const REASONS = [
  { value: 'missing', label: 'Payment hasn’t arrived', description: 'It shows as paid, but the money isn’t in your account.' },
  { value: 'amount', label: 'Paid the wrong amount', description: 'You received more or less than the invoice.' },
  { value: 'declined', label: 'Cost wasn’t approved', description: 'You think it was declined by mistake.' },
  {
    value: 'details',
    label: 'Payment details are wrong',
    description: 'The bank account or name we use is out of date.',
    badge: 'Suggested',
  },
  { value: 'other', label: 'Something else', description: 'Anything else about this cost.' },
];

/**
 * `variant="card"`: a partner's "What’s wrong?". Two columns once the group is 512px wide, one below, 12px apart.
 * With `error`, every card takes the critical stroke until one is chosen.
 */
export const Cards: Story = {
  args: {
    variant: 'card',
    label: 'What’s wrong?',
    options: REASONS,
    helper: undefined,
    required: true,
    error: 'Choose what’s wrong.',
    name: 'reason',
  },
  render: (args) => (
    <div className="flex flex-col gap-8">
      <div className="max-w-2xl" data-testid="wide">
        <RadioGroup {...args} />
      </div>
      <div className="max-w-xs" data-testid="narrow">
        <RadioGroup {...args} name="reason-narrow" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const rows = (id: string) => {
      const cards = [...canvas.getByTestId(id).querySelectorAll('label')];
      return new Set(cards.map((card) => Math.round(card.getBoundingClientRect().left))).size;
    };
    await expect(rows('wide')).toBe(2);
    await expect(rows('narrow')).toBe(1);
    const [first, second] = [...canvas.getByTestId('wide').querySelectorAll('label')];
    await expect(second.getBoundingClientRect().left - first.getBoundingClientRect().right).toBe(12);
    const radio = canvas.getAllByRole('radio', { name: 'Payment details are wrong' })[0];
    await expect(radio).toHaveAttribute('aria-invalid', 'true');
    await expect(radio).toHaveAccessibleDescription('The bank account or name we use is out of date. Suggested');
    await userEvent.click(radio);
    await expect(radio).toBeChecked();
  },
};
