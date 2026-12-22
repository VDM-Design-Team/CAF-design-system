import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { MaskedValue, maskIban } from '../masked-value';
import { Tag } from '../tag';
import { DescriptionList, DescriptionListItem, DescriptionListSection } from './DescriptionList';

/* Figma's Export Details: the eight items `Description List` holds. */
const EXPORT_DETAILS = [
  ['Name', 'invoices-12-2026-10-08-053332.zip'],
  ['Type', 'Zip'],
  ['Created By', 'Admin Account'],
  ['File Size', '253 B'],
  ['Created', '2026-10-08'],
  ['Completed', '2026-10-08'],
  ['Valid until', '2026-10-15'],
  ['Downloads', '0'],
] as const;

function ExportDetails() {
  return (
    <>
      {EXPORT_DETAILS.map(([label, value]) => (
        <DescriptionListItem key={label} label={label} value={value} />
      ))}
    </>
  );
}

const meta = {
  title: 'Components/DescriptionList',
  component: DescriptionList,
  subcomponents: { DescriptionListItem, DescriptionListSection },
  parameters: {
    docs: {
      description: {
        component:
          'The label and value pairs of a record’s details, as in Export Details and Cost detail. `DescriptionList` is ' +
          'a `dl` in two columns, or one when it is narrower than 448px. Each `DescriptionListItem` has a `label` (a ' +
          '`dt`) above its `value` (a `dd`), which can be any content, such as a `Tag` or a `MaskedValue`. ' +
          '`variant="note"` is for running text and `variant="empty"` for a value that isn’t there. ' +
          '`DescriptionListSection` titles a group of them; in a drawer or dialog, put the sections in one `<div>`.',
      },
    },
  },
  args: { children: <ExportDetails /> },
  argTypes: { children: { control: false } },
  // Figma's width: 464.
  render: (args) => <DescriptionList {...args} className="w-116" />,
} satisfies Meta<typeof DescriptionList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma's Export Details at Figma's width. */
export const Playground: Story = {};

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

/* ── Export Details, in Light and Dark ─────────────────────────────────────
   Figma's list on the surfaces it sits on: the page canvas and a dialog's
   surface.base. Checked against Figma's layout and bindings. */

const SURFACES = [
  { name: 'On surface.canvas', className: 'bg-surface-canvas' },
  { name: 'On surface.base (a dialog)', className: 'bg-surface-base' },
] as const;

const details = (theme: 'light' | 'dark'): Story => ({
  name: `Export Details — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      {SURFACES.map(({ name, className }) => (
        <section key={name} aria-label={name} className="flex flex-col gap-2">
          <p className="text-caption-md-medium text-text-secondary">{name}</p>
          <div className={`rounded-12 p-6 ${className}`}>
            <DescriptionList className="w-116" data-list>
              <ExportDetails />
            </DescriptionList>
          </div>
        </section>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = { subtle: tokenColour('text-subtle'), primary: tokenColour('text-primary') };
    await waitFor(() => {
      for (const list of canvasElement.querySelectorAll<HTMLElement>('[data-list]')) {
        expect(list.tagName).toBe('DL');
        // Two columns 24px apart, rows 16px apart: 220px items at Figma's 464.
        const style = getComputedStyle(list);
        expect([style.columnGap, style.rowGap]).toEqual(['24px', '16px']);
        const items = [...list.children] as HTMLElement[];
        expect(items).toHaveLength(8);
        const box = items.map((item) => item.getBoundingClientRect());
        expect(box.map((b) => b.width)).toEqual(Array(8).fill(220));
        expect(box[1].left - box[0].right).toBe(24);
        expect(box[2].left).toBe(box[0].left);
        expect(box[2].top - box[0].bottom).toBe(16);
        for (const item of items) {
          const [dt, dd] = [...item.children] as HTMLElement[];
          expect([dt.tagName, dd.tagName]).toEqual(['DT', 'DD']);
          // Label above value, 2px apart.
          expect(dd.getBoundingClientRect().top - dt.getBoundingClientRect().bottom).toBe(2);
          // Label — Caption/md-semibold, text.subtle; Value — Body/md-semibold, text.primary.
          expect(getComputedStyle(dt).color).toBe(want.subtle);
          expect([getComputedStyle(dt).fontSize, getComputedStyle(dt).fontWeight]).toEqual(['12px', '600']);
          expect(getComputedStyle(dd).color).toBe(want.primary);
          expect([getComputedStyle(dd).fontSize, getComputedStyle(dd).fontWeight]).toEqual(['16px', '600']);
        }
        // The long file name wraps inside its column, as in Figma.
        const name = items[0].lastElementChild as HTMLElement;
        expect(name.getBoundingClientRect().height).toBeGreaterThan(24);
        expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
      }
    });
    // Terms and definitions, in reading order.
    const first = within(canvasElement.querySelector<HTMLElement>('[data-list]')!);
    await expect(first.getAllByRole('term').map((t) => t.textContent)).toEqual(EXPORT_DETAILS.map(([label]) => label));
    await expect(first.getAllByRole('definition')[3]).toHaveTextContent('253 B');
  },
});

export const ExportDetailsLight = details('light');
export const ExportDetailsDark = details('dark');

/* ── Rich values ───────────────────────────────────────────────────────────
   A value can be any content: a Tag for a status, a multi-line address.
   Wider than Figma's frame, the two columns share the width. */

export const RichValues: Story = {
  name: 'Rich values',
  render: () => (
    <DescriptionList className="w-160">
      <DescriptionListItem label="Status" value={<Tag status="completed">Completed</Tag>} />
      <DescriptionListItem label="Type" value="Excel" />
      <DescriptionListItem label="Beneficiary" value="Jane Doe, 12 Harbour Road, Valletta, Malta" />
      <DescriptionListItem label="IBAN Account" value="MT84 MALT 0110 0001 2345 MTLC AST0 01S" />
    </DescriptionList>
  ),
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [status] = canvas.getAllByRole('definition');
    await expect(within(status).getByText('Completed')).toBeVisible();
    // (640 − 24) / 2 = 308 a column.
    for (const item of canvasElement.querySelectorAll('dl > div'))
      await expect(item.getBoundingClientRect().width).toBe(308);
  },
};

/* ── Cost detail ───────────────────────────────────────────────────────────
   The Details tab of the new design's cost drawer: two sections, a masked
   IBAN, no partner, and a note. 528 is the medium SideSheet's 576 less its
   24px sides. */

function CostDetails() {
  return (
    <div>
      <DescriptionListSection title="Request">
        <DescriptionList>
          <DescriptionListItem label="Applicant" value="A. Petrou" />
          <DescriptionListItem label="Requester email" value="a.petrou@company.com" />
          <DescriptionListItem label="Invoice number" value="INV-2026-0418" />
          <DescriptionListItem label="Payment method" value="SEPA" />
          <DescriptionListItem label="Currency" value="EUR" />
          <DescriptionListItem label="Partner" value="None" variant="empty" />
        </DescriptionList>
      </DescriptionListSection>
      <DescriptionListSection title="Beneficiary">
        <DescriptionList>
          <DescriptionListItem label="Beneficiary name" value="Seaside Events Ltd" />
          <DescriptionListItem label="Address" value="14 Makariou Ave, Limassol 3030, Cyprus" />
          <DescriptionListItem
            label="IBAN account number"
            value={
              <MaskedValue
                label="IBAN account number"
                value="CY17 0020 0128 0000 0012 0052 7600"
                masked={maskIban('CY17 0020 0128 0000 0012 0052 7600')}
              />
            }
          />
          <DescriptionListItem label="Swift code" value="SEVLCY2L" />
          <DescriptionListItem label="Already paid" value="No" />
          <DescriptionListItem
            label="Notes"
            value={'Deposit for the 24–25 Nov team offsite.\nThe rest is due after the event.'}
            variant="note"
          />
        </DescriptionList>
      </DescriptionListSection>
    </div>
  );
}

const costDetail = (theme: 'light' | 'dark'): Story => ({
  name: `Cost detail — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="w-144 bg-surface-base p-6">
      <CostDetails />
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = {
      subtle: tokenColour('text-subtle'),
      primary: tokenColour('text-primary'),
      rule: tokenColour('stroke-subtle'),
    };
    const canvas = within(canvasElement);
    const request = canvas.getByRole('region', { name: 'Request' });
    const beneficiary = canvas.getByRole('region', { name: 'Beneficiary' });
    await expect(within(request).getByRole('heading', { level: 3 })).toHaveTextContent('Request');
    await waitFor(() => {
      // A rule only between the sections: 28px above it, 24 below.
      expect(getComputedStyle(request).borderTopWidth).toBe('0px');
      const style = getComputedStyle(beneficiary);
      expect([style.borderTopWidth, style.marginTop, style.paddingTop]).toEqual(['1px', '28px', '24px']);
      expect(style.borderTopColor).toBe(want.rule);
      // Two columns.
      const [first, second] = [...request.querySelectorAll('dl > div')].map((el) => el.getBoundingClientRect());
      expect(second.top).toBe(first.top);
      expect(second.left).toBeGreaterThan(first.right);
      // An empty value is quieter; a note is regular and keeps its line break.
      const none = getComputedStyle(within(request).getByText('None'));
      expect([none.color, none.fontWeight]).toEqual([want.subtle, '400']);
      const note = within(beneficiary).getByText(/^Deposit/);
      expect([getComputedStyle(note).color, getComputedStyle(note).fontWeight]).toEqual([want.primary, '400']);
      expect(getComputedStyle(note).whiteSpace).toContain('pre-line');
    });
  },
});

export const CostDetailLight = costDetail('light');
export const CostDetailDark = costDetail('dark');

/* ── One column ────────────────────────────────────────────────────────────
   By the list's own width, not the screen's: 400 is one column and 448 two. */

export const OneColumn: Story = {
  name: 'One column when narrow',
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <DescriptionList className="w-100" data-narrow>
        <DescriptionListItem label="Handled by" value="Maria Kyriakou" />
        <DescriptionListItem label="Reply by" value="Nov 23, 2026" />
      </DescriptionList>
      <DescriptionList className="w-112" data-wide>
        <DescriptionListItem label="Handled by" value="Maria Kyriakou" />
        <DescriptionListItem label="Reply by" value="Nov 23, 2026" />
      </DescriptionList>
    </div>
  ),
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const boxes = (name: string) =>
      [...canvasElement.querySelectorAll(`dl[${name}] > div`)].map((el) => el.getBoundingClientRect());
    await waitFor(() => {
      const narrow = boxes('data-narrow');
      expect(narrow[1].left).toBe(narrow[0].left);
      expect(narrow[1].top - narrow[0].bottom).toBe(16);
      const wide = boxes('data-wide');
      expect(wide[1].top).toBe(wide[0].top);
    });
  },
};

/** On a phone: one column, and nothing runs past the edge. */
export const Mobile: Story = {
  render: () => (
    <div className="bg-surface-base p-4">
      <CostDetails />
    </div>
  ),
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { controls: { disable: true }, chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(window.matchMedia('(max-width: 439px)').matches).toBe(true));
    await waitFor(() => {
      const items = [...canvasElement.querySelectorAll('dl > div')].map((el) => el.getBoundingClientRect());
      expect(new Set(items.map((b) => b.left)).size).toBe(1);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    });
  },
};
