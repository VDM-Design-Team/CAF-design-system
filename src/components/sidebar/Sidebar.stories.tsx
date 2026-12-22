import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { Icon, type IconName } from '../icon';
import { Logo } from '../logo';
import { Sidebar, SidebarGroup, SidebarLink } from './Sidebar';

/* The admin sidebar's groups, as the new design draws them. */
const GROUPS: { label: string; links: { label: string; icon: IconName; count?: number; countLabel?: string }[] }[] = [
  {
    label: 'Costs',
    links: [
      { label: 'Costs', icon: 'currency-circle-dollar' },
      { label: 'Recurring costs', icon: 'arrows-clockwise' },
      { label: 'Drafts', icon: 'note-pencil' },
      { label: 'Bulk upload', icon: 'upload' },
      { label: 'Disputes', icon: 'warning-circle', count: 2, countLabel: '2 to reply to' },
    ],
  },
  {
    label: 'Manage',
    links: [
      { label: 'Cost centers', icon: 'tag' },
      { label: 'Partners', icon: 'files' },
      { label: 'Users', icon: 'user' },
      { label: 'Contacts', icon: 'user' },
    ],
  },
  {
    label: 'System',
    links: [
      { label: 'Announcements', icon: 'bell' },
      { label: 'Exports', icon: 'download-simple' },
    ],
  },
];

function AdminSidebar({
  current = 'Costs',
  hover,
  focus,
  mobileMenu = false,
}: {
  current?: string;
  hover?: string;
  focus?: string;
  mobileMenu?: boolean;
}) {
  return (
    <Sidebar
      aria-label="App navigation"
      mobileMenu={mobileMenu}
      className={mobileMenu ? 'lg:min-h-screen' : 'min-h-screen'}
      header={
        <a
          href="#home"
          aria-label="CAF home"
          className="inline-flex rounded-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-sidebar-content-selected"
        >
          <Logo inverse aria-hidden className="h-8" />
        </a>
      }
      footer={
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-label-md-semibold text-neutral-sidebar-content-selected">Maria Kyriakou</span>
          <span className="text-caption-md-regular">Admin</span>
        </span>
      }
    >
      {GROUPS.map((group) => (
        <SidebarGroup key={group.label} label={group.label}>
          {group.links.map((link) => (
            <SidebarLink
              key={link.label}
              href={`#${link.label.toLowerCase().replace(/ /g, '-')}`}
              active={link.label === current}
              icon={<Icon name={link.icon} />}
              count={link.count}
              countLabel={link.countLabel}
              data-pseudo={link.label === hover ? 'hover' : link.label === focus ? 'focus-visible' : undefined}
            >
              {link.label}
            </SidebarLink>
          ))}
        </SidebarGroup>
      ))}
    </Sidebar>
  );
}

/* Below 1024px Sidebar is a bar with a Menu button, and Storybook's canvas can be narrower than that beside its
   own sidebar. The desktop stories set a width where the sidebar shows; Chromatic and test:static use 1280. */
const DESKTOP_VIEWPORTS = {
  desktop: { name: 'Desktop (1280)', styles: { width: '1280px', height: '900px' }, type: 'desktop' },
} as const;
const DESKTOP = { value: 'desktop', isRotated: false } as const;

/* Switching stories in Storybook resizes the canvas while the next story already runs: wait for its width. */
const canvasIs = (size: 'desktop' | 'mobile') =>
  waitFor(() => expect(window.matchMedia('(min-width: 64rem)').matches).toBe(size === 'desktop'));

const meta = {
  title: 'Components/Sidebar',
  component: Sidebar,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The dark app navigation down the left of the signed-in app, new with the CAF design refresh. ' +
          'Dark in both themes: `neutral.sidebar.*` is slate-900 in Light and slate-950 in Dark. ' +
          '`header` holds the home link with `<Logo inverse>`, `footer` the account, and `children` the SidebarGroups ' +
          '(a visible heading and a list of SidebarLinks). `active` marks the current page with the selected pair; `count` and `countLabel` ' +
          'put a number at its end. With `mobileMenu` (opt-in until the next major release), below 1024px it is a bar across ' +
          'the top with a Menu button that opens the groups in place; stack the layout around it at the same width ' +
          '(`flex flex-col lg:flex-row`). Without it, it is 256 wide at every width, as before.',
      },
    },
  },
  args: { 'aria-label': 'App navigation' },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  globals: { viewport: DESKTOP },
  parameters: { viewport: { options: DESKTOP_VIEWPORTS } },
  render: () => <AdminSidebar />,
  play: async ({ canvas }) => {
    await canvasIs('desktop');
    await expect(canvas.getByRole('complementary', { name: 'App navigation' })).toBeInTheDocument();
    await expect(canvas.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    // Each group is a list named by its heading.
    for (const { label, links } of GROUPS) {
      await expect(canvas.getByRole('heading', { name: label })).toBeInTheDocument();
      await expect(canvas.getByRole('list', { name: label }).querySelectorAll('li')).toHaveLength(links.length);
    }
    await expect(canvas.getByRole('link', { name: 'Costs' })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('link', { name: 'Drafts' })).not.toHaveAttribute('aria-current');
    await expect(canvas.getByRole('link', { name: 'CAF home' })).toBeInTheDocument();
    // The count is read as words, and there is no Menu button on a wide screen.
    await expect(canvas.getByRole('link', { name: 'Disputes 2 to reply to' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Menu' })).toBeNull();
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

/* Default, Hover (forced on Drafts), Focus (forced on Partners) and Current (Costs), in each theme. */
const states = (theme: 'light' | 'dark'): Story => ({
  name: `States — ${theme === 'light' ? 'Light' : 'Dark'}`,
  render: () => <AdminSidebar hover="Drafts" focus="Partners" />,
  globals: { theme, viewport: DESKTOP },
  parameters: {
    viewport: { options: DESKTOP_VIEWPORTS },
    controls: { disable: true },
    // rootSelector: Vitest doesn't render into #storybook-root, the addon's default.
    pseudo: { rootSelector: 'body', hover: ['[data-pseudo="hover"]'], focusVisible: ['[data-pseudo="focus-visible"]'] },
  },
  // The theme is set on <html>, so a Dark grid would flip the whole docs page.
  tags: theme === 'dark' ? ['!autodocs'] : [],
  // Checked in afterEach, not play: pseudo-states applies the forced Hover on
  // STORY_RENDERED, which comes after play (see Button's stories).
  afterEach: async ({ canvas }) => {
    await canvasIs('desktop');
    const want = {
      surface: tokenColour('neutral-sidebar-surface-default'),
      content: tokenColour('neutral-sidebar-content-default'),
      selected: tokenColour('neutral-sidebar-surface-selected'),
      selectedContent: tokenColour('neutral-sidebar-content-selected'),
      badge: tokenColour('neutral-sidebar-surface-badge'),
      badgeContent: tokenColour('neutral-sidebar-content-badge'),
    };
    // The ring must stay light on the dark sidebar in both themes (rule 8, 3:1).
    const ring = want.selectedContent;
    await waitFor(() => {
      const aside = getComputedStyle(canvas.getByRole('complementary', { name: 'App navigation' }));
      expect(aside.backgroundColor).toBe(want.surface);
      const link = (name: string) => getComputedStyle(canvas.getByRole('link', { name }));
      // Default: no fill, the sidebar's content colour.
      expect(link('Bulk upload').backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(link('Bulk upload').color).toBe(want.content);
      // Hover and Current: the selected pair.
      for (const name of ['Drafts', 'Costs']) {
        expect(link(name).backgroundColor).toBe(want.selected);
        expect(link(name).color).toBe(want.selectedContent);
      }
      // Focus: a 2px ring, 2px out, in the sidebar's selected content colour.
      const focused = link('Partners');
      expect(focused.outlineStyle).toBe('solid');
      expect(focused.outlineWidth).toBe('2px');
      expect(focused.outlineOffset).toBe('2px');
      expect(focused.outlineColor).toBe(ring);
      expect(link('Bulk upload').outlineStyle).toBe('none');
      // The count: a 20px pill at the end of the link, inside its 12px padding.
      const disputes = canvas.getByRole('link', { name: 'Disputes 2 to reply to' });
      const pill = disputes.lastElementChild!;
      expect(getComputedStyle(pill).backgroundColor).toBe(want.badge);
      expect(getComputedStyle(pill).color).toBe(want.badgeContent);
      expect(pill.getBoundingClientRect().height).toBe(20);
      expect(disputes.getBoundingClientRect().right - pill.getBoundingClientRect().right).toBeCloseTo(12, 0);
    });
  },
});

export const StatesLight = states('light');
export const StatesDark = states('dark');

/* ── Below 1024px, without mobileMenu: as before ────────────────────────── */

/** Without `mobileMenu`, nothing changes for an app that has the page beside the sidebar: 256 wide below 1024px too. */
export const TabletWithoutMobileMenu: Story = {
  name: 'Tablet, without mobileMenu',
  globals: { viewport: { value: 'tablet', isRotated: false } },
  parameters: { controls: { disable: true }, chromatic: { viewports: [834] } },
  tags: ['!autodocs'],
  render: () => (
    <div className="flex min-h-screen bg-surface-base">
      <AdminSidebar />
      <main className="flex-1 p-4">
        <h1 className="text-heading-lg-bold text-text-primary">Costs</h1>
      </main>
    </div>
  ),
  play: async ({ canvas }) => {
    await canvasIs('mobile');
    const aside = canvas.getByRole('complementary', { name: 'App navigation' });
    await expect(aside.getBoundingClientRect().width).toBe(256);
    await expect(canvas.getByRole('main').getBoundingClientRect().left).toBe(256);
    await expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    await expect(canvas.queryByRole('button', { name: 'Menu' })).toBeNull();
    await expect(canvas.getByRole('navigation', { name: 'Main' })).toBeVisible();
  },
};

/* ── Below 1024px, with mobileMenu: a bar with a Menu button ─────────────── */

const PHONE = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: { controls: { disable: true }, chromatic: { viewports: [320] } },
} as const;

/** The sidebar over a page, in a layout that stacks below 1024px. */
function Page() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-base lg:flex-row">
      <AdminSidebar mobileMenu />
      <main className="flex-1 p-4">
        <h1 className="text-heading-lg-bold text-text-primary">Costs</h1>
      </main>
    </div>
  );
}

/** Closed: the header and the Menu button, across the top. The groups and the account are hidden. */
export const MobileClosed: Story = {
  name: 'Mobile, closed',
  ...PHONE,
  render: () => <Page />,
  play: async ({ canvas }) => {
    await canvasIs('mobile');
    const aside = canvas.getByRole('complementary', { name: 'App navigation' });
    await expect(aside.getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
    await expect(canvas.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByRole('navigation', { name: 'Main' })).toBeNull();
    await expect(canvas.getByText('Maria Kyriakou')).not.toBeVisible();
    // The page starts right under the bar: 40 plus 12 above and below.
    await expect(aside.getBoundingClientRect().height).toBe(64);
    await expect(canvas.getByRole('main').getBoundingClientRect().top).toBe(64);
  },
};

const mobileOpen = (theme: 'light' | 'dark'): Story => ({
  name: `Mobile, open — ${theme === 'light' ? 'Light' : 'Dark'}`,
  ...PHONE,
  globals: { ...PHONE.globals, theme },
  tags: theme === 'dark' ? ['!autodocs'] : [],
  render: () => <Page />,
  play: async ({ canvas }) => {
    await canvasIs('mobile');
    const want = {
      selected: tokenColour('neutral-sidebar-surface-selected'),
      content: tokenColour('neutral-sidebar-content-selected'),
    };
    const button = canvas.getByRole('button', { name: 'Menu' });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const menu = document.getElementById(button.getAttribute('aria-controls')!)!;
    await expect(menu).toBeVisible();
    await expect(menu).toContainElement(canvas.getByRole('navigation', { name: 'Main' }));
    await expect(canvas.getByText('Maria Kyriakou')).toBeVisible();
    await waitFor(() => {
      expect(getComputedStyle(button).backgroundColor).toBe(want.selected);
      expect(getComputedStyle(button).color).toBe(want.content);
    });
    // It pushes the page down, and nothing runs off the side.
    await expect(canvas.getByRole('main').getBoundingClientRect().top).toBeGreaterThan(500);
    await expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
  },
});

export const MobileOpenLight = mobileOpen('light');
export const MobileOpenDark = mobileOpen('dark');

/** Following a link or Escape closes the menu, and the focus goes back to the Menu button. */
export const MobileClosesOnNavigation: Story = {
  name: 'Mobile, closes on navigation',
  ...PHONE,
  tags: ['!autodocs'],
  render: () => <Page />,
  play: async ({ canvas }) => {
    await canvasIs('mobile');
    const button = canvas.getByRole('button', { name: 'Menu' });
    await userEvent.click(button);
    // A heading isn't a link: it stays open.
    await userEvent.click(canvas.getByRole('heading', { name: 'Manage' }));
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const link = canvas.getByRole('link', { name: 'Partners' });
    // Don't leave the story: only the click matters.
    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toHaveFocus();
    await expect(canvas.queryByRole('navigation', { name: 'Main' })).toBeNull();
    // The button closes it too.
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.queryByRole('navigation', { name: 'Main' })).toBeNull();
    // Escape closes it from inside the menu.
    await userEvent.keyboard('{Enter}');
    canvas.getByRole('link', { name: 'Partners' }).focus();
    await userEvent.keyboard('{Escape}');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toHaveFocus();
    await expect(canvas.queryByRole('navigation', { name: 'Main' })).toBeNull();
  },
};
