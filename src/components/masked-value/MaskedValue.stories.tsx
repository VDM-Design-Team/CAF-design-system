import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../button';
import { MaskedValue, maskIban } from './MaskedValue';

const IBAN = 'CY17 0020 0128 0000 0012 0052 7600';
const NEXT_IBAN = 'DE89 3704 0044 0532 0130 00';

const meta = {
  title: 'Components/MaskedValue',
  component: MaskedValue,
  parameters: {
    docs: {
      description: {
        component:
          'A value that stays hidden until someone presses Show, such as the IBAN in Cost detail. While it is hidden ' +
          'only `masked` is on the page. It hides again when `value` changes; to hide it for every record, also when two share a value, give it the record’s id as `key`. Use it as a `DescriptionListItem`’s ' +
          '`value`; it takes the type style of the text around it. `maskIban` makes the masked form of an IBAN. ' +
          'It guards against someone looking at the screen; a user who mustn’t have the value shouldn’t be sent it.',
      },
    },
  },
  args: { value: IBAN, masked: maskIban(IBAN), label: 'IBAN account number' },
  render: (args) => (
    <p className="text-body-md-semibold text-text-primary">
      <MaskedValue {...args} />
    </p>
  ),
} satisfies Meta<typeof MaskedValue>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Show puts the full value on the page, Hide takes it off; focus stays on the button. */
export const ShowAndHide: Story = {
  name: 'Show and hide',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('CY17 •••• •••• •••• 7600')).toBeVisible();
    // Screen readers hear words for the bullets, and the full value isn't in the HTML.
    await expect(canvas.getByText('CY17 hidden 7600')).toBeInTheDocument();
    await expect(canvasElement.innerHTML).not.toContain('0052');
    const button = canvas.getByRole('button', { name: 'Show IBAN account number' });
    await userEvent.click(button);
    await expect(canvas.getByText(IBAN)).toBeVisible();
    await expect(button).toHaveAccessibleName('Hide IBAN account number');
    await expect(button).toHaveFocus();
    await expect(canvas.queryByText(/•/)).toBeNull();
    await userEvent.keyboard('{Enter}');
    await expect(canvasElement.innerHTML).not.toContain('0052');
    await expect(button).toHaveAccessibleName('Show IBAN account number');
  },
};

function NextCost() {
  const [value, setValue] = React.useState(IBAN);
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-body-md-semibold text-text-primary">
        <MaskedValue value={value} masked={maskIban(value)} label="IBAN account number" />
      </p>
      <Button size="small" variant="outlined" onClick={() => setValue(value === IBAN ? NEXT_IBAN : IBAN)}>
        Other cost
      </Button>
    </div>
  );
}

/** Going to another cost hides its IBAN, and the first one is hidden again on the way back. */
export const HidesOnChange: Story = {
  name: 'Hides when the value changes',
  render: () => <NextCost />,
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Show/ }));
    await expect(canvas.getByText(IBAN)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Other cost' }));
    await expect(canvas.getByText('DE89 •••• •••• •••• 3000')).toBeVisible();
    await expect(canvasElement.innerHTML).not.toContain('0532');
    await userEvent.click(canvas.getByRole('button', { name: 'Other cost' }));
    await expect(canvas.getByText('CY17 •••• •••• •••• 7600')).toBeVisible();
  },
};

/** In a narrow column the full IBAN wraps, and Hide follows its last characters. */
export const Wraps: Story = {
  render: (args) => (
    <p className="w-64 text-body-md-semibold text-text-primary">
      <MaskedValue {...args} />
    </p>
  ),
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    await userEvent.click(button);
    const lines = [...canvas.getByText(IBAN).getClientRects()];
    await expect(lines.length).toBe(2);
    const hide = button.getBoundingClientRect();
    await expect(hide.top).toBeGreaterThanOrEqual(lines[1].top - 1);
    await expect(hide.top).toBeLessThan(lines[1].bottom);
    await expect(hide.left).toBeGreaterThanOrEqual(lines[1].right);
  },
};

/** `maskIban`: always three groups of bullets, so the length isn't given away; too short to mask is hidden whole. */
export const MaskIban: Story = {
  name: 'maskIban',
  parameters: { controls: { disable: true } },
  play: async () => {
    await expect(maskIban(IBAN)).toBe('CY17 •••• •••• •••• 7600');
    await expect(maskIban('NO9386011117947')).toBe('NO93 •••• •••• •••• 7947');
    await expect(maskIban('CY17 0020')).toBe('•••• •••• ••••');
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

const STATES = [
  { name: 'Hidden', id: undefined },
  { name: 'Hover', id: 'hover' },
  { name: 'Focus', id: 'focus' },
  { name: 'Shown', id: 'shown' },
] as const;

const states = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    <div className="flex w-116 flex-col gap-4 bg-surface-base p-6">
      {STATES.map(({ name, id }) => (
        <div key={name} data-state={id}>
          <p className="text-caption-md-medium text-text-secondary">{name}</p>
          <p className="text-body-md-semibold text-text-primary">
            <MaskedValue value={IBAN} masked={maskIban(IBAN)} label={`IBAN account number (${name})`} />
          </p>
        </div>
      ))}
    </div>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    pseudo: { rootSelector: 'body', hover: '[data-state="hover"] button', focusVisible: '[data-state="focus"] button' },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /\(Shown\)/ }));
    await expect(within(canvasElement).getByText(IBAN)).toBeVisible();
    (document.activeElement as HTMLElement | null)?.blur();
  },
  // Pseudo-states are applied after play.
  afterEach: async ({ canvasElement }) => {
    const want = {
      link: tokenColour('text-link-default'),
      hover: tokenColour('text-link-hover'),
      ring: tokenColour('stroke-focused'),
    };
    const style = (id: string) => getComputedStyle(canvasElement.querySelector(`[data-state="${id}"] button`)!);
    await waitFor(() => {
      expect([style('shown').color, style('shown').textDecorationLine]).toEqual([want.link, 'underline']);
      expect([style('hover').color, style('hover').textDecorationLine]).toEqual([want.hover, 'none']);
      expect([style('focus').outlineColor, style('focus').outlineWidth]).toEqual([want.ring, '2px']);
      // The target is 24px high.
      const target = getComputedStyle(canvasElement.querySelector('[data-state="shown"] button')!, '::before');
      expect(target.height).toBe('24px');
    });
  },
});

export const StatesLight = states('light');
export const StatesDark = states('dark');
