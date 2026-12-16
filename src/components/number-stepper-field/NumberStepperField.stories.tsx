import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { NumberStepperField } from './NumberStepperField';

const meta = {
  title: 'Components/NumberStepperField',
  component: NumberStepperField,
  parameters: {
    docs: {
      description: {
        component:
          'A labelled NumberStepper, as Create cost’s Repeat schedule draws “Repeat every”: FormField around it, ' +
          'like AmountField. `label`, `required`, `helper` and `error` belong to the field; every other prop, and ' +
          'the ref (the `<input>`), go to the NumberStepper.',
      },
    },
  },
  args: {
    label: 'Repeat every',
    defaultValue: 3,
    min: 1,
    max: 12,
    helper: 'Between 1 and 12.',
    onValueChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NumberStepperField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The label names the spinbutton; the helper describes it. A click on the label focuses the field. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    const input = canvas.getByRole('spinbutton', { name: 'Repeat every' });
    await expect(input).toHaveAccessibleDescription('Between 1 and 12.');
    await userEvent.click(canvas.getByText('Repeat every'));
    await expect(input).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4);
  },
};

/** Error: the message replaces the helper and the field is `aria-invalid`. */
export const ErrorState: Story = {
  name: 'Error',
  args: { required: true, defaultValue: null, error: 'Enter how often it repeats.' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton', { name: /^Repeat every/ });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAttribute('required');
    await expect(input).toHaveAccessibleDescription('Enter how often it repeats.');
  },
};

/** Disabled: the field and both buttons. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton', { name: 'Repeat every' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Increase' })).toBeDisabled();
  },
};
