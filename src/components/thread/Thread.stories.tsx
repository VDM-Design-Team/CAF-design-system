import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FileChip } from '../file-chip';
import { StatusPill } from '../status-pill';
import { Thread, ThreadEvent, ThreadMessage } from './Thread';

const meta = {
  title: 'Components/Thread',
  component: Thread,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design: the **Conversation** card on the dispute detail page. **Thread** is an ordered ' +
          'list; **ThreadMessage** is one message (a 36px Avatar, the name, `authorRole`, `time`, the text and any ' +
          '`attachments` as FileChips); `note` makes it an internal note only the team sees; **ThreadEvent** is ' +
          'something that happened, between the messages.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-2xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Thread>;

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

function Conversation({ onDownload }: { onDownload?: () => void }) {
  return (
    <Thread aria-label="Conversation">
      <ThreadMessage
        author="Brightdesk Studio"
        authorRole="Partner"
        time="Nov 12, 2026 at 10:05"
        dateTime="2026-11-12T10:05"
        attachments={
          <FileChip fileName="bank-statement-nov.pdf" meta="162 KB" action="download" onDownload={onDownload} />
        }
      >
        Payment PAY-77120 for invoice INV-BD-2026-027 hasn’t reached our account yet. Our bank says nothing came in from
        you this month.
      </ThreadMessage>
      <ThreadEvent time="Nov 12, 2026 at 10:06" dateTime="2026-11-12T10:06">
        Assigned to Maria Kyriakou, the partner’s owner
      </ThreadEvent>
      <ThreadMessage
        author="Maria Kyriakou"
        authorVariant="org"
        authorRole="You and your team"
        time="Nov 13, 2026 at 15:20"
        dateTime="2026-11-13T15:20"
        note
      >
        Our payment file shows PAY-77120 left on Nov 4. Asked our bank for a trace, case TR-55821.
      </ThreadMessage>
      <ThreadMessage
        author="Maria Kyriakou"
        authorVariant="org"
        authorRole="You and your team"
        time="Nov 14, 2026 at 09:31"
        dateTime="2026-11-14T09:31"
      >
        We’ve asked our bank to trace the payment. We’ll update you by Nov 24.
      </ThreadMessage>
      <ThreadEvent time="Nov 14, 2026 at 09:32" dateTime="2026-11-14T09:32">
        Reply-by date set to Nov 24
      </ThreadEvent>
    </Thread>
  );
}

/** The dispute's conversation: messages, an internal note, events between them, and an attachment. */
export const Playground: Story = {
  args: { onDownload: fn() } as never,
  render: (args) => <Conversation onDownload={(args as { onDownload: () => void }).onDownload} />,
  play: async ({ canvas, args }) => {
    const list = canvas.getByRole('list', { name: 'Conversation' });
    await expect(list.tagName).toBe('OL');
    const items = within(list)
      .getAllByRole('listitem')
      .filter((li) => li.parentElement === list);
    await expect(items).toHaveLength(5);

    // A message reads as name, role, time, text; the avatar is hidden.
    await expect(items[0].querySelector('[data-thread-main]')).toHaveTextContent(
      /^Brightdesk StudioPartnerNov 12, 2026 at 10:05Payment PAY-77120/,
    );
    await expect(items[0].querySelector('[aria-hidden="true"]')).toHaveTextContent('BS');
    await expect(items[0].querySelector('time')).toHaveAttribute('datetime', '2026-11-12T10:05');

    // Attachments are their own list, and download.
    const files = within(items[0]).getByRole('list', { name: 'Attachments' });
    await userEvent.click(within(files).getByRole('button', { name: 'Download bank-statement-nov.pdf' }));
    await expect((args as { onDownload: ReturnType<typeof fn> }).onDownload).toHaveBeenCalledOnce();

    // An event reads as one sentence with its time.
    await expect(items[1]).toHaveTextContent(
      'Assigned to Maria Kyriakou, the partner’s owner on Nov 12, 2026 at 10:06',
    );
    await expect(items[1].querySelector('time')).toHaveAttribute('datetime', '2026-11-12T10:06');

    // The internal note says so first.
    await expect(items[2]).toHaveAttribute('data-note', 'true');
    await expect(items[2].querySelector('[data-thread-main]')).toHaveTextContent(/^Internal noteMaria Kyriakou/);
    await expect(items[3]).not.toHaveAttribute('data-note');
  },
};

/** Two attachments written as a fragment: each is its own list item, 8px apart. */
export const TwoAttachments: Story = {
  render: () => (
    <Thread aria-label="Conversation">
      <ThreadMessage
        author="Brightdesk Studio"
        authorRole="Partner"
        time="Nov 12, 2026 at 10:05"
        attachments={
          <>
            <FileChip fileName="bank-statement-nov.pdf" meta="162 KB" action="download" onDownload={fn()} />
            <FileChip fileName="remittance-advice.pdf" meta="48 KB" action="download" onDownload={fn()} />
          </>
        }
      >
        Here are our bank statement and the remittance advice.
      </ThreadMessage>
    </Thread>
  ),
  play: async ({ canvas }) => {
    const items = within(canvas.getByRole('list', { name: 'Attachments' })).getAllByRole('listitem');
    await expect(items).toHaveLength(2);
    await expect(items[1].getBoundingClientRect().top - items[0].getBoundingClientRect().bottom).toBe(8);
  },
};

/** A long message keeps its line breaks, and a long word wraps instead of widening the card. */
export const LongMessage: Story = {
  decorators: [
    (Story) => (
      <div className="w-sm max-w-full">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Thread aria-label="Conversation">
      <ThreadMessage
        author="Brightdesk Studio"
        authorRole="Partner"
        time="Nov 18, 2026 at 08:12"
        badge={<StatusPill status="stopped">Withdrawn</StatusPill>}
      >
        {'Thanks, it arrived this morning.\n\nReference: PAY-77120-TRACE-TR-55821-CONFIRMED-NOV-18-2026-BRIGHTDESK'}
      </ThreadMessage>
    </Thread>
  ),
  play: async ({ canvasElement }) => {
    const text = canvasElement.querySelector<HTMLElement>('[data-thread-text]')!;
    await expect(getComputedStyle(text).whiteSpace).toBe('pre-wrap');
    await expect(text.innerText).toContain('morning.\n\nReference');
    const li = canvasElement.querySelector('li')!;
    await expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(li.getBoundingClientRect().right);
    await expect(canvasElement.querySelector('[data-thread-header]')).toHaveTextContent('Withdrawn');
  },
};

/* ── Every part, in Light and Dark ───────────────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="rounded-16 bg-surface-elevated p-6">
      <Conversation />
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = {
      primary: tokenColour('text-primary'),
      secondary: tokenColour('text-secondary'),
      tertiary: tokenColour('text-tertiary'),
      line: tokenColour('stroke-subtle'),
      noteSurface: tokenColour('accent-warning-tonal-surface-default'),
      noteText: tokenColour('accent-warning-tonal-content-default'),
      brandFaint: tokenColour('surface-brand-faint'),
      orgSurface: tokenColour('surface-neutral-stronger'),
    };
    await waitFor(() => {
      const list = canvasElement.querySelector('ol')!;
      const items = [...list.children] as HTMLElement[];
      expect(items).toHaveLength(5);
      items.forEach((li, i) => {
        const style = getComputedStyle(li);
        // A line above every item but the first, which starts flush.
        expect(style.borderTopWidth).toBe(i === 0 ? '0px' : '1px');
        if (i > 0) expect(style.borderTopColor).toBe(want.line);
        const message = li.querySelector('[data-thread-main]');
        if (message) {
          expect(style.paddingTop).toBe(i === 0 ? '0px' : '20px');
          expect(style.paddingBottom).toBe('20px');
        } else {
          expect(style.paddingTop).toBe('12px');
          expect(style.fontSize).toBe('12px');
          expect(style.color).toBe(want.secondary);
          const marker = li.querySelector<HTMLElement>('[data-thread-marker]')!;
          expect(marker.getBoundingClientRect().width).toBe(36);
          expect(getComputedStyle(marker).color).toBe(want.tertiary);
        }
      });

      // Messages: a 36px avatar, 12px before the text column; the name, then the secondary meta.
      const partner = items[0];
      const avatar = partner.querySelector<HTMLElement>('[aria-hidden="true"]')!;
      expect(avatar.getBoundingClientRect().width).toBe(36);
      expect(getComputedStyle(avatar).backgroundColor).toBe(want.brandFaint);
      const main = partner.querySelector<HTMLElement>('[data-thread-main]')!;
      expect(main.getBoundingClientRect().left - avatar.getBoundingClientRect().right).toBe(12);
      const [name, role, time] = [...partner.querySelector('[data-thread-header]')!.children] as HTMLElement[];
      expect(getComputedStyle(name).fontWeight).toBe('700');
      expect(getComputedStyle(name).color).toBe(want.primary);
      expect(getComputedStyle(role).color).toBe(want.secondary);
      expect(getComputedStyle(time).color).toBe(want.secondary);
      const text = partner.querySelector<HTMLElement>('[data-thread-text]')!;
      expect(getComputedStyle(text).fontSize).toBe('16px');
      expect(getComputedStyle(text).color).toBe(want.primary);
      expect(partner.querySelector('ul')!.getBoundingClientRect().width).toBeLessThanOrEqual(448);

      // The team's avatar is the inverted neutral.
      expect(getComputedStyle(items[2].querySelector<HTMLElement>('[aria-hidden="true"]')!).backgroundColor).toBe(
        want.orgSurface,
      );
      // The note: the warning tonal box, padded 12/16, radius 12, and its label in the tonal content colour.
      const note = items[2].querySelector<HTMLElement>('[data-thread-main]')!;
      expect(getComputedStyle(note).backgroundColor).toBe(want.noteSurface);
      expect(getComputedStyle(note).paddingTop).toBe('12px');
      expect(getComputedStyle(note).paddingLeft).toBe('16px');
      expect(getComputedStyle(note).borderRadius).toBe('12px');
      expect(getComputedStyle(note.querySelector('[data-thread-note-label]')!).color).toBe(want.noteText);
      // A plain message has no box.
      expect(getComputedStyle(items[3].querySelector('[data-thread-main]')!).paddingTop).toBe('0px');
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/** On a phone, the card's 16px padding: the header wraps, the attachment fills the column. */
export const Phone: Story = {
  render: () => (
    <div className="bg-surface-elevated p-4">
      <Conversation />
    </div>
  ),
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    const card = canvasElement.firstElementChild as HTMLElement;
    for (const el of canvasElement.querySelectorAll<HTMLElement>('li, [data-thread-main]')) {
      await expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(card.getBoundingClientRect().right);
    }
  },
};
