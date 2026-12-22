import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Alert } from '../alert';
import { AttachmentPill } from '../attachment-pill';
import { Button } from '../button';
import { CheckboxField } from '../checkbox-field';
import { Icon } from '../icon';
import { Composer, type ComposerMode } from './Composer';

const meta = {
  title: 'Components/Composer',
  component: Composer,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design: the reply box under the Conversation on the dispute detail page. A Reply / ' +
          'Internal note switch, the text, files picked but not sent (`attachments`), options (`children`), and a ' +
          'bar with Attach, a `hint` and Send. `note` mode tints the box; `error` and `alert` cover the empty ' +
          'message and a failed send.',
      },
    },
  },
  args: { label: 'Reply to Brightdesk Studio' },
  decorators: [
    (Story) => (
      <div className="w-2xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Composer>;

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

/* The dispute page's composer: the switch changes the label, Send checks for text, files can be removed. */
function DisputeComposer({ onSend, failFirst = false }: { onSend: (text: string) => void; failFirst?: boolean }) {
  const [mode, setMode] = React.useState<ComposerMode>('reply');
  const [text, setText] = React.useState('');
  const [files, setFiles] = React.useState<File[]>([]);
  const [tried, setTried] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [attempts, setAttempts] = React.useState(0);
  const note = mode === 'note';
  const empty = !text.trim();
  const send = () => {
    setTried(true);
    if (empty) return;
    if (failFirst && attempts === 0) {
      setAttempts(1);
      setFailed(true);
      return;
    }
    setFailed(false);
    onSend(text);
    setText('');
    setFiles([]);
    setTried(false);
  };
  return (
    <Composer
      heading={note ? 'Internal note' : 'Reply'}
      label={note ? 'Internal note' : 'Reply to Brightdesk Studio'}
      placeholder={note ? 'Only your team sees this' : 'Write to Brightdesk Studio'}
      mode={mode}
      onModeChange={setMode}
      value={text}
      onValueChange={setText}
      error={tried && empty ? (note ? 'Write the note first.' : 'Write a message first.') : undefined}
      alert={
        failed ? (
          <Alert
            type="error"
            title={note ? 'Couldn’t add the note' : 'Couldn’t send the reply'}
            message="We lost the connection. Your text and files are still here."
            actions={
              <Button size="small" leftIcon={<Icon name="retry" size={16} />} onClick={send}>
                Try again
              </Button>
            }
          />
        ) : undefined
      }
      attachments={files.map((file) => (
        <AttachmentPill
          key={file.name}
          fileName={file.name}
          onRemove={() => setFiles(files.filter((f) => f !== file))}
        />
      ))}
      onFilesSelected={(picked) => setFiles([...files, ...picked])}
      hint={note ? 'Only your team sees notes.' : 'Brightdesk Studio gets an email.'}
      onSend={send}
    >
      {!note && (
        <CheckboxField
          label="Ask Brightdesk Studio for information"
          description="Status changes to Waiting on partner until they reply."
        />
      )}
    </Composer>
  );
}

/** Write, attach, switch to a note, send; an empty Send shows the error. */
export const Playground: Story = {
  args: { onSend: fn() },
  render: (args) => <DisputeComposer onSend={args.onSend as (text: string) => void} />,
  play: async ({ canvas, canvasElement, args }) => {
    const region = canvas.getByRole('region', { name: 'Reply' });
    const text = canvas.getByRole('textbox', { name: 'Reply to Brightdesk Studio' });
    const send = canvas.getByRole('button', { name: 'Send reply' });

    // Empty: Send shows the error, describes the text with it (then the hint) and moves focus to the text,
    // so a screen reader reads the error.
    await userEvent.click(send);
    await expect(args.onSend).not.toHaveBeenCalled();
    await expect(text).toHaveAttribute('aria-invalid', 'true');
    await expect(text).toHaveAccessibleDescription('Write a message first. Brightdesk Studio gets an email.');
    await expect(text).toHaveFocus();

    // Attach: the picker's files show as a list, and can be removed.
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;
    await expect(input).not.toBeVisible();
    await userEvent.upload(input, [
      new File(['x'.repeat(2048)], 'trace-request.pdf', { type: 'application/pdf' }),
      new File(['y'], 'notes.txt', { type: 'text/plain' }),
    ]);
    const files = canvas.getByRole('list', { name: 'Attachments' });
    await expect(within(files).getAllByRole('listitem')).toHaveLength(2);
    await expect(files).toHaveTextContent('trace-request.pdf');
    await expect(files).toHaveTextContent('notes.txt');
    // Removing a file moves focus to the × before it, and after the last one to Attach.
    await userEvent.click(within(files).getByRole('button', { name: 'Remove notes.txt' }));
    await expect(within(files).getAllByRole('listitem')).toHaveLength(1);
    await expect(within(files).getByRole('button', { name: 'Remove trace-request.pdf' })).toHaveFocus();
    await userEvent.click(within(files).getByRole('button', { name: 'Remove trace-request.pdf' }));
    await expect(canvas.queryByRole('list', { name: 'Attachments' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Attach' })).toHaveFocus();

    // Typing clears the error; ⌘/Ctrl + Enter sends.
    await userEvent.type(text, 'We’ve asked our bank to trace the payment.');
    await expect(text).not.toHaveAttribute('aria-invalid');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await expect(args.onSend).toHaveBeenCalledWith('We’ve asked our bank to trace the payment.');
    await expect(text).toHaveValue('');

    // Note mode: the switch is pressed, the words change, the option goes.
    await expect(canvas.getByRole('checkbox', { name: /Ask Brightdesk Studio/ })).toBeVisible();
    await userEvent.click(within(region).getByRole('button', { name: 'Internal note' }));
    await expect(within(region).getByRole('button', { name: 'Internal note' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('region', { name: 'Internal note' })).toHaveAttribute('data-mode', 'note');
    await expect(canvas.getByRole('textbox', { name: 'Internal note' })).toBeVisible();
    // The placeholder takes the note's warning content colour (text.subtle is under 4.5:1 on the tint).
    const noteContent = tokenColour('accent-warning-tonal-content-default');
    await expect(getComputedStyle(canvas.getByRole('textbox', { name: 'Internal note' }), '::placeholder').color).toBe(
      noteContent,
    );
    await expect(canvas.getByRole('button', { name: 'Add note' })).toBeVisible();
    await expect(canvas.queryByRole('checkbox')).toBeNull();
  },
};

/** A failed send: the Alert sits between the switch and the box, and Try again sends what is still there. */
export const SendFailed: Story = {
  args: { onSend: fn() },
  render: (args) => <DisputeComposer onSend={args.onSend as (text: string) => void} failFirst />,
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'Trace case TR-55821.');
    await userEvent.click(canvas.getByRole('button', { name: 'Send reply' }));
    await expect(args.onSend).not.toHaveBeenCalled();
    const alert = canvas.getByRole('alert');
    await expect(alert).toHaveTextContent('Couldn’t send the reply');
    await expect(canvas.getByRole('textbox')).toHaveValue('Trace case TR-55821.');
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    await expect(args.onSend).toHaveBeenCalledWith('Trace case TR-55821.');
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

/** Sending: Send shows its spinner and doesn't send twice. */
export const Busy: Story = {
  args: { onSend: fn(), busy: true, defaultValue: 'We’ll update you by Nov 24.' },
  play: async ({ canvas, args }) => {
    const send = canvas.getByRole('button', { name: /Send reply/ });
    await expect(send).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(send);
    await expect(args.onSend).not.toHaveBeenCalled();
  },
};

/** Without `onFilesSelected` there is no Attach; without the switch, just the box. */
export const Minimal: Story = {
  args: { showModes: false, placeholder: 'Write a reply' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole('button', { name: 'Attach' })).toBeNull();
    await expect(canvas.queryByRole('group')).toBeNull();
    await expect(canvas.getByRole('region', { name: 'Reply to Brightdesk Studio' })).toBeVisible();
    await expect(canvasElement.querySelector('input[type="file"]')).toBeNull();
  },
};

/** In a flex row (beside a side panel, or in a column that doesn't stretch): Composer fills it, it doesn't shrink to nothing. */
export const InAFlexRow: Story = {
  args: { showModes: false, placeholder: 'Write a reply' },
  render: (args) => (
    <div data-row="" className="flex">
      <Composer {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>('[data-row]')!;
    const section = canvasElement.querySelector('section')!;
    await expect(section.getBoundingClientRect().width).toBe(row.getBoundingClientRect().width);
  },
};

/** Two files written as a fragment: one list item each. */
export const AttachmentsAsAFragment: Story = {
  render: (args) => (
    <Composer
      {...args}
      attachments={
        <>
          <AttachmentPill fileName="bank-statement-nov.pdf" onRemove={() => {}} />
          <AttachmentPill fileName="costs-2026-11.csv" onRemove={() => {}} />
        </>
      }
    />
  ),
  play: async ({ canvas }) => {
    const files = canvas.getByRole('list', { name: 'Attachments' });
    await expect(within(files).getAllByRole('listitem')).toHaveLength(2);
  },
};

/* ── Reply, note, error and disabled, in Light and Dark ───────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-col gap-8 rounded-16 bg-surface-elevated p-6">
      <Composer
        label="Reply"
        heading="Reply"
        defaultValue="We’ve asked our bank to trace the payment."
        attachments={<AttachmentPill fileName="trace-request.pdf" onRemove={() => {}} />}
        onFilesSelected={() => {}}
        hint="Brightdesk Studio gets an email."
      />
      <Composer
        label="Internal note"
        heading="Internal note"
        defaultMode="note"
        defaultValue="Bank trace TR-55821 opened."
        onFilesSelected={() => {}}
        hint="Only your team sees notes."
      />
      <Composer label="Reply, with an error" placeholder="Write to Brightdesk Studio" error="Write a message first." />
      <Composer label="Reply, disabled" showModes={false} placeholder="This dispute is closed" disabled />
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = {
      surface: tokenColour('surface-elevated-secondary'),
      field: tokenColour('stroke-field'),
      noteSurface: tokenColour('accent-warning-tonal-surface-default'),
      primary: tokenColour('text-primary'),
      secondary: tokenColour('text-secondary'),
      critical: tokenColour('accent-critical-tonal-content-default'),
    };
    await waitFor(() => {
      const [reply, note, invalid, off] = [...canvasElement.querySelectorAll<HTMLElement>('section')];
      const box = (s: HTMLElement) => s.querySelector<HTMLElement>('[data-composer-box]')!;

      // The box: radius 12, padded 12 / 16, 12 between rows, the stroke.field ring on surface.elevated-secondary.
      const b = getComputedStyle(box(reply));
      expect(b.borderRadius).toBe('12px');
      expect(b.paddingTop).toBe('12px');
      expect(b.paddingLeft).toBe('16px');
      expect(b.rowGap).toBe('12px');
      expect(b.backgroundColor).toBe(want.surface);
      expect(b.boxShadow).toContain(want.field);
      expect(b.boxShadow).toContain('0px 0px 0px 1px');

      // The text: Body/md in text.primary, transparent on the box.
      const text = reply.querySelector('textarea')!;
      expect(getComputedStyle(text).fontSize).toBe('16px');
      expect(getComputedStyle(text).color).toBe(want.primary);
      expect(getComputedStyle(text).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(text.rows).toBe(4);
      // The hint and Send at the end of the bar.
      const hint = reply.querySelector<HTMLElement>('[data-composer-hint]')!;
      expect(getComputedStyle(hint).fontSize).toBe('12px');
      expect(getComputedStyle(hint).color).toBe(want.secondary);
      const bar = reply.querySelector<HTMLElement>('[data-composer-bar]')!;
      expect(bar.lastElementChild).toHaveTextContent('Send reply');
      expect(bar.firstElementChild?.nextElementSibling).toHaveTextContent('Attach');

      // Note: the warning tonal box, and Add note.
      expect(getComputedStyle(box(note)).backgroundColor).toBe(want.noteSurface);
      expect(note.querySelector('[data-composer-bar]')!.lastElementChild).toHaveTextContent('Add note');
      expect(note.querySelector('[aria-pressed="true"]')).toHaveTextContent('Internal note');

      // Error: the 2px critical ring and the message under the box.
      expect(getComputedStyle(box(invalid)).boxShadow).toContain('0px 0px 0px 2px');
      const message = invalid.querySelector('p')!;
      expect(getComputedStyle(message).color).toBe(want.critical);
      expect(getComputedStyle(message).fontWeight).toBe('600');

      // Disabled: text and buttons off.
      expect(off.querySelector('textarea')).toBeDisabled();
      expect(off.querySelector('button')).toBeDisabled();
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/** The text has focus: the box takes the 2px focused ring, as Textarea does. */
export const Focused: Story = {
  args: { heading: 'Reply', placeholder: 'Write to Brightdesk Studio' },
  play: async ({ canvas, canvasElement }) => {
    const focused = tokenColour('stroke-focused');
    await userEvent.click(canvas.getByRole('textbox'));
    const box = canvasElement.querySelector<HTMLElement>('[data-composer-box]')!;
    await waitFor(() => {
      expect(getComputedStyle(box).boxShadow).toContain(focused);
      expect(getComputedStyle(box).boxShadow).toContain('0px 0px 0px 2px');
    });
  },
};

/** On a phone: the switch fills its row without icons, the bar wraps, nothing overflows. */
export const Phone: Story = {
  render: () => <DisputeComposer onSend={() => {}} />,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section')!;
    const right = section.getBoundingClientRect().right;
    for (const el of section.querySelectorAll<HTMLElement>('div, button, textarea')) {
      await expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(right + 0.5);
    }
    // The switch fills the row, without its icons.
    const group = section.querySelector<HTMLElement>('[role="group"]')!;
    await expect(group.getBoundingClientRect().width).toBe(section.getBoundingClientRect().width);
    for (const svg of group.querySelectorAll('svg')) await expect(svg).not.toBeVisible();
  },
};
