import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '../button';
import { RadioGroup } from '../radio-group';
import { TextField } from '../text-field';
import { ErrorSummary } from './ErrorSummary';

const meta = {
  title: 'Components/ErrorSummary',
  component: ErrorSummary,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, **Alerts, summaries and toasts**, `.esum`): the box at the top of a long ' +
          'form that lists what to fix after a submit. `errors` is one `{ fieldId, message }` per problem; each item ' +
          'is a button that focuses its field (or a fieldset’s first control) and scrolls it into view. `title` ' +
          'defaults to “Fix N things”; say what the form does. It takes focus when it appears (`autoFocus`, default ' +
          'true) and is `role="alert"`. With no errors it renders nothing. Use it on forms with 4 or more fields; the ' +
          'fields keep their own messages.',
      },
    },
  },
  args: {
    title: 'Fix 2 things to send your dispute',
    errors: [
      { fieldId: 'es-note', message: 'Describe the problem' },
      { fieldId: 'es-amount', message: 'Check the amount you received' },
    ],
    autoFocus: false,
    onSelect: fn(),
  },
  decorators: [(Story) => <div className="max-w-xl">{Story()}</div>],
} satisfies Meta<typeof ErrorSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A token's computed colour in the current theme. Measure before waitFor, never inside it. */
function tokenColour(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(--color-${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** Each item focuses its field. The title names the alert. */
export const Playground: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      <ErrorSummary {...args} />
      <TextField id="es-note" label="Describe the problem" error="Describe the problem." />
      <TextField
        id="es-amount"
        label="Amount you received"
        defaultValue="1,450.00"
        error="Check the amount you received."
      />
    </div>
  ),
  play: async ({ args, canvas }) => {
    const summary = canvas.getByRole('alert', { name: 'Fix 2 things to send your dispute' });
    await expect(summary).toHaveAttribute('tabindex', '-1');
    await userEvent.click(canvas.getByRole('button', { name: 'Check the amount you received' }));
    await expect(canvas.getByLabelText('Amount you received')).toHaveFocus();
    await expect(args.onSelect).toHaveBeenCalledWith('es-amount');
    await userEvent.click(canvas.getByRole('button', { name: 'Describe the problem' }));
    await expect(canvas.getByLabelText('Describe the problem')).toHaveFocus();
  },
};

/** Without a `title`, the heading counts the problems: “Fix 1 thing”. */
export const DefaultTitle: Story = {
  args: { title: undefined, errors: [{ fieldId: 'es-name', message: 'Enter the partner’s name' }] },
  render: (args) => (
    <div className="flex flex-col gap-6">
      <ErrorSummary {...args} />
      <TextField id="es-name" label="Partner name" error="Enter the partner’s name." />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert', { name: 'Fix 1 thing' })).toBeInTheDocument();
  },
};

/** With no errors, nothing renders. */
export const NoErrors: Story = {
  args: { errors: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

/* ── A real form ─────────────────────────────────────────────────────────── */

const REASONS = [
  { value: 'missing', label: 'Payment hasn’t arrived' },
  { value: 'amount', label: 'Paid the wrong amount' },
  { value: 'other', label: 'Something else' },
];

function DisputeForm() {
  const [values, setValues] = useState({ partner: '', reason: null as string | null, amount: '', note: '' });
  const [tried, setTried] = useState(0);
  const problems = [
    !values.partner.trim() && { fieldId: 'df-partner', message: 'Enter the partner’s name' },
    !values.reason && { fieldId: 'df-reason', message: 'Choose what’s wrong' },
    !values.amount.trim() && { fieldId: 'df-amount', message: 'Enter the amount you received' },
    !values.note.trim() && { fieldId: 'df-note', message: 'Describe the problem' },
  ].filter((p): p is { fieldId: string; message: string } => Boolean(p));
  const shown = tried > 0 ? problems : [];
  const errorFor = (id: string) => shown.find((p) => p.fieldId === id)?.message;
  const [sent, setSent] = useState(false);
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setTried((n) => n + 1);
        setSent(problems.length === 0);
      }}
    >
      {/* A new key on each failed submit moves focus back to the summary. */}
      <ErrorSummary
        key={tried}
        title={`Fix ${problems.length} ${problems.length === 1 ? 'thing' : 'things'} to send your dispute`}
        errors={shown}
      />
      <TextField
        id="df-partner"
        label="Partner name"
        value={values.partner}
        onChange={(e) => setValues({ ...values, partner: e.target.value })}
        error={errorFor('df-partner')}
      />
      <RadioGroup
        id="df-reason"
        label="What’s wrong?"
        options={REASONS}
        value={values.reason}
        onValueChange={(reason) => setValues({ ...values, reason })}
        error={errorFor('df-reason')}
      />
      <TextField
        id="df-amount"
        label="Amount you received"
        value={values.amount}
        onChange={(e) => setValues({ ...values, amount: e.target.value })}
        error={errorFor('df-amount')}
      />
      <TextField
        id="df-note"
        label="Describe the problem"
        value={values.note}
        onChange={(e) => setValues({ ...values, note: e.target.value })}
        error={errorFor('df-note')}
      />
      <div>
        <Button type="submit">Send dispute</Button>
      </div>
      {sent && <p className="text-body-sm-regular text-text-primary">Dispute sent.</p>}
    </form>
  );
}

/**
 * Submit with empty fields: the summary appears and takes focus, and Tab goes to its first item. An item on a
 * radio group focuses the group’s first radio. Fixed fields drop off the list on the next submit.
 */
export const InAForm: Story = {
  render: () => <DisputeForm />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('alert')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Send dispute' }));
    const summary = await canvas.findByRole('alert', { name: 'Fix 4 things to send your dispute' });
    await waitFor(() => expect(summary).toHaveFocus());
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Enter the partner’s name' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Choose what’s wrong' }));
    await expect(canvas.getByRole('radio', { name: 'Payment hasn’t arrived' })).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(canvas.getByRole('button', { name: 'Describe the problem' }));
    await userEvent.type(canvas.getByLabelText('Describe the problem'), 'It never arrived.');
    await userEvent.click(canvas.getByRole('button', { name: 'Send dispute' }));
    const again = await canvas.findByRole('alert', { name: 'Fix 2 things to send your dispute' });
    await waitFor(() => expect(again).toHaveFocus());
    await expect(again.querySelectorAll('li')).toHaveLength(2);
  },
};

function TwoOnOneFieldDemo() {
  const [errors, setErrors] = useState([
    { fieldId: 'es-start', message: 'Enter a start date' },
    { fieldId: 'es-start', message: 'Make the start date today or later' },
  ]);
  return (
    <div className="flex flex-col items-start gap-4">
      <ErrorSummary errors={errors} autoFocus={false} />
      <Button
        variant="outlined"
        onClick={() => setErrors([{ fieldId: 'es-partner', message: 'Enter the partner’s name' }, ...errors])}
      >
        Add a problem above
      </Button>
    </div>
  );
}

/** A field can have two problems: each is its own item, and the list stays right when it changes. */
export const TwoOnOneField: Story = {
  render: () => <TwoOnOneFieldDemo />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas }) => {
    const items = () => canvas.getAllByRole('listitem').map((item) => item.textContent);
    await expect(items()).toEqual(['Enter a start date', 'Make the start date today or later']);
    await userEvent.click(canvas.getByRole('button', { name: 'Add a problem above' }));
    await expect(canvas.getByRole('alert', { name: 'Fix 3 things' })).toBeInTheDocument();
    await expect(items()).toEqual([
      'Enter the partner’s name',
      'Enter a start date',
      'Make the start date today or later',
    ]);
  },
};

/* ── Every state, in Light and Dark ───────────────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: (args) => (
    <div className="flex flex-col gap-6">
      <ErrorSummary {...args} data-state="Default" />
      <ErrorSummary {...args} data-state="Item hover" />
      <ErrorSummary {...args} data-state="Focus" />
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-state="Item hover"] li:first-child button'],
      focusVisible: ['[data-state="Focus"]'],
    },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const surface = tokenColour('accent-critical-tonal-surface-default');
    const stroke = tokenColour('accent-critical-outline-border-default');
    const critical = tokenColour('accent-critical-tonal-content-default');
    const primary = tokenColour('text-primary');
    const focused = tokenColour('stroke-focused');
    await waitFor(
      () => {
        for (const state of ['Default', 'Item hover', 'Focus']) {
          const box = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const style = getComputedStyle(box);
          const [icon, text] = [...box.children] as HTMLElement[];
          const title = text.querySelector('p')!;
          const [first, second] = [...text.querySelectorAll('button')];
          expect(style.backgroundColor).toBe(surface);
          expect(style.boxShadow).toContain(`${stroke} 0px 0px 0px 1px inset`);
          expect(style.borderRadius).toBe('12px');
          expect(style.paddingTop).toBe('16px');
          // The 20px icon, 12px before the text; the title critical, Body/md-bold; the list 6px under it.
          expect(icon.getBoundingClientRect().width).toBe(20);
          // The icon is centred on the title's first line.
          expect(icon.getBoundingClientRect().top + 10).toBe(title.getBoundingClientRect().top + 12);
          expect(getComputedStyle(icon).color).toBe(critical);
          expect(text.getBoundingClientRect().left - icon.getBoundingClientRect().right).toBe(12);
          expect([
            getComputedStyle(title).color,
            getComputedStyle(title).fontSize,
            getComputedStyle(title).fontWeight,
          ]).toEqual([critical, '16px', '700']);
          expect(text.querySelector('ul')!.getBoundingClientRect().top - title.getBoundingClientRect().bottom).toBe(6);
          // Items: Body/sm-regular, underlined, text.primary; critical on hover.
          expect(getComputedStyle(first).color).toBe(state === 'Item hover' ? critical : primary);
          expect(getComputedStyle(second).color).toBe(primary);
          expect(getComputedStyle(second).textDecorationLine).toBe('underline');
          expect(getComputedStyle(second).fontSize).toBe('14px');
          // Keyboard focus on the box: the 2px stroke.focused ring, 2px out.
          if (state === 'Focus') {
            expect([style.outlineStyle, style.outlineColor, style.outlineWidth]).toEqual(['solid', focused, '2px']);
          } else expect(style.outlineStyle).toBe('none');
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
