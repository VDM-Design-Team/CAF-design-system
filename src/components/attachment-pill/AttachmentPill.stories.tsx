import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '../button';
import { Icon } from '../icon';
import { AttachmentPill, attachmentIcon } from './AttachmentPill';

const meta = {
  title: 'Components/AttachmentPill',
  component: AttachmentPill,
  args: { fileName: 'bank-statement-nov.pdf', onRemove: fn() },
  parameters: {
    docs: {
      description: {
        component:
          'A file waiting to be sent with a message (Dispute detail’s composer). The icon follows the file type, ' +
          'the name stays on one line, and × takes the file off before sending. Files already sent show as ' +
          'FileChip rows instead. Put several in a wrapping row, 6px apart.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AttachmentPill>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One pill: the × is named after the file and calls `onRemove`. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove bank-statement-nov.pdf' }));
    await expect(args.onRemove).toHaveBeenCalledOnce();
  },
};

/** Without `onRemove` there's no ×, and the pill is even on both sides. */
export const ReadOnly: Story = {
  args: { onRemove: undefined },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole('button')).toBeNull();
    const pill = canvasElement.querySelector<HTMLElement>('span')!;
    await expect(getComputedStyle(pill).paddingRight).toBe(getComputedStyle(pill).paddingLeft);
  },
};

/** While the message sends, × can't be pressed; the name stays readable. */
export const Sending: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const remove = canvas.getByRole('button', { name: 'Remove bank-statement-nov.pdf' });
    await expect(remove).toBeDisabled();
    await expect(args.onRemove).not.toHaveBeenCalled();
  },
};

/** The icon follows the extension: CSV, ZIP, anything else. */
export const FileTypes: Story = {
  render: () => (
    <div className="flex flex-wrap gap-1.5">
      {['costs-2026-11.csv', 'invoices-nov.zip', 'receipt.PDF', 'notes'].map((name) => (
        <AttachmentPill key={name} fileName={name} data-file={name} />
      ))}
    </div>
  ),
  play: async () => {
    await expect(attachmentIcon('costs-2026-11.csv')).toBe('file-csv');
    await expect(attachmentIcon('invoices-nov.zip')).toBe('file-zip');
    await expect(attachmentIcon('receipt.PDF')).toBe('file-text');
    await expect(attachmentIcon('notes')).toBe('file-text');
  },
};

/** A long name ends in an ellipsis inside its container; the full name is kept in the ×'s label and a title. */
export const LongName: Story = {
  args: { fileName: 'brightdesk-studio-landing-page-build-invoice-1071-final-signed-copy.pdf' },
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    const name = 'brightdesk-studio-landing-page-build-invoice-1071-final-signed-copy.pdf';
    const pill = canvasElement.querySelector<HTMLElement>('span')!;
    await expect(pill.getBoundingClientRect().width).toBeLessThanOrEqual(256);
    await expect(pill.getBoundingClientRect().height).toBe(32);
    await expect(canvas.getByTitle(name)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: `Remove ${name}` })).toBeInTheDocument();
  },
};

function ComposerDemo() {
  const [files, setFiles] = useState(['bank-statement-nov.pdf', 'transfer-receipt.pdf', 'costs-2026-11.csv']);
  const list = useRef<HTMLUListElement>(null);
  const attach = useRef<HTMLButtonElement>(null);
  /* Removing a file moves focus to the × that takes its place, else the one before it, else Attach
     (as after a deleted row, decided in #67), so a keyboard user isn't sent back to the top of the page. */
  const [focusAfterRemove, setFocusAfterRemove] = useState<number | null>(null);
  useEffect(() => {
    if (focusAfterRemove === null) return;
    const buttons = list.current?.querySelectorAll('button') ?? [];
    (buttons[Math.min(focusAfterRemove, buttons.length - 1)] ?? attach.current)?.focus();
    setFocusAfterRemove(null);
  }, [focusAfterRemove]);
  return (
    <div className="flex flex-col items-start gap-3">
      <ul ref={list} aria-label="Files to send" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {files.map((file, index) => (
          <li key={file}>
            <AttachmentPill
              fileName={file}
              onRemove={() => {
                setFiles(files.filter((f) => f !== file));
                setFocusAfterRemove(index);
              }}
            />
          </li>
        ))}
      </ul>
      <p className="text-caption-md-regular text-text-subtle">
        {files.length} {files.length === 1 ? 'file' : 'files'} attached
      </p>
      <Button
        ref={attach}
        variant="text"
        size="small"
        leftIcon={<Icon name="attach" size={16} />}
        onClick={() => setFiles([...files, `scan-${files.length + 1}.pdf`])}
      >
        Attach
      </Button>
    </div>
  );
}

/** In a composer: a wrapping list, 6px apart; × takes a file off, and focus moves to the next ×, else the one before, else Attach. */
export const InAComposer: Story = {
  render: () => <ComposerDemo />,
  parameters: { controls: { disable: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: 'Remove transfer-receipt.pdf' }));
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.getByText('2 files attached')).toBeInTheDocument();
    // Focus goes to the × that took its place…
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove costs-2026-11.csv' })).toHaveFocus());
    // …or, after the last one, the one before it…
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove bank-statement-nov.pdf' })).toHaveFocus());
    await expect(canvas.getByText('1 file attached')).toBeInTheDocument();
    // …or, with none left, Attach.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Attach' })).toHaveFocus());
    await expect(canvas.queryAllByRole('listitem')).toHaveLength(0);
  },
};

/* ── Every state, in Light and Dark ───────────────────────────────────── */

/* A utility's computed value, measured on a probe in the page's theme. */
function classValue(className: string, property: 'backgroundColor' | 'color' | 'boxShadow' | 'borderRadius') {
  const probe = document.createElement('div');
  probe.className = className;
  document.body.append(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}

const STATES = ['Default', 'Remove hover', 'Remove focus', 'Sending'] as const;

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {STATES.map((state) => (
        <AttachmentPill
          key={state}
          data-state={state}
          fileName={`${state.toLowerCase().replace(' ', '-')}.pdf`}
          onRemove={() => {}}
          disabled={state === 'Sending'}
        />
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-state="Remove hover"] button'],
      focusVisible: ['[data-state="Remove focus"] button'],
    },
  },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  afterEach: async ({ canvasElement }) => {
    const want = {
      fill: classValue('bg-surface-neutral-faint', 'backgroundColor'),
      edge: classValue('inset-ring inset-ring-neutral-outline-border-default', 'boxShadow'),
      primary: classValue('text-text-primary', 'color'),
      subtle: classValue('text-text-subtle', 'color'),
      disabled: classValue('text-text-disabled', 'color'),
      hoverFill: classValue('bg-neutral-tonal-surface-hover', 'backgroundColor'),
      focused: classValue('text-stroke-focused', 'color'),
      round: classValue('rounded-full', 'borderRadius'),
    };
    await waitFor(
      () => {
        for (const state of STATES) {
          const pill = canvasElement.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
          const style = getComputedStyle(pill);
          const [icon, name, remove] = [...pill.children] as HTMLElement[];
          // The pill: 32 high, round, the faint fill and a 1px stroke inside; 12 before, 4 after, 8 between.
          expect(pill.getBoundingClientRect().height).toBe(32);
          expect(style.borderRadius).toBe(want.round);
          expect(style.backgroundColor).toBe(want.fill);
          expect(style.boxShadow).toBe(want.edge);
          expect([style.paddingLeft, style.paddingRight, style.columnGap]).toEqual(['12px', '4px', '8px']);
          // The icon 16, the name Label/sm-semibold, the × 24 and round.
          expect(icon.getBoundingClientRect().width).toBe(16);
          expect([getComputedStyle(name).fontSize, getComputedStyle(name).fontWeight]).toEqual(['14px', '600']);
          expect(remove.getBoundingClientRect().width).toBe(24);
          expect(getComputedStyle(remove).borderRadius).toBe(want.round);
          const sending = state === 'Sending';
          // The name and icon keep their colours while sending; only the × greys out.
          expect(getComputedStyle(name).color).toBe(want.primary);
          expect(getComputedStyle(icon).color).toBe(want.subtle);
          const removeStyle = getComputedStyle(remove);
          if (state === 'Remove hover') {
            expect(removeStyle.backgroundColor).toBe(want.hoverFill);
            expect(removeStyle.color).toBe(want.primary);
          } else {
            expect(removeStyle.backgroundColor).toBe('rgba(0, 0, 0, 0)');
            expect(removeStyle.color).toBe(sending ? want.disabled : want.subtle);
          }
          if (state === 'Remove focus') {
            expect([removeStyle.outlineStyle, removeStyle.outlineWidth, removeStyle.outlineOffset]).toEqual([
              'solid',
              '2px',
              '2px',
            ]);
            expect(removeStyle.outlineColor).toBe(want.focused);
          } else {
            expect(removeStyle.outlineStyle).toBe('none');
          }
        }
      },
      { timeout: 3000 },
    );
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
