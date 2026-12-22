import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { TextField } from '../text-field';
import { AiBadge, AiPrefillBanner, type AiPrefillStatus } from './AiPrefill';

const meta = {
  title: 'Components/AI pre-fill',
  component: AiPrefillBanner,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Create cost): AI reads a dropped invoice and fills in the form. ' +
          '`AiPrefillBanner` says where the reading is (`reading`, `prefilled`, `failed`), `AiBadge` marks each ' +
          'filled field’s label, and TextInput’s `ai` (also on TextField) tints the field until someone edits it.',
      },
    },
  },
  args: { status: 'prefilled', fileName: 'INV-2026-0418.pdf', fieldCount: 7 },
  decorators: [
    (Story) => (
      <div className="w-2xl max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AiPrefillBanner>;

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

const FIELDS = [
  { id: 'invoice', label: 'Invoice number', value: 'INV-2026-0418' },
  { id: 'beneficiary', label: 'Beneficiary name', value: 'Brightdesk Studio' },
  { id: 'iban', label: 'IBAN account number', value: 'DE89 3704 0044 0532 0130 00' },
] as const;

const label = (text: string, ai: boolean) => (
  <span className="inline-flex items-center gap-2">
    {text}
    {ai && <AiBadge />}
  </span>
);

/* Create cost's invoice step: the first read fails, Try again reads it, the fields fill in and are
   marked AI; editing a field clears its mark, and Dismiss clears them all. The count stays how many
   fields AI filled: it doesn't drop as they're edited (the banner is a live region, so each drop
   would be read out again while someone types). */
function InvoiceFlow({ onDismiss }: { onDismiss: () => void }) {
  const [status, setStatus] = React.useState<AiPrefillStatus | null>('failed');
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [ai, setAi] = React.useState<Record<string, boolean>>({});
  const [filled, setFilled] = React.useState(0);
  const firstField = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (status !== 'reading') return;
    const timer = setTimeout(() => {
      setValues(Object.fromEntries(FIELDS.map((f) => [f.id, f.value])));
      setAi(Object.fromEntries(FIELDS.map((f) => [f.id, true])));
      setFilled(FIELDS.length);
      setStatus('prefilled');
    }, 400);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <div className="flex flex-col gap-6">
      {status && (
        <AiPrefillBanner
          status={status}
          fileName="INV-2026-0418.pdf"
          fieldCount={filled}
          onRetry={() => setStatus('reading')}
          onUseAnotherFile={() => setStatus(null)}
          onDismiss={() => {
            // The banner goes with Dismiss in it, so focus moves to the first field.
            firstField.current?.focus();
            setStatus(null);
            setAi({});
            onDismiss();
          }}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <TextField
            key={f.id}
            ref={f.id === 'invoice' ? firstField : undefined}
            id={`flow-${f.id}`}
            label={label(f.label, !!ai[f.id])}
            ai={!!ai[f.id]}
            value={values[f.id] ?? ''}
            onChange={(e) => {
              setValues({ ...values, [f.id]: e.target.value });
              setAi({ ...ai, [f.id]: false });
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** The banner on its own: pick a `status` in Controls. */
export const Playground: Story = {
  args: { onDismiss: fn(), onRetry: fn(), onUseAnotherFile: fn() },
  play: async ({ canvas, args }) => {
    const banner = canvas.getByRole('status');
    await expect(banner).toHaveTextContent('Pre-filled 7 fields from INV-2026-0418.pdf.');
    await expect(banner).toHaveTextContent('Check them before you submit.');
    await userEvent.click(within(banner).getByRole('button', { name: 'Dismiss' }));
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

/** Failed, Try again, reading, pre-filled; an edit clears a field’s mark, Dismiss clears the rest and moves focus to the first field. */
export const InvoiceToForm: Story = {
  args: { onDismiss: fn() },
  render: (args) => <InvoiceFlow onDismiss={args.onDismiss as () => void} />,
  play: async ({ canvas, args }) => {
    // Failed: a Warning Alert with both ways on.
    const alert = canvas.getByRole('alert');
    await expect(alert).toHaveTextContent('We couldn’t read this invoice');
    await expect(within(alert).getByRole('button', { name: 'Use another file' })).toBeVisible();
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    // Reading: one status, the banner's own (the spinner's is hidden).
    await expect(canvas.getByRole('status')).toHaveTextContent('Reading invoice with AI…');
    await expect(canvas.getAllByRole('status')).toHaveLength(1);

    // Pre-filled: the count and file, and every field marked.
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('Pre-filled 3 fields from INV-2026-0418.pdf.'),
    );
    const invoice = canvas.getByRole('textbox', { name: 'Invoice number filled in by AI' });
    await expect(invoice).toHaveValue('INV-2026-0418');
    await expect(invoice).toHaveAttribute('data-ai', 'true');
    await expect(canvas.getByRole('textbox', { name: 'IBAN account number filled in by AI' })).toHaveAttribute(
      'data-ai',
    );

    // Editing a field clears its mark; the count stays how many AI filled.
    await userEvent.type(invoice, '-A');
    const edited = canvas.getByRole('textbox', { name: 'Invoice number' });
    await expect(edited).not.toHaveAttribute('data-ai');
    await expect(canvas.getByRole('status')).toHaveTextContent('Pre-filled 3 fields');

    // Dismiss: the banner and the marks go; the values stay.
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await expect(args.onDismiss).toHaveBeenCalledOnce();
    await expect(canvas.queryByRole('status')).toBeNull();
    await expect(canvas.getByRole('textbox', { name: 'Beneficiary name' })).toHaveValue('Brightdesk Studio');
    await expect(canvas.queryByText('AI')).toBeNull();
    // Focus moves to the first field, not back to the top of the page.
    await expect(canvas.getByRole('textbox', { name: 'Invoice number' })).toHaveFocus();
  },
};

/* ── The three banners, the badge and the fields, in Light and Dark ───── */

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex flex-col gap-6 rounded-16 bg-surface-elevated p-6">
      <AiPrefillBanner status="reading" />
      <AiPrefillBanner status="prefilled" fileName="INV-2026-0418.pdf" fieldCount={7} onDismiss={() => {}} />
      <AiPrefillBanner status="failed" onRetry={() => {}} onUseAnotherFile={() => {}} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${theme}-ai`} label={label('Invoice number', true)} ai defaultValue="INV-2026-0418" />
        <TextField id={`${theme}-plain`} label="Requester email" defaultValue="andreas@caf.test" />
        <TextField
          id={`${theme}-ai-error`}
          label={label('IBAN account number', true)}
          ai
          defaultValue="DE89 3704"
          error="Enter the full IBAN."
        />
        <TextField
          id={`${theme}-ai-off`}
          label={label('Beneficiary name', true)}
          ai
          defaultValue="Brightdesk"
          disabled
        />
      </div>
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    const want = {
      tint: tokenColour('surface-brand-base'),
      edge: tokenColour('stroke-brand-subtle'),
      faint: tokenColour('surface-brand-faint'),
      strong: tokenColour('text-brand-strong'),
      medium: tokenColour('text-brand-medium'),
      primary: tokenColour('text-primary'),
      aiEdge: tokenColour('stroke-brand-medium'),
      field: tokenColour('stroke-field'),
      warning: tokenColour('accent-warning-tonal-surface-default'),
    };
    await waitFor(() => {
      const [reading, prefilled, failed] = [...canvasElement.querySelectorAll<HTMLElement>('[data-ai-prefill]')];

      // The banner: radius 12, 12 / 16 padding, 12 between, the brand tint with its subtle edge.
      const r = getComputedStyle(reading);
      expect(r.borderRadius).toBe('12px');
      expect(r.paddingTop).toBe('12px');
      expect(r.paddingLeft).toBe('16px');
      expect(r.columnGap).toBe('12px');
      expect(r.backgroundColor).toBe(want.tint);
      expect(r.boxShadow).toContain(want.edge);
      // Reading: brand-strong semibold text; pre-filled: primary text, the brand-medium AI mark.
      expect(getComputedStyle(reading.lastElementChild!).color).toBe(want.strong);
      expect(getComputedStyle(reading.lastElementChild!).fontWeight).toBe('600');
      expect(getComputedStyle(prefilled.querySelector('p')!).color).toBe(want.primary);
      expect(getComputedStyle(prefilled.querySelector('svg')!).color).toBe(want.medium);
      expect(prefilled.lastElementChild).toHaveTextContent('Dismiss');

      // The badge: 20 tall, radius 6, 6px sides, Caption/md-bold, brand-strong on brand-faint.
      const badge = prefilled.querySelector<HTMLElement>('[data-ai-badge]')!;
      const b = getComputedStyle(badge);
      expect(badge.getBoundingClientRect().height).toBe(20);
      expect(b.borderRadius).toBe('6px');
      expect(b.paddingLeft).toBe('6px');
      expect(b.fontSize).toBe('12px');
      expect(b.fontWeight).toBe('700');
      expect(b.color).toBe(want.strong);
      expect(b.backgroundColor).toBe(want.faint);

      // Failed: the Warning Alert.
      expect(failed).toHaveAttribute('role', 'alert');
      expect(getComputedStyle(failed).backgroundColor).toBe(want.warning);

      // Fields: AI has the brand edge and tint; a plain one keeps stroke.field; Error's 2px ring wins.
      const [aiField, plain, aiError] = [...canvasElement.querySelectorAll<HTMLInputElement>('input')];
      expect(getComputedStyle(aiField).backgroundColor).toBe(want.tint);
      expect(getComputedStyle(aiField).boxShadow).toContain(want.aiEdge);
      expect(getComputedStyle(plain).boxShadow).toContain(want.field);
      expect(getComputedStyle(aiError).boxShadow).toContain('0px 0px 0px 2px');
      expect(getComputedStyle(aiError).boxShadow).not.toContain(want.aiEdge);
    });
  },
});

export const StatesLight = grid('light');
export const StatesDark = grid('dark');

/** On a phone: the banners wrap and nothing overflows. */
export const Phone: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AiPrefillBanner status="reading" />
      <AiPrefillBanner status="prefilled" fileName="INV-2026-0418.pdf" fieldCount={7} onDismiss={() => {}} />
      <AiPrefillBanner status="failed" onRetry={() => {}} onUseAnotherFile={() => {}} />
    </div>
  ),
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { chromatic: { viewports: [320] } },
  play: async ({ canvasElement }) => {
    const root = canvasElement.firstElementChild as HTMLElement;
    const right = root.getBoundingClientRect().right;
    for (const el of root.querySelectorAll<HTMLElement>('div, p, button, span')) {
      await expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(right + 0.5);
    }
  },
};
