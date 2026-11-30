import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { AppShell } from './AppShell';
import { TopMenu } from './TopMenu';
import { SideMenu } from './SideMenu';
import type { SideMenuGroup } from './SideMenu';
import { StatusBar } from './StatusBar';
import { ContentPanel, PanelGrid } from './ContentPanel';
import { SHELL_CSS } from './shellStyles';

const GROUPS: SideMenuGroup[] = [
    { id: 'main', items: [{ id: 'home', label: 'Home', icon: <i>h</i> }, { id: 'data', label: 'Data', badge: 4 }] },
    { id: 'admin', label: 'Admin', collapsible: true, items: [{ id: 'keys', label: 'Keys' }, { id: 'off', label: 'Off', disabled: true }] },
];

function Shell({ onSelect = () => {}, current = 'home' }: { onSelect?: (id: string) => void; current?: string }) {
    return (
        <AppShell
            top={<TopMenu brand={{ mark: 'Q', name: 'Console' }} items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B', href: '/b' }]} current="a" />}
            side={<SideMenu groups={GROUPS} current={current} onSelect={onSelect} />}
            status={<StatusBar connection={{ state: 'connected' }} user="ada" version="v1.2.3" />}
        >
            <p>body</p>
        </AppShell>
    );
}

// Make every element measure `width` wide, as a browser would lay the shell out.
function layoutWidth(width: number) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width, height: 800, top: 0, left: 0, right: width, bottom: 800, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
}

afterEach(() => vi.restoreAllMocks());

describe('AppShell', () => {
    it('draws the four regions', () => {
        render(<Shell />);
        expect(screen.getByRole('banner')).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
        expect(screen.getByRole('main', { name: 'Content' })).toHaveTextContent('body');
        expect(screen.getByRole('contentinfo', { name: 'Status' })).toBeInTheDocument();
    });

    it('collapses the side menu to icons from the top menu button and back from the menu toggle', () => {
        render(<Shell />);
        const toggle = within(screen.getByRole('banner')).getByRole('button', { name: 'Collapse menu' });
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Home' })).toHaveTextContent('Home');
        fireEvent.click(toggle);
        // Icons only: the label leaves the item and becomes its accessible name and tooltip.
        const home = screen.getByRole('button', { name: 'Home' });
        expect(home).not.toHaveTextContent('Home');
        expect(home).toHaveAttribute('title', 'Home');
        expect(screen.getByRole('button', { name: 'Data (4)' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Expand menu' })).toHaveLength(2);
        fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Expand menu' }));
        expect(screen.getByRole('button', { name: 'Home' })).toHaveTextContent('Home');
    });

    it('turns the side menu into a drawer when narrow: opened by the button, closed by Escape or a choice', () => {
        layoutWidth(400);
        const onSelect = vi.fn();
        render(<Shell onSelect={onSelect} />);
        const side = document.getElementById('tux-shell-side')!;
        expect(side).toHaveStyle({ display: 'none' });
        const open = screen.getByRole('button', { name: 'Open menu' });
        fireEvent.click(open);
        expect(side).toHaveStyle({ display: 'flex' });
        expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(side).toHaveStyle({ display: 'none' });
        fireEvent.click(open);
        fireEvent.click(screen.getByRole('button', { name: 'Keys' }));
        expect(onSelect).toHaveBeenCalledWith('keys', expect.anything(), expect.anything());
        expect(side).toHaveStyle({ display: 'none' });
    });
});

describe('TopMenu', () => {
    it('marks the current section, links where it has an href, and keeps the brand name for readers', () => {
        // A host routes in onNavigate; jsdom cannot follow a link.
        const onNavigate = vi.fn((_id: string, event: React.MouseEvent) => event.preventDefault());
        render(<TopMenu brand={{ mark: 'Q', name: 'Console' }} items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B', href: '/b' }, { id: 'c', label: 'C', disabled: true }]} current="a" onNavigate={onNavigate} trailing={<span>me</span>} />);
        expect(screen.getByRole('button', { name: 'A' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'B' })).toHaveAttribute('href', '/b');
        fireEvent.click(screen.getByRole('button', { name: 'C' }));
        expect(onNavigate).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('link', { name: 'B' }));
        expect(onNavigate).toHaveBeenCalledWith('b', expect.anything());
        expect(screen.getByText('Console')).toBeInTheDocument();
        expect(screen.getByText('me')).toBeInTheDocument();
        // Outside a shell there is no side menu to toggle.
        expect(screen.queryByRole('button', { name: /menu/ })).toBeNull();
    });
});

describe('TopMenu organization switcher', () => {
    const ORGS = [{ id: 'o1', label: 'Example Org', hint: 'Owner' }, { id: 'o2', label: 'Second Org' }];

    it('shows the current organization, lists the others, and reports a change', () => {
        const onOrganization = vi.fn();
        render(<TopMenu brand={{ name: 'Console' }} organization="o1" organizations={ORGS} onOrganization={onOrganization} />);
        const chip = screen.getByRole('button', { name: 'Organization: Example Org' });
        fireEvent.click(chip);
        const items = screen.getAllByRole('menuitemradio');
        expect(items).toHaveLength(2);
        expect(items[0]).toHaveAttribute('aria-checked', 'true');
        expect(items[0]).toHaveFocus();
        fireEvent.keyDown(document, { key: 'ArrowDown' });
        expect(items[1]).toHaveFocus();
        fireEvent.click(items[1]);
        expect(onOrganization).toHaveBeenCalledWith('o2');
        expect(screen.queryByRole('menu')).toBeNull();
        expect(chip).toHaveFocus();
    });

    it('takes plain names, offers a footer action, and closes on Escape', () => {
        const onClick = vi.fn();
        render(<TopMenu organization="alpha" organizations={['alpha', 'beta']} organizationAction={{ label: 'New organization', onClick }} />);
        fireEvent.click(screen.getByRole('button', { name: 'Organization: alpha' }));
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.queryByRole('menu')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Organization: alpha' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'New organization' }));
        expect(onClick).toHaveBeenCalled();
    });
});

describe('SideMenu', () => {
    it('marks the active item, skips disabled ones, and moves with the arrow keys', () => {
        const onSelect = vi.fn();
        render(<SideMenu groups={GROUPS} current="data" onSelect={onSelect} />);
        expect(screen.getByRole('button', { name: /Data/ })).toHaveAttribute('aria-current', 'page');
        const off = screen.getByRole('button', { name: 'Off' });
        expect(off).toBeDisabled();
        const home = screen.getByRole('button', { name: 'Home' });
        home.focus();
        fireEvent.keyDown(home, { key: 'ArrowDown' });
        expect(screen.getByRole('button', { name: /Data/ })).toHaveFocus();
        fireEvent.keyDown(document.activeElement!, { key: 'End' });
        expect(screen.getByRole('button', { name: 'Keys' })).toHaveFocus();
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
        expect(home).toHaveFocus();
        fireEvent.click(screen.getByRole('button', { name: 'Keys' }));
        expect(onSelect).toHaveBeenCalledWith('keys', GROUPS[1].items[0], expect.anything());
    });

    it('folds a collapsible group from its heading', () => {
        render(<SideMenu groups={GROUPS} />);
        const heading = screen.getByRole('button', { name: 'Admin' });
        expect(heading).toHaveAttribute('aria-expanded', 'true');
        fireEvent.click(heading);
        expect(heading).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('button', { name: 'Keys' })).toBeNull();
    });
});

describe('StatusBar', () => {
    it('puts connection, org and user first, theme and version last, and names the connection state', () => {
        render(<StatusBar connection={{ state: 'error' }} org="acme" user="ada" theme={<span>theme</span>} version="v9" segments={[{ id: 'p99', label: 'p99', value: '4 ms', optional: true }, { id: 'end', value: 'tail', align: 'end' }]} />);
        const ids = Array.from(document.querySelectorAll('[data-segment]')).map((el) => el.getAttribute('data-segment'));
        expect(ids).toEqual(['connection', 'org', 'user', 'p99', 'end', 'theme', 'version']);
        expect(screen.getByText('Connection lost')).toBeInTheDocument();
        expect(document.querySelector('[data-segment="org"]')).toHaveClass('tux-status-optional');
        expect(document.querySelector('[data-segment="user"]')).not.toHaveClass('tux-status-optional');
    });

    it('makes a segment with onClick a button', () => {
        const onClick = vi.fn();
        render(<StatusBar connection={{ state: 'connecting', onClick }} />);
        fireEvent.click(screen.getByRole('button', { name: /Connecting/ }));
        expect(onClick).toHaveBeenCalled();
    });
});

describe('ContentPanel and PanelGrid', () => {
    it('titles the region, takes actions, and spans grid columns', () => {
        render(
            <PanelGrid>
                <ContentPanel title="Nodes" subtitle="All groups" actions={<button type="button">Refresh</button>} footer="3 of 3" span={8} level={3}>
                    rows
                </ContentPanel>
            </PanelGrid>,
        );
        const region = screen.getByRole('region', { name: 'Nodes' });
        expect(within(region).getByRole('heading', { level: 3, name: 'Nodes' })).toBeInTheDocument();
        expect(within(region).getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
        expect(region).toHaveTextContent('3 of 3');
        expect(region.style.getPropertyValue('--tux-span')).toBe('8');
        expect(region.parentElement).toHaveClass('tux-grid');
    });

    it('puts its head in a width container, so narrow panels drop the actions under the title', () => {
        render(<ContentPanel title="Nodes" actions={<button type="button">Refresh</button>}>rows</ContentPanel>);
        const actions = screen.getByRole('button', { name: 'Refresh' }).parentElement!;
        expect(actions).toHaveClass('tux-panel-actions');
        expect(actions.closest('.tux-panel-row')?.parentElement).toHaveClass('tux-panel-head');
        expect(SHELL_CSS).toContain('@container tuxpanelhead (max-width:480px){.tux-panel-row{flex-direction:column');
    });

    it('clamps a span to the twelve columns', () => {
        render(<ContentPanel title="Wide" span={40} />);
        expect(screen.getByRole('region', { name: 'Wide' }).style.getPropertyValue('--tux-span')).toBe('12');
    });
});
