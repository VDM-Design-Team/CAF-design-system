import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../button';
import { ModalDialog } from '../modal-dialog';
import { Toast, TOAST_TYPES } from './Toast';
import { TOAST_DURATION, ToastProvider, useToast, type ToastOptions } from './ToastProvider';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  parameters: {
    docs: {
      description: {
        component:
          'The transient notification after Save, Upload or Export, in the new CAF design’s look: a dark card in both ' +
          'themes, radius 12. `type`: `info` (default), `success`, `warning` or `error`; it sets the icon and its ' +
          'colour. `action` (default “Undo”) with `showAction` is a pill button; `onAction` runs when it’s pressed. ' +
          'The X calls `onDismiss`.\n\n' +
          'Raise toasts with `useToast()` under one `ToastProvider` (code only, from pattern 12): they stack at the ' +
          'bottom right in an `aria-live="polite"` region named “Notifications”. Info and Success close after 5 seconds; ' +
          'Warning, Error and any toast with an action stay until dismissed. The timer pauses on hover and while focus is ' +
          'inside the toast.',
      },
    },
  },
  args: { message: 'Notification message.', onDismiss: fn(), onAction: fn() },
  argTypes: { type: { control: 'select', options: TOAST_TYPES } },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The X and the action call their handlers. */
export const Playground: Story = {
  args: { type: 'error', message: 'Upload failed. Check your connection and try again.', showAction: true, action: 'Retry' },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(args.onAction).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
  },
};

/* ── Every type × action, and the X on hover, in Light and Dark ───────────
   Hover is forced on the X and the action with storybook-addon-pseudo-states.
   The card is dark in both themes, so every token is its Dark value. */

/* The icon colour per type. The card, message, action and X are the same for every type. */
const ICON_BOUND = {
  info: 'accent-info-tonal-content-default',
  success: 'accent-success-tonal-content-default',
  warning: 'accent-warning-tonal-content-default',
  error: 'accent-critical-tonal-content-default',
} as const;

/* The toast is a dark card in both themes (it carries the `dark` class), so its tokens are measured
   inside a `.dark` element. Measure before waitFor, never inside it: the probe is a DOM mutation, and
   waitFor reruns its callback on every mutation. */
function inDark<T>(read: (probe: HTMLElement) => T, setup: (probe: HTMLElement) => void) {
  const scope = document.createElement('div');
  scope.className = 'dark';
  const probe = document.createElement('div');
  setup(probe);
  scope.append(probe);
  document.body.append(scope);
  const value = read(probe);
  scope.remove();
  return value;
}
/* A token's computed colour inside the toast. */
function tokenColour(token: string) {
  return inDark(
    (probe) => getComputedStyle(probe).color,
    (probe) => (probe.style.color = `var(--color-${token})`),
  );
}
/* The box-shadow utility classes compose to (see Popover's stories): Tailwind inlines a theme
   shadow into its utility, so compare against the utilities, not the `--shadow-*` variable. */
function utilityShadow(className: string) {
  return inDark(
    (probe) => getComputedStyle(probe).boxShadow,
    (probe) => (probe.className = className),
  );
}

const COLUMNS = [
  { key: 'off', heading: 'Show Action off' },
  { key: 'on', heading: 'Show Action on' },
  { key: 'action-hover', heading: 'Action State=Hover' },
  { key: 'hover', heading: 'X, Hover' },
] as const;

const MESSAGE = {
  info: 'Export started. It will appear in Exports when it’s ready.',
  success: 'Cost saved.',
  warning: '3 rows were skipped because the currency is disabled.',
  error: 'Upload failed. Check your connection and try again.',
} as const;

const label = (s: string) => s[0].toUpperCase() + s.slice(1);

const grid = (theme: 'light' | 'dark'): Story => ({
  name: `Types — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => (
    // No colour transition in the grid, so the check reads the end colour, not a frame of the fade.
    <table className="border-separate border-spacing-4 text-left [&_button]:transition-none">
      <thead>
        <tr>
          <th scope="col" className="text-caption-md-medium text-text-secondary">
            Type
          </th>
          {COLUMNS.map(({ key, heading }) => (
            <th key={key} scope="col" className="text-caption-md-medium text-text-secondary">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {TOAST_TYPES.map((type) => (
          <tr key={type}>
            <th scope="row" className="pr-4 text-caption-md-medium text-text-secondary">
              {label(type)}
            </th>
            {COLUMNS.map(({ key }) => (
              <td key={key} className="align-top">
                <Toast
                  type={type}
                  message={MESSAGE[type]}
                  showAction={key === 'on' || key === 'action-hover'}
                  action={type === 'error' ? 'Retry' : 'Undo'}
                  data-type={type}
                  data-column={key}
                  data-pseudo={key === 'off' || key === 'on' ? undefined : key}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
  globals: { theme },
  parameters: {
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    // The forced Hover goes on the X, or on the action, inside the marked toast.
    pseudo: {
      rootSelector: 'body',
      hover: ['[data-pseudo="hover"] [data-toast-dismiss]', '[data-pseudo="action-hover"] [data-toast-action]'],
    },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced Hover on
  // STORY_RENDERED, which comes after play (see Button's stories).
  afterEach: async ({ canvasElement }) => {
    const icon = Object.fromEntries(Object.entries(ICON_BOUND).map(([type, token]) => [type, tokenColour(token)]));
    const want = {
      fill: tokenColour('surface-elevated'),
      stroke: tokenColour('stroke-subtle'),
      shadow: utilityShadow('shadow-elevation-3 inset-ring inset-ring-stroke-subtle'),
      message: tokenColour('text-primary'),
      actionFill: tokenColour('neutral-tonal-surface-default'),
      actionFillHover: tokenColour('neutral-tonal-surface-hover'),
      action: tokenColour('neutral-tonal-content-default'),
      actionHover: tokenColour('neutral-tonal-content-hover'),
      glyph: tokenColour('text-secondary'),
      glyphHover: tokenColour('text-primary'),
      hover: tokenColour('action-secondary-surface-hover'),
      none: 'rgba(0, 0, 0, 0)',
    };
    await waitFor(
      () => {
        const toasts = canvasElement.querySelectorAll<HTMLElement>('[data-type]');
        expect(toasts).toHaveLength(TOAST_TYPES.length * COLUMNS.length);
        for (const el of toasts) {
          const style = getComputedStyle(el);
          expect(style.backgroundColor).toBe(want.fill);
          // 1px inside stroke.subtle (an inset ring), with Elevation 3 and nothing else.
          expect(style.boxShadow).toContain(`${want.stroke} 0px 0px 0px 1px inset`);
          expect(style.boxShadow).toBe(want.shadow);
          expect(el).toHaveClass('dark');
          expect(style.borderRadius).toBe('12px');
          expect(style.padding).toBe('12px 16px');
          const [glyph] = el.querySelectorAll('svg');
          expect(getComputedStyle(glyph).color).toBe(icon[el.dataset.type!]);
          expect(glyph.getBoundingClientRect().width).toBe(20);
          expect(getComputedStyle(el.querySelector('p')!).color).toBe(want.message);
          // Action: a 32px pill in neutral.tonal; Hover takes its hover fill and label.
          const action = el.querySelector<HTMLElement>('[data-toast-action]');
          expect(action !== null).toBe(el.dataset.column === 'on' || el.dataset.column === 'action-hover');
          if (action) {
            const actionHovered = el.dataset.pseudo === 'action-hover';
            expect(getComputedStyle(action).color).toBe(actionHovered ? want.actionHover : want.action);
            expect(getComputedStyle(action).backgroundColor).toBe(actionHovered ? want.actionFillHover : want.actionFill);
            expect(action.getBoundingClientRect().height).toBe(32);
          }
          const dismiss = el.querySelector<HTMLElement>('[data-toast-dismiss]')!;
          const hovered = el.dataset.pseudo === 'hover';
          expect(getComputedStyle(dismiss.querySelector('svg')!).color).toBe(hovered ? want.glyphHover : want.glyph);
          expect(getComputedStyle(dismiss).backgroundColor).toBe(hovered ? want.hover : want.none);
        }
      },
      { timeout: 3000 },
    );
  },
});

export const TypesLight = grid('light');
export const TypesDark = grid('dark');

/* ── The host: ToastProvider and useToast ──────────────────────────────────
   Toasts are fixed to the viewport's bottom right, so these stories are kept
   off the docs page, where they'd cover the other stories. */

/** Raises `toasts` once, on mount, so the stack renders open (and Chromatic snapshots it). */
function RaiseOnMount({ toasts }: { toasts: ToastOptions[] }) {
  const { toast } = useToast();
  const raised = React.useRef(false);
  React.useEffect(() => {
    if (raised.current) return;
    raised.current = true;
    for (const options of toasts) toast(options);
  }, [toast, toasts]);
  return null;
}

/** Buttons that raise toasts, as the screens would after Save, Export or Upload. */
function Triggers() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap items-start gap-2 p-4">
      <Button onClick={() => toast({ type: 'success', message: 'Cost saved.' })}>Save cost</Button>
      <Button
        variant="outlined"
        onClick={() => toast({ type: 'info', message: 'Export started. It will appear in Exports when it’s ready.' })}
      >
        Export
      </Button>
      <Button variant="outlined" onClick={() => toast({ type: 'error', message: 'Upload failed.' })}>
        Upload
      </Button>
      <Button variant="outlined" onClick={() => toast({ type: 'success', message: 'Draft saved.', duration: 300 })}>
        Quick save
      </Button>
    </div>
  );
}

/* Pattern 12's four toasts. Info and Success get `duration: null` here only so the snapshot is stable. */
const PATTERN_12: ToastOptions[] = [
  { type: 'success', message: 'Cost saved.', duration: null },
  { type: 'info', message: 'Export started. It will appear in Exports when it’s ready.', duration: null },
  { type: 'warning', message: '3 rows were skipped because the currency is disabled.' },
  { type: 'error', message: 'Upload failed. Check your connection and try again.', showAction: true, action: 'Retry' },
];

/**
 * Pattern 12’s stack, open. The X closes a toast; when focus was on it, focus moves to the next toast’s X.
 * The stack is the live region, named “Notifications”.
 */
export const Stack: Story = {
  render: () => (
    <ToastProvider>
      <RaiseOnMount toasts={PATTERN_12} />
      <Triggers />
    </ToastProvider>
  ),
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  tags: ['!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = screen.getByRole('region', { name: 'Notifications' });
    await expect(region).toHaveAttribute('aria-live', 'polite');
    await waitFor(() => expect(region.querySelectorAll('[data-toast-id]')).toHaveLength(4));
    const stack = within(region);

    // Stacked bottom right, in the order raised, 12px apart.
    const items = [...region.querySelectorAll<HTMLElement>('[data-toast-id]')];
    // Each ends with the X's tooltip text, "Dismiss" (hidden until hover, and from screen readers).
    await expect(items.map((t) => t.textContent)).toEqual(
      PATTERN_12.map((t) => `${t.message}${t.action ?? ''}Dismiss`),
    );
    const [first, second] = items.map((t) => t.getBoundingClientRect());
    await expect(second.top - first.bottom).toBeCloseTo(12, 1);
    await expect(document.documentElement.clientWidth - first.right).toBeCloseTo(16, 1);

    // Warning and Error, and anything with an action, have no timer.
    await expect(items[2]).not.toHaveAttribute('data-duration');
    await expect(items[3]).not.toHaveAttribute('data-duration');

    // Dismiss with the keyboard: focus moves on to the next toast's X.
    const xs = stack.getAllByRole('button', { name: 'Dismiss' });
    xs[1].focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(region.querySelectorAll('[data-toast-id]')).toHaveLength(3));
    await expect(region).not.toHaveTextContent('Export started.');
    await expect(region.querySelectorAll('[data-toast-id]')[1].querySelector('[data-toast-dismiss]')).toHaveFocus();

    // Dismiss with a click.
    await userEvent.click(stack.getAllByRole('button', { name: 'Dismiss' })[0]);
    await waitFor(() => expect(region.querySelectorAll('[data-toast-id]')).toHaveLength(2));
    await expect(region).not.toHaveTextContent('Cost saved.');

    // A new toast joins the end of the stack.
    await userEvent.click(canvas.getByRole('button', { name: 'Upload' }));
    await waitFor(() => expect(region.querySelectorAll('[data-toast-id]')).toHaveLength(3));
    await expect(region.querySelectorAll('[data-toast-id]')[2]).toHaveTextContent('Upload failed.');
  },
};

/**
 * The timer. Info and Success close after 5 seconds (`TOAST_DURATION`); Error stays until its X is pressed. Hovering
 * a toast pauses its timer, and leaving resumes it. “Quick save” uses a 300ms timer so the test doesn’t wait 5 seconds.
 */
export const Timer: Story = {
  render: () => (
    <ToastProvider>
      <Triggers />
    </ToastProvider>
  ),
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  tags: ['!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The live region is in the page before any toast, empty.
    const region = screen.getByRole('region', { name: 'Notifications' });
    await expect(region).toBeEmptyDOMElement();
    const toasts = () => [...region.querySelectorAll<HTMLElement>('[data-toast-id]')];

    await userEvent.click(canvas.getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(toasts()).toHaveLength(1));
    await expect(toasts()[0]).toHaveAttribute('data-duration', String(TOAST_DURATION));
    await expect(toasts()[0]).toHaveAttribute('data-paused', 'false');
    // The X closes it before its 5 seconds are up.
    await userEvent.click(within(toasts()[0]).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(toasts()).toHaveLength(0));

    await userEvent.click(canvas.getByRole('button', { name: 'Upload' }));
    await waitFor(() => expect(toasts()).toHaveLength(1));
    await expect(toasts()[0]).not.toHaveAttribute('data-duration');

    // A timed toast closes itself.
    await userEvent.click(canvas.getByRole('button', { name: 'Quick save' }));
    await waitFor(() => expect(region).toHaveTextContent('Draft saved.'));
    await waitFor(() => expect(region).not.toHaveTextContent('Draft saved.'), { timeout: 2000 });

    // Hover pauses it; leaving resumes it.
    await userEvent.click(canvas.getByRole('button', { name: 'Quick save' }));
    await waitFor(() => expect(region).toHaveTextContent('Draft saved.'));
    const quick = toasts().find((t) => t.textContent?.includes('Draft saved.'))!;
    await userEvent.hover(quick);
    await waitFor(() => expect(quick).toHaveAttribute('data-paused', 'true'));
    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(region).toHaveTextContent('Draft saved.');
    await userEvent.unhover(quick);
    await waitFor(() => expect(region).not.toHaveTextContent('Draft saved.'), { timeout: 2000 });

    // Error stays until its X is pressed.
    await expect(region).toHaveTextContent('Upload failed.');
    await userEvent.click(within(region).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(toasts()).toHaveLength(0));
  },
};

/** `useToast()` outside a `ToastProvider` throws: a toast without the live region would be silent. */
export const NeedsProvider: Story = {
  render: () => {
    function Probe() {
      try {
        useToast();
        return <p className="text-body-sm-regular">No error</p>;
      } catch (error) {
        return <p className="text-body-sm-regular">{(error as Error).message}</p>;
      }
    }
    return <Probe />;
  },
  parameters: { controls: { disable: true } },
  tags: ['!autodocs'],
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/useToast\(\) needs a <ToastProvider>/)).toBeInTheDocument();
  },
};

/* ── Over a dialog ─────────────────────────────────────────────────────────── */

function SaveInDialog() {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(true);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Edit cost centre
      </Button>
      <ModalDialog open={open} onClose={() => setOpen(false)} title="Edit cost centre">
        <Button onClick={() => toast({ type: 'success', message: 'Draft saved.', duration: null })}>Save draft</Button>
      </ModalDialog>
    </>
  );
}

/**
 * A toast raised while a dialog is open shows above the dialog's scrim and is
 * still announced: the stack is on `<body>`, in the top layer, and the dialog
 * leaves the live region out when it makes the page inert.
 */
export const OverADialog: Story = {
  render: () => (
    <ToastProvider>
      <SaveInDialog />
    </ToastProvider>
  ),
  parameters: { controls: { disable: true } },
  // An open dialog covers the docs page and makes it inert.
  tags: ['!autodocs'],
  play: async () => {
    const dialog = await screen.findByRole('dialog', { name: 'Edit cost centre' });
    const region = screen.getByRole('region', { name: 'Notifications' });
    await expect(region.parentElement).toBe(document.body);
    await expect(region.matches(':popover-open')).toBe(true);
    // Not inert, so a screen reader still hears it.
    await expect(region.closest('[inert]')).toBeNull();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Save draft' }));
    const message = await within(region).findByText('Draft saved.');
    const toast = message.closest<HTMLElement>('[data-toast-id]')!;
    // On top: the point at the toast's centre hits the toast, not the scrim.
    await waitFor(() => {
      const box = toast.getBoundingClientRect();
      expect(toast.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(true);
    });
    // The dialog stays open, with focus still inside it.
    await expect(dialog).toBeVisible();
    await expect(dialog.contains(document.activeElement)).toBe(true);
  },
};
