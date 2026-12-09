import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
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
