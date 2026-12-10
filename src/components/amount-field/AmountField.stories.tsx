import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { AmountField } from './AmountField';

const meta = {
  title: 'Components/AmountField',
  component: AmountField,
  parameters: {
    docs: {
      description: {
        component:
          'From the new CAF design (Dec 2026, “Amount”): a labelled AmountInput with a helper or an error, as TextField ' +
          'is a labelled TextInput.',
      },
    },
  },
  args: { label: 'Amount you received', currency: 'EUR', placeholder: '0.00', onChange: fn() },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AmountField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The label names the input; clicking it focuses the input. */
export const Playground: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('Amount you received'));
    const input = canvas.getByRole('textbox', { name: 'Amount you received' });
    await expect(input).toHaveFocus();
    await expect(input).toHaveAccessibleDescription('EUR');
  },
};

/** The design's example: the helper says how the amount compares with the invoice. */
export const WithHelper: Story = {
  args: { defaultValue: '1,450.00', helper: 'That’s EUR 50.00 less than the invoice.' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Amount you received' });
    await expect(input).toHaveAccessibleDescription(expect.stringContaining('EUR'));
    await expect(input).toHaveAccessibleDescription(expect.stringContaining('That’s EUR 50.00 less than the invoice.'));
  },
};

/** `error` replaces the helper and marks the input invalid. */
export const WithError: Story = {
  args: { defaultValue: '14,500.00', required: true, error: 'This is more than the invoice total of EUR 1,500.00.' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: /Amount you received/ });
    await expect(input).toBeInvalid();
    await expect(input).toBeRequired();
    await expect(input).toHaveAccessibleDescription(expect.stringContaining('more than the invoice total'));
  },
};

/** Disabled: the field's disabled look, the code in text.disabled. */
export const Disabled: Story = {
  args: { defaultValue: '1,450.00', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Amount you received' })).toBeDisabled();
  },
};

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

/* ── Status icons, as on TextField: an alert with an error, a check when valid ── */

const status = (theme: 'light' | 'dark'): Story => ({
  name: `Status — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex w-80 flex-col gap-6">
      <AmountField label="Too much" currency="EUR" defaultValue="14,500.00" error="This is more than the invoice total." />
      <AmountField label="Matches" currency="EUR" defaultValue="1,500.00" valid helper="Same as the invoice total." />
    </div>
  ),
  globals: { theme },
  parameters: { controls: { disable: true } },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvas }) => {
    const want = {
      critical: tokenColour('accent-critical-tonal-content-default'),
      success: tokenColour('accent-success-tonal-content-default'),
      successBorder: tokenColour('accent-success-outline-border-default'),
    };
    const over = canvas.getByRole('textbox', { name: 'Too much' });
    const match = canvas.getByRole('textbox', { name: 'Matches' });
    await waitFor(() => {
      for (const [input, state, colour] of [
        [over, 'invalid', want.critical],
        [match, 'valid', want.success],
      ] as const) {
        // The icon sits beside AmountInput's wrapper, 12px from the input's end, centred on it.
        const icon = input.parentElement!.parentElement!.querySelector<HTMLElement>('[data-field-status]')!;
        expect(icon.dataset.fieldStatus).toBe(state);
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(getComputedStyle(icon).color).toBe(colour);
        const [box, glyph] = [input.getBoundingClientRect(), icon.getBoundingClientRect()];
        expect(box.right - glyph.right).toBe(12);
        expect(Math.abs(glyph.top + glyph.height / 2 - (box.top + box.height / 2))).toBeLessThan(1);
        // The number stops short of the icon; the currency keeps its 48px start.
        expect(getComputedStyle(input).paddingRight).toBe('40px');
        expect(getComputedStyle(input).paddingLeft).toBe('48px');
      }
      expect(getComputedStyle(match).boxShadow).toContain(`${want.successBorder} 0px 0px 0px 1px inset`);
      expect(match).not.toHaveAttribute('aria-invalid');
    });
  },
});

export const StatusLight = status('light');
export const StatusDark = status('dark');
