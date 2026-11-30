import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';

// Window is a floating panel inside a WindowManager: moved by its title bar,
// resized from any edge or corner, minimized to the manager's dock,
// maximized to fill the manager, closed with its button or Escape.
//
// WindowManager is the layer the windows float in (usually the AppShell's
// content). It keeps the z-order (the last window touched is on top and is
// the active one), the minimized set, and the dock. Windows are clamped to
// it, so a title bar can never be dragged out of reach.
//
// Keyboard, with focus anywhere in a window: Escape closes it (when it has
// onClose), Alt+Arrow moves it 16px, Alt+Shift+Arrow resizes it. A window
// stays mounted while minimized, so its scroll, drafts and streams survive.
//
// Windows are for tools that sit beside the work (an inspector, a log
// tail, a console). A mutation that needs a decision still goes in a
// dialog (TerminalDialog), which is modal; a window is not.

export interface WindowRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface ManagerValue {
    order: string[];
    minimized: Record<string, boolean>;
    register: (id: string, title: string) => void;
    unregister: (id: string) => void;
    focus: (id: string) => void;
    setMinimized: (id: string, minimized: boolean) => void;
    bounds: () => { width: number; height: number } | null;
    /** The layer's size as last measured; windows re-fit when it changes. */
    size: { width: number; height: number } | null;
}

const ManagerContext = createContext<ManagerValue | null>(null);

export interface WindowManagerApi {
    /** Window ids, bottom to top. */
    order: string[];
    /** The window on top, or undefined. */
    active: string | undefined;
    focus: (id: string) => void;
    minimize: (id: string) => void;
    restore: (id: string) => void;
}

/** useWindowManager is the enclosing manager's controls, or null outside one. */
export function useWindowManager(): WindowManagerApi | null {
    const m = useContext(ManagerContext);
    return useMemo(() => {
        if (!m) return null;
        const visible = m.order.filter((id) => !m.minimized[id]);
        return {
            order: m.order,
            active: visible[visible.length - 1],
            focus: m.focus,
            minimize: (id: string) => m.setMinimized(id, true),
            restore: (id: string) => {
                m.setMinimized(id, false);
                m.focus(id);
            },
        };
    }, [m]);
}

export interface WindowManagerProps {
    children?: React.ReactNode;
    /** Show the dock of minimized windows. Default true. */
    dock?: boolean;
    /** The z-index of the lowest window. Default 10. */
    baseZ?: number;
    className?: string;
    style?: React.CSSProperties;
}

const BaseZContext = createContext(10);

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const WindowManager: React.FC<WindowManagerProps> = ({ children, dock = true, baseZ = 10, className, style }) => {
    const layer = useRef<HTMLDivElement>(null);
    const [order, setOrder] = useState<string[]>([]);
    const [titles, setTitles] = useState<Record<string, string>>({});
    const [minimized, setMinimizedState] = useState<Record<string, boolean>>({});

    const register = useCallback((id: string, title: string) => {
        setOrder((o) => (o.includes(id) ? o : [...o, id]));
        setTitles((t) => (t[id] === title ? t : { ...t, [id]: title }));
    }, []);
    const unregister = useCallback((id: string) => {
        setOrder((o) => o.filter((x) => x !== id));
        setMinimizedState((m) => {
            if (!(id in m)) return m;
            const { [id]: _gone, ...rest } = m;
            return rest;
        });
    }, []);
    // focus raises a window to the top; a no-op when it already is, so
    // pointer and focus events can call it freely.
    const focus = useCallback((id: string) => {
        setOrder((o) => (o[o.length - 1] === id || !o.includes(id) ? o : [...o.filter((x) => x !== id), id]));
    }, []);
    const setMinimized = useCallback((id: string, value: boolean) => {
        setMinimizedState((m) => (Boolean(m[id]) === value ? m : { ...m, [id]: value }));
    }, []);
    const bounds = useCallback(() => {
        const el = layer.current;
        if (!el) return null;
        return { width: el.clientWidth, height: el.clientHeight };
    }, []);

    // The layer's size, measured before paint and on every resize, so a
    // window placed for a wide layer re-fits when the layer turns narrow.
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);
    useIsoLayoutEffect(() => {
        const el = layer.current;
        if (!el) return;
        const measure = () => {
            const next = { width: el.clientWidth, height: el.clientHeight };
            if (next.width === 0 || next.height === 0) return;
            setSize((s) => (s && s.width === next.width && s.height === next.height ? s : next));
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const value = useMemo(() => ({ order, minimized, register, unregister, focus, setMinimized, bounds, size }), [order, minimized, register, unregister, focus, setMinimized, bounds, size]);
    const docked = order.filter((id) => minimized[id]);

    return (
        <ManagerContext.Provider value={value}>
            <BaseZContext.Provider value={baseZ}>
                <ShellStyles />
                <div ref={layer} className={className} data-window-layer="" style={{ position: 'relative', width: '100%', height: '100%', minHeight: 0, overflow: 'hidden', ...style }}>
                    {children}
                    {dock && docked.length > 0 ? (
                        <div
                            role="toolbar"
                            aria-label="Minimized windows"
                            style={{ position: 'absolute', left: 8, bottom: 8, right: 8, display: 'flex', gap: 6, flexWrap: 'wrap', zIndex: baseZ + order.length + 1, pointerEvents: 'none' }}
                        >
                            {docked.map((id) => (
                                <button
                                    key={id}
                                    type="button"
                                    className="tux-icon-btn tux-focus"
                                    onClick={() => {
                                        setMinimized(id, false);
                                        focus(id);
                                    }}
                                    aria-label={`Restore ${titles[id] ?? id}`}
                                    title={`Restore ${titles[id] ?? id}`}
                                    style={{
                                        pointerEvents: 'auto',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        maxWidth: 220,
                                        padding: '5px 10px',
                                        border: `1px solid ${studio.line}`,
                                        borderRadius: radius(6),
                                        background: studio.card,
                                        color: studio.textMuted,
                                        fontFamily: studio.font,
                                        fontSize: 12,
                                        cursor: 'pointer',
                                        boxShadow: ELEVATION_2,
                                    }}
                                >
                                    <ShellIcon name="maximize" size={12} />
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{titles[id] ?? id}</span>
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>
            </BaseZContext.Provider>
        </ManagerContext.Provider>
    );
};

// Elevation (style guide, "Elevation"): level 2 is what floats over the page.
const ELEVATION_2 = '0 8px 24px rgba(0,0,0,0.35)';
const ELEVATION_3 = '0 16px 40px rgba(0,0,0,0.45)';

export interface WindowProps {
    /** Unique within its manager. */
    id: string;
    title: React.ReactNode;
    /** The title as text, for the dock and the accessible name when `title` is not a string. */
    titleText?: string;
    icon?: React.ReactNode;
    /** Extra title-bar buttons, before minimize. */
    actions?: React.ReactNode;
    children?: React.ReactNode;
    /**
     * Where it opens, within the manager: x and y in px from the anchored
     * corner, width and height in px or as a share of the manager ('40%').
     */
    defaultRect?: Partial<OpeningRect>;
    /**
     * Which side x counts from: 'start' (the left, the default) or 'end'
     * (the right), so a window opens against the right edge of the content
     * without the app measuring the page. y always counts from the top.
     */
    defaultAnchor?: 'start' | 'end';
    /** Controlled position and size; update it from onRectChange. */
    rect?: WindowRect;
    onRectChange?: (rect: WindowRect) => void;
    minWidth?: number;
    minHeight?: number;
    movable?: boolean;
    resizable?: boolean;
    minimizable?: boolean;
    maximizable?: boolean;
    defaultMaximized?: boolean;
    onMaximizedChange?: (maximized: boolean) => void;
    /** Shows the close button and lets Escape close the window. */
    onClose?: () => void;
    /** Escape closes (with onClose). Default true. */
    closeOnEscape?: boolean;
    /** Body padding. Default 0. */
    padding?: number | string;
}

type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
const CURSOR: Record<Edge, string> = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' };

// The part of a title bar that must stay inside the manager, so it can be grabbed again.
const KEEP_VISIBLE = 64;
const TITLE_HEIGHT = 32;

/** clampRect keeps a window at least its minimum size and its title bar reachable inside the bounds. */
export function clampRect(r: WindowRect, bounds: { width: number; height: number } | null, minWidth: number, minHeight: number): WindowRect {
    const width = Math.max(minWidth, r.width);
    const height = Math.max(minHeight, r.height);
    if (!bounds || bounds.width === 0 || bounds.height === 0) return { x: r.x, y: r.y, width, height };
    const x = Math.min(Math.max(r.x, KEEP_VISIBLE - width), bounds.width - KEEP_VISIBLE);
    const y = Math.min(Math.max(r.y, 0), Math.max(0, bounds.height - TITLE_HEIGHT));
    return { x, y, width, height };
}

/** OpeningRect is a defaultRect: sizes may be a share of the manager ('40%'). */
export interface OpeningRect {
    x: number;
    y: number;
    width: number | string;
    height: number | string;
}

const OPEN_DEFAULT = { x: 24, y: 24, width: 420, height: 300 };

// share resolves a size given as '40%' against the manager; a number is px.
// Without a measured manager a share falls back to the default size.
function share(v: number | string, total: number | undefined, fallback: number): number {
    if (typeof v === 'number') return v;
    const m = /^(\d+(\.\d+)?)%$/.exec(v.trim());
    if (!m || !total) return fallback;
    return Math.round((Number(m[1]) / 100) * total);
}

/**
 * openingRect is where a window asked to open, in px from the manager's
 * top-left: shares resolved, and x counted from the right when anchored at
 * the end.
 */
export function openingRect(spec: Partial<OpeningRect> | undefined, bounds: { width: number; height: number } | null, anchor: 'start' | 'end' = 'start'): WindowRect {
    const width = share(spec?.width ?? OPEN_DEFAULT.width, bounds?.width, OPEN_DEFAULT.width);
    const height = share(spec?.height ?? OPEN_DEFAULT.height, bounds?.height, OPEN_DEFAULT.height);
    const inset = spec?.x ?? OPEN_DEFAULT.x;
    const y = spec?.y ?? OPEN_DEFAULT.y;
    if (anchor !== 'end' || !bounds) return { x: inset, y, width, height };
    return { x: bounds.width - width - inset, y, width, height };
}

/**
 * fitRect places an opening window wholly inside the bounds when it can:
 * no wider or taller than the manager, and moved in from the right and
 * bottom edges. A layout made for a wide screen still opens on a phone.
 */
export function fitRect(r: WindowRect, bounds: { width: number; height: number } | null, minWidth: number, minHeight: number): WindowRect {
    if (!bounds || bounds.width === 0 || bounds.height === 0) return r;
    const width = Math.max(Math.min(r.width, bounds.width), Math.min(minWidth, bounds.width));
    const height = Math.max(Math.min(r.height, bounds.height), Math.min(minHeight, bounds.height));
    const x = Math.max(0, Math.min(r.x, bounds.width - width));
    const y = Math.max(0, Math.min(r.y, bounds.height - height));
    return { x, y, width, height };
}

/** resizeRect is a rect after dragging one edge or corner by (dx, dy), never below the minimum size. */
export function resizeRect(start: WindowRect, edge: Edge, dx: number, dy: number, minWidth: number, minHeight: number): WindowRect {
    let { x, y, width, height } = start;
    if (edge.includes('e')) width = Math.max(minWidth, start.width + dx);
    if (edge.includes('s')) height = Math.max(minHeight, start.height + dy);
    if (edge.includes('w')) {
        width = Math.max(minWidth, start.width - dx);
        x = start.x + (start.width - width);
    }
    if (edge.includes('n')) {
        height = Math.max(minHeight, start.height - dy);
        y = start.y + (start.height - height);
    }
    return { x, y, width, height };
}

export const Window: React.FC<WindowProps> = ({
    id,
    title,
    titleText,
    icon,
    actions,
    children,
    defaultRect,
    defaultAnchor = 'start',
    rect,
    onRectChange,
    minWidth = 240,
    minHeight = 140,
    movable = true,
    resizable = true,
    minimizable = true,
    maximizable = true,
    defaultMaximized = false,
    onMaximizedChange,
    onClose,
    closeOnEscape = true,
    padding = 0,
}) => {
    const manager = useContext(ManagerContext);
    const baseZ = useContext(BaseZContext);
    const labelId = React.useId();
    const text = titleText ?? (typeof title === 'string' ? title : id);

    // Where the window asked to open; kept so it can re-fit from it until the user places it.
    const opening = useRef({ spec: defaultRect, anchor: defaultAnchor });
    const placed = useRef(false);
    const [ownRect, setOwnRect] = useState<WindowRect>(() => openingRect(defaultRect, manager?.size ?? null, defaultAnchor));
    const current = rect ?? ownRect;
    const [maximized, setMaximized] = useState(defaultMaximized);
    // Outside a manager there is no dock: minimizing folds the window to its title bar.
    const [ownMinimized, setOwnMinimized] = useState(false);
    const minimized = manager ? Boolean(manager.minimized[id]) : ownMinimized;
    const drag = useRef<{ kind: 'move' | Edge; px: number; py: number; start: WindowRect } | null>(null);

    const { register, unregister } = manager ?? {};
    useEffect(() => {
        register?.(id, text);
    }, [register, id, text]);
    useEffect(() => () => unregister?.(id), [unregister, id]);

    // Until the user moves or resizes it, an uncontrolled window is fitted
    // from where it asked to open to the manager's current size; after
    // that a smaller manager only keeps its title bar in reach. A host's
    // controlled rect is left to the host.
    const layerSize = manager?.size ?? null;
    useIsoLayoutEffect(() => {
        if (rect !== undefined || !layerSize) return;
        if (!placed.current) return setOwnRect(fitRect(openingRect(opening.current.spec, layerSize, opening.current.anchor), layerSize, minWidth, minHeight));
        setOwnRect((r) => clampRect(r, layerSize, minWidth, minHeight));
    }, [rect, layerSize, minWidth, minHeight]);

    const commit = useCallback(
        (next: WindowRect) => {
            placed.current = true;
            const clamped = clampRect(next, manager?.bounds() ?? null, minWidth, minHeight);
            if (rect === undefined) setOwnRect(clamped);
            onRectChange?.(clamped);
        },
        [manager, minWidth, minHeight, rect, onRectChange],
    );

    const toggleMaximized = () => {
        if (!maximizable) return;
        const next = !maximized;
        setMaximized(next);
        onMaximizedChange?.(next);
    };
    const minimize = () => {
        if (manager) return manager.setMinimized(id, true);
        setOwnMinimized((m) => !m);
    };
    const raise = () => manager?.focus(id);

    const startDrag = (kind: 'move' | Edge) => (event: React.PointerEvent) => {
        if (event.button !== 0 || maximized) return;
        if (kind === 'move' && (!movable || (event.target as HTMLElement).closest('button'))) return;
        event.preventDefault();
        (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
        drag.current = { kind, px: event.clientX, py: event.clientY, start: current };
        raise();
    };
    const onDrag = (event: React.PointerEvent) => {
        const d = drag.current;
        if (!d) return;
        const dx = event.clientX - d.px;
        const dy = event.clientY - d.py;
        if (d.kind === 'move') return commit({ ...d.start, x: d.start.x + dx, y: d.start.y + dy });
        commit(resizeRect(d.start, d.kind, dx, dy, minWidth, minHeight));
    };
    const endDrag = (event: React.PointerEvent) => {
        if (!drag.current) return;
        (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
        drag.current = null;
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.defaultPrevented) return;
        if (event.key === 'Escape' && onClose && closeOnEscape) {
            event.preventDefault();
            onClose();
            return;
        }
        const arrows: Record<string, [number, number]> = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };
        const step = arrows[event.key];
        if (!step || !event.altKey || maximized) return;
        event.preventDefault();
        if (event.shiftKey && resizable) return commit({ ...current, width: current.width + step[0], height: current.height + step[1] });
        if (!event.shiftKey && movable) commit({ ...current, x: current.x + step[0], y: current.y + step[1] });
    };

    const order = manager?.order ?? [];
    const index = order.indexOf(id);
    const visible = order.filter((w) => !manager?.minimized[w]);
    const active = !manager || visible[visible.length - 1] === id;

    const placement: React.CSSProperties = maximized
        ? { left: 0, top: 0, width: '100%', height: '100%' }
        : { left: current.x, top: current.y, width: current.width, height: !manager && minimized ? 'auto' : current.height };

    return (
        <div
            role="dialog"
            aria-modal="false"
            aria-labelledby={labelId}
            data-window={id}
            data-active={active ? '' : undefined}
            onPointerDownCapture={raise}
            onFocusCapture={raise}
            onKeyDown={onKeyDown}
            hidden={Boolean(manager) && minimized}
            style={{
                position: 'absolute',
                ...placement,
                zIndex: baseZ + Math.max(0, index),
                display: Boolean(manager) && minimized ? 'none' : 'flex',
                flexDirection: 'column',
                minWidth: maximized ? undefined : minWidth,
                background: studio.panel,
                border: maximized ? undefined : `1px solid ${active ? studio.dashed : studio.line}`,
                borderRadius: radius(maximized ? 0 : 8),
                boxShadow: maximized ? undefined : active ? ELEVATION_3 : ELEVATION_2,
                color: studio.text,
                fontFamily: studio.font,
                overflow: 'hidden',
                boxSizing: 'border-box',
            }}
        >
            <div
                onPointerDown={startDrag('move')}
                onPointerMove={onDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onDoubleClick={(event) => {
                    if ((event.target as HTMLElement).closest('button')) return;
                    toggleMaximized();
                }}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    height: TITLE_HEIGHT,
                    flex: 'none',
                    padding: '0 4px 0 10px',
                    background: studio.header,
                    // The active window's title bar carries the accent, as the active menu item does.
                    boxShadow: active ? `inset 0 2px 0 ${studio.accent}` : undefined,
                    cursor: movable && !maximized ? 'move' : 'default',
                    userSelect: 'none',
                    touchAction: 'none',
                }}
            >
                {icon ? <span aria-hidden="true" style={{ display: 'inline-flex', color: active ? studio.accent : studio.textQuiet }}>{icon}</span> : null}
                <span id={labelId} style={{ flex: '1 1 auto', minWidth: 0, fontSize: 12, fontWeight: 600, color: active ? studio.text : studio.textFaint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {title}
                </span>
                {actions}
                {minimizable ? <TitleButton label={`Minimize ${text}`} icon="minimize" onClick={minimize} /> : null}
                {maximizable ? <TitleButton label={maximized ? `Restore ${text}` : `Maximize ${text}`} icon={maximized ? 'restore' : 'maximize'} onClick={toggleMaximized} /> : null}
                {onClose ? <TitleButton label={`Close ${text}`} icon="close" onClick={onClose} /> : null}
            </div>
            {!manager && minimized ? null : (
                <div className="tux-scroll" style={{ flex: '1 1 auto', minHeight: 0, overflow: 'auto', padding }}>
                    {children}
                </div>
            )}
            {resizable && !maximized && !minimized
                ? EDGES.map((edge) => (
                      <span
                          key={edge}
                          aria-hidden="true"
                          data-edge={edge}
                          onPointerDown={startDrag(edge)}
                          onPointerMove={onDrag}
                          onPointerUp={endDrag}
                          onPointerCancel={endDrag}
                          style={{ position: 'absolute', cursor: CURSOR[edge], touchAction: 'none', ...edgeBox(edge) }}
                      />
                  ))
                : null}
        </div>
    );
};

// edgeBox is a resize handle's hit area: 6px along the sides, 12px squares at the corners.
function edgeBox(edge: Edge): React.CSSProperties {
    const side = 6;
    const corner = 12;
    switch (edge) {
        case 'n':
            return { top: 0, left: corner, right: corner, height: side };
        case 's':
            return { bottom: 0, left: corner, right: corner, height: side };
        case 'e':
            return { right: 0, top: corner, bottom: corner, width: side };
        case 'w':
            return { left: 0, top: corner, bottom: corner, width: side };
        case 'ne':
            return { top: 0, right: 0, width: corner, height: corner };
        case 'nw':
            return { top: 0, left: 0, width: corner, height: corner };
        case 'se':
            return { bottom: 0, right: 0, width: corner, height: corner };
        case 'sw':
            return { bottom: 0, left: 0, width: corner, height: corner };
    }
}

const TitleButton: React.FC<{ label: string; icon: 'minimize' | 'maximize' | 'restore' | 'close'; onClick: () => void }> = ({ label, icon, onClick }) => (
    <button
        type="button"
        className="tux-icon-btn tux-focus"
        aria-label={label}
        title={label}
        onClick={onClick}
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 24, border: 0, borderRadius: radius(4), background: 'transparent', color: studio.textFaint, cursor: 'pointer', flex: 'none' }}
    >
        <ShellIcon name={icon} size={13} />
    </button>
);

export default Window;
