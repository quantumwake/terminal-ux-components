import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { studio } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// AppShell is the frame every console shares (docs/STYLE-GUIDE.md,
// "Layout regions"):
//
//   +--------------------------------------------+
//   | top          (TopMenu)                      |
//   +-----------+--------------------------------+
//   | side      | content                        |
//   | (SideMenu)| (ContentPanel / PanelGrid /    |
//   |           |  WindowManager)                |
//   +-----------+--------------------------------+
//   | status       (StatusBar)                    |
//   +--------------------------------------------+
//
// Regions are told apart by the background ladder, not by borders: the top
// and status bars are `header`, the side menu `panel`, the content `ground`.
// Below `narrowAt` (the shell's own width, not the window's) the side menu
// leaves the row and opens as a drawer over the content.

export interface AppShellContextValue {
    /** The side menu shows icons only. */
    sideCollapsed: boolean;
    setSideCollapsed: (collapsed: boolean) => void;
    /** The shell is narrower than narrowAt: the side menu is a drawer. */
    narrow: boolean;
    /** The drawer is open (narrow only). */
    drawerOpen: boolean;
    setDrawerOpen: (open: boolean) => void;
    /** Collapse/expand the side menu, or open/close the drawer when narrow. */
    toggleSide: () => void;
    /** Whether the shell has a side region at all. */
    hasSide: boolean;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

/** useAppShell is the enclosing shell's state, or null outside an AppShell. */
export const useAppShell = (): AppShellContextValue | null => useContext(AppShellContext);

export interface AppShellProps {
    /** The top bar, usually a TopMenu. */
    top?: React.ReactNode;
    /** The side menu, usually a SideMenu. */
    side?: React.ReactNode;
    /** The bottom status bar, usually a StatusBar. */
    status?: React.ReactNode;
    /** The content region. */
    children?: React.ReactNode;
    /** Controlled collapsed state of the side menu. */
    sideCollapsed?: boolean;
    /** Initial collapsed state when uncontrolled. Default false. */
    defaultSideCollapsed?: boolean;
    onSideCollapsedChange?: (collapsed: boolean) => void;
    /** Side menu width open, in px. Default 232. */
    sideWidth?: number;
    /** Side menu width collapsed, in px. Default 56. */
    sideCollapsedWidth?: number;
    /** Below this shell width (px) the side menu becomes a drawer. Default 760. */
    narrowAt?: number;
    /** The shell's height. Default '100%' (give the parent a height), or '100vh'. */
    height?: number | string;
    /** Accessible name of the content region. Default 'Content'. */
    contentLabel?: string;
    /** Content padding. Default 0: content components bring their own. */
    contentPadding?: number | string;
    className?: string;
    style?: React.CSSProperties;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// useNarrow measures the element and reports whether it is narrower than
// `at`. It measures before paint, so a phone never sees the wide layout
// flash; without ResizeObserver (jsdom, very old browsers) it measures once.
function useNarrow(ref: React.RefObject<HTMLElement | null>, at: number): boolean {
    const [narrow, setNarrow] = useState(false);
    useIsoLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => {
            const width = el.getBoundingClientRect().width;
            // An element not laid out (jsdom, display:none) measures 0: keep wide.
            if (width === 0) return;
            setNarrow(width < at);
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref, at]);
    return narrow;
}

export const AppShell: React.FC<AppShellProps> = ({
    top,
    side,
    status,
    children,
    sideCollapsed,
    defaultSideCollapsed = false,
    onSideCollapsedChange,
    sideWidth = 232,
    sideCollapsedWidth = 56,
    narrowAt = 760,
    height = '100%',
    contentLabel = 'Content',
    contentPadding = 0,
    className,
    style,
}) => {
    const root = useRef<HTMLDivElement>(null);
    const narrow = useNarrow(root, narrowAt);
    const [ownCollapsed, setOwnCollapsed] = useState(defaultSideCollapsed);
    const collapsed = sideCollapsed ?? ownCollapsed;
    const [drawerOpen, setDrawerOpen] = useState(false);
    const hasSide = side !== undefined && side !== null && side !== false;

    const setSideCollapsed = useCallback(
        (next: boolean) => {
            setOwnCollapsed(next);
            onSideCollapsedChange?.(next);
        },
        [onSideCollapsedChange],
    );

    const toggleSide = useCallback(() => {
        if (narrow) {
            setDrawerOpen((open) => !open);
            return;
        }
        setSideCollapsed(!collapsed);
    }, [narrow, collapsed, setSideCollapsed]);

    // Leaving narrow closes the drawer, so widening never strands an overlay.
    useEffect(() => {
        if (!narrow) setDrawerOpen(false);
    }, [narrow]);

    // Escape closes the drawer, as it closes every overlay.
    useEffect(() => {
        if (!drawerOpen) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            setDrawerOpen(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [drawerOpen]);

    const value = useMemo<AppShellContextValue>(
        // In the drawer the menu is always full width: icons alone help no one there.
        () => ({ sideCollapsed: narrow ? false : collapsed, setSideCollapsed, narrow, drawerOpen, setDrawerOpen, toggleSide, hasSide }),
        [collapsed, setSideCollapsed, narrow, drawerOpen, toggleSide, hasSide],
    );

    const sideBox: React.CSSProperties = narrow
        ? { position: 'absolute', top: 0, bottom: 0, left: 0, width: Math.min(sideWidth + 40, 320), maxWidth: '85%', zIndex: 30, boxShadow: '0 16px 40px rgba(0,0,0,0.45)', display: drawerOpen ? 'flex' : 'none' }
        : { width: collapsed ? sideCollapsedWidth : sideWidth, flex: 'none', transition: 'width 160ms ease', display: 'flex' };

    return (
        <AppShellContext.Provider value={value}>
            <ShellStyles />
            <div
                ref={root}
                className={className}
                data-narrow={narrow ? '' : undefined}
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    height,
                    minHeight: 0,
                    background: studio.ground,
                    color: studio.text,
                    fontFamily: studio.font,
                    overflow: 'hidden',
                    ...style,
                }}
            >
                {top ? <div style={{ flex: 'none', position: 'relative', zIndex: 20 }}>{top}</div> : null}
                <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', position: 'relative' }}>
                    {hasSide ? (
                        <div
                            data-region="side"
                            id="tux-shell-side"
                            style={{ background: studio.panel, minHeight: 0, overflow: 'hidden', flexDirection: 'column', ...sideBox }}
                        >
                            {side}
                        </div>
                    ) : null}
                    {narrow && drawerOpen ? (
                        <div
                            aria-hidden="true"
                            data-region="scrim"
                            onMouseDown={() => setDrawerOpen(false)}
                            style={{ position: 'absolute', inset: 0, zIndex: 25, background: 'rgba(0,0,0,0.5)' }}
                        />
                    ) : null}
                    <main
                        aria-label={contentLabel}
                        className="tux-scroll"
                        style={{ flex: '1 1 auto', minWidth: 0, minHeight: 0, overflow: 'auto', position: 'relative', padding: contentPadding }}
                    >
                        {children}
                    </main>
                </div>
                {status ? <div style={{ flex: 'none' }}>{status}</div> : null}
            </div>
        </AppShellContext.Provider>
    );
};

export default AppShell;
