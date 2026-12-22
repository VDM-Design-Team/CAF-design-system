import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ChangeDiffRow } from '../change-diff';
import { StatusPill } from '../status-pill';
import { Timeline, TimelineGroup, TimelineItem, TimelineStatusChange } from './Timeline';

const meta = {
  title: 'Components/Timeline',
  component: Timeline,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design: the cost detail’s **Activity** tab and the **Audit log** drawer. **Timeline** ' +
          'stacks the days; **TimelineGroup** is one day (a section named by its heading, then an ordered list); ' +
          '**TimelineItem** is one event: who (`actor`, a 32px Avatar, or `icon` for the system), the sentence, an ' +
          'optional **TimelineStatusChange** (from → to pills), the `time`, and `changes` (ChangeDiffRows behind a ' +
          '“Show changes” link).',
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
} satisfies Meta<typeof Timeline>;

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

function CostActivity({ openFirst = false }: { openFirst?: boolean }) {
  return (
    <Timeline>
      <TimelineGroup label="Today">
        <TimelineItem
          actor="Maria Kowalski"
          time="10:42"
          dateTime="2026-12-17T10:42"
          status={
            <TimelineStatusChange
              from={<StatusPill status="pending">Pending</StatusPill>}
              to={<StatusPill status="approved">To be paid</StatusPill>}
            />
          }
        >
          <strong>Maria K.</strong> approved cost #1042
        </TimelineItem>
        <TimelineItem
          actor="Jonas Berg"
          time="09:15"
          dateTime="2026-12-17T09:15"
          defaultOpen={openFirst}
          changes={[
            <ChangeDiffRow key="amount" field="Amount" before="EUR 4,000.00" after="EUR 4,200.00" />,
            <ChangeDiffRow key="invoice" field="Invoice number" before="INV-2291" after="INV-2291-A" />,
          ]}
        >
          <strong>Jonas B.</strong> edited cost #1042
        </TimelineItem>
      </TimelineGroup>
      <TimelineGroup label="Nov 18, 2026">
        <TimelineItem icon="mail" time="16:03" dateTime="2026-11-18T16:03">
          <strong>CAF</strong> reminded the approvers about cost #1042
        </TimelineItem>
        <TimelineItem actor="Ana Lima" time="14:20" dateTime="2026-11-18T14:20">
          <strong>Ana L.</strong> submitted cost #1042
        </TimelineItem>
      </TimelineGroup>
    </Timeline>
  );
}

/** The cost's Activity tab: days as named sections, events as ordered lists; "Show changes" opens the diff. */
export const Playground: Story = {
  render: () => <CostActivity />,
  play: async ({ canvas }) => {
    const today = canvas.getByRole('region', { name: 'Today' });
    await expect(canvas.getByRole('region', { name: 'Nov 18, 2026' })).toBeVisible();
    await expect(canvas.getByRole('heading', { level: 3, name: 'Today' })).toBeVisible();
    const events = within(today).getAllByRole('listitem');
    await expect(events).toHaveLength(2);
    // The status change reads as words, the avatar not at all.
    await expect(events[0].querySelector('[data-timeline-text]')).toHaveTextContent('Maria K. approved cost #1042');
    await expect(events[0].querySelector('[data-timeline-text] + span')).toHaveTextContent('Pending to To be paid');
    await expect(events[0].querySelector('time')).toHaveAttribute('datetime', '2026-12-17T10:42');
    await expect(events[0].querySelector('[data-timeline-marker]')).toHaveAttribute('aria-hidden', 'true');

    // Changes: the count, then the link, which opens and closes the diff.
    await expect(events[1]).toHaveTextContent('2 fields changed');
    const link = within(events[1]).getByRole('button', { name: 'Show changes' });
    await expect(link).toHaveAttribute('aria-expanded', 'false');
    await expect(within(events[1]).queryByRole('table')).toBeNull();
    await userEvent.click(link);
    await expect(link).toHaveAttribute('aria-expanded', 'true');
    await expect(link).toHaveAccessibleName('Hide changes');
    const diff = within(events[1]).getByRole('table');
    await expect(diff.closest('[id]')).toHaveAttribute('id', link.getAttribute('aria-controls')!);
    await expect(within(diff).getByRole('rowheader', { name: 'Amount' })).toBeVisible();
    await expect(within(diff).getByText('EUR 4,200.00')).toBeVisible();
    await userEvent.click(link);
    await expect(within(events[1]).queryByRole('table')).toBeNull();
    // Keyboard: the link is a button.
    link.focus();
    await userEvent.keyboard('{Enter}');
    await expect(link).toHaveAttribute('aria-expanded', 'true');
  },
};

/** `changes` written as a fragment of rows: the count is the rows', not 1. */
export const ChangesAsAFragment: Story = {
  render: () => (
    <Timeline>
      <TimelineGroup label="Today">
        <TimelineItem
          actor="Jonas Berg"
          time="09:15"
          dateTime="2026-12-17T09:15"
          changes={
            <>
              <ChangeDiffRow field="Amount" before="EUR 4,000.00" after="EUR 4,200.00" />
              <ChangeDiffRow field="Invoice number" before="INV-2291" after="INV-2291-A" />
            </>
          }
        >
          <strong>Jonas B.</strong> edited cost #1042
        </TimelineItem>
      </TimelineGroup>
    </Timeline>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 fields changed')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Show changes' }));
    await expect(within(canvas.getByRole('table')).getAllByRole('rowheader')).toHaveLength(2);
  },
};

/** About the audit log drawer's width (460 with 24px padding; 384 here): sentences and the diff wrap inside. */
export const AuditLogWidth: Story = {
  render: () => <CostActivity openFirst />,
  decorators: [
    (Story) => (
      <div className="w-sm max-w-full">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.flex.flex-col')!;
    const width = root.getBoundingClientRect().width;
    for (const el of canvasElement.querySelectorAll<HTMLElement>('li, table')) {
      await expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(width);
    }
  },
};

/* ── Every part, in Light and Dark ───────────────────────────────────── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="rounded-12 bg-surface-elevated p-4">
      <Timeline>
        <TimelineGroup label="Today">
          <TimelineItem
            actor="Maria Kowalski"
            time="10:42"
            status={
              <TimelineStatusChange
                from={<StatusPill status="approved">To be paid</StatusPill>}
                to={<StatusPill status="payment-rejected">Payment rejected</StatusPill>}
              />
            }
          >
            <strong>Maria K.</strong> marked the payment as rejected
          </TimelineItem>
          <TimelineItem
            actor="Jonas Berg"
            time="09:15"
            defaultOpen
            changes={<ChangeDiffRow field="Amount" before="EUR 4,000.00" after="EUR 4,200.00" />}
          >
            <strong>Jonas B.</strong> edited cost #1042
          </TimelineItem>
          <TimelineItem actor="Northwind Partners" actorVariant="org" time="08:30">
            <strong>Northwind Partners</strong> opened a dispute on cost #1042
          </TimelineItem>
          <TimelineItem icon="download">
            <strong>CAF</strong> exported cost #1042 to CSV
          </TimelineItem>
        </TimelineGroup>
      </Timeline>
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
      line: tokenColour('stroke-subtle'),
      link: tokenColour('text-link-default'),
      brandFaint: tokenColour('surface-brand-faint'),
      brandText: tokenColour('text-brand-strong'),
      neutralFaint: tokenColour('surface-neutral-faint'),
    };
    await waitFor(() => {
      const heading = canvasElement.querySelector('h3')!;
      expect(getComputedStyle(heading).color).toBe(want.secondary);
      expect(getComputedStyle(heading).fontSize).toBe('12px');
      expect(getComputedStyle(heading).fontWeight).toBe('600');
      expect(getComputedStyle(heading).paddingTop).toBe('6px');

      const items = [...canvasElement.querySelectorAll<HTMLElement>('li')];
      expect(items).toHaveLength(4);
      items.forEach((item, i) => {
        const style = getComputedStyle(item);
        // 12px above and below; a 1px stroke.subtle line between events, none after the last.
        expect(style.paddingTop).toBe('12px');
        expect(style.paddingBottom).toBe('12px');
        expect(style.borderBottomWidth).toBe(i === items.length - 1 ? '0px' : '1px');
        if (i < items.length - 1) expect(style.borderBottomColor).toBe(want.line);

        const marker = item.querySelector<HTMLElement>('[data-timeline-marker]')!;
        const box = marker.getBoundingClientRect();
        expect(box.width).toBe(32);
        expect(box.height).toBe(32);
        expect(getComputedStyle(marker).borderRadius).not.toBe('0px');
        expect(marker).toHaveAttribute('aria-hidden', 'true');
        // 12px from the marker to the text.
        const text = item.querySelector<HTMLElement>('[data-timeline-text]')!;
        expect(text.getBoundingClientRect().left - box.right).toBe(12);
        expect(getComputedStyle(text).fontSize).toBe('14px');
        expect(getComputedStyle(text).color).toBe(want.primary);

        const meta = item.querySelector<HTMLElement>('[data-timeline-meta]');
        if (meta) {
          expect(getComputedStyle(meta).fontSize).toBe('12px');
          expect(getComputedStyle(meta).color).toBe(want.secondary);
        }
      });
      // A person: brand-faint with brand initials at 12px. The system: a neutral circle with a text.secondary icon.
      const person = items[0].querySelector<HTMLElement>('[data-timeline-marker]')!;
      expect(getComputedStyle(person).backgroundColor).toBe(want.brandFaint);
      expect(getComputedStyle(person).color).toBe(want.brandText);
      expect(getComputedStyle(person).fontSize).toBe('12px');
      expect(person.textContent).toBe('MK');
      const system = items[3].querySelector<HTMLElement>('[data-timeline-marker]')!;
      expect(getComputedStyle(system).backgroundColor).toBe(want.neutralFaint);
      expect(getComputedStyle(system).color).toBe(want.secondary);
      expect(system.querySelector('svg')!.getBoundingClientRect().width).toBe(16);
      // The status change's arrow, and the link.
      expect(getComputedStyle(items[0].querySelector('svg')!).color).toBe(want.secondary);
      const link = items[1].querySelector('button')!;
      expect(getComputedStyle(link).color).toBe(want.link);
      expect(getComputedStyle(link).textDecorationLine).toBe('underline');
      expect(items[1].querySelector('table')).not.toBeNull();
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');
