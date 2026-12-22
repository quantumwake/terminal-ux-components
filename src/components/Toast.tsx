import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { studio, radius } from '../theme/studio';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';

// The toast queue: short messages about something that has happened ("Saved",
// "The run failed"), shown at a corner of the page while the person keeps
// working. A toast never asks a question: a decision goes in a dialog.
//
// - Each toast is a dot and a word for its tone, a title, and an optional
//   description and action. Colour is never the only signal.
// - Screen readers hear each new toast from one of two live regions: polite
//   (role=status) for info, success and neutral; assertive (role=alert) for
//   warning and danger. The regions exist before the first toast, so the
//   first one is announced too.
// - A toast closes by itself after its duration. The time stops while the
//   pointer is over the stack or focus is in it (WCAG 2.2.1). A danger toast
//   and a toast with an action stay until the person closes them.
// - F8 moves focus to the newest toast; Escape closes the focused toast.
// - The page owns nothing: `useToast().show(...)` from anywhere under the
//   provider.

export type ToastTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export interface ToastOptions {
    /** A toast with the id of one on screen replaces it (no stack of the same message). */
    id?: string;
    /** Default 'info'. */
    tone?: ToastTone;
    title: React.ReactNode;
    description?: React.ReactNode;
    /** One action ("Undo", "Open the run"). It runs, then the toast closes. */
    action?: { label: string; onClick: () => void };
    /**
     * Milliseconds on screen. `null` stays until closed. Default: the
     * provider's `duration` (warning: 1.6 times it); `null` for danger and
     * for a toast with an action. A time over 2^31 - 1 ms (about 24.8
     * days) counts as 2^31 - 1 ms.
     */
    duration?: number | null;
    /** The word beside the dot. Default: Note, Done, Warning, Error (none for neutral). */
    toneLabel?: string;
}

export interface ToastEntry extends ToastOptions {
    id: string;
    tone: ToastTone;
    duration: number | null;
}

export interface ToastApi {
    /** Shows a toast and returns its id. */
    show: (toast: ToastOptions) => string;
    dismiss: (id: string) => void;
    clear: () => void;
    /** The toasts on screen, oldest first. */
    toasts: readonly ToastEntry[];
}

export type ToastPlacement = 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start';

export interface ToastProviderProps {
    children?: React.ReactNode;
    /** Toasts on screen at most; the oldest goes first. Default 4. */
    max?: number;
    /** Default milliseconds on screen. Default 5000. */
    duration?: number;
    /** Default 'bottom-end'. */
    placement?: ToastPlacement;
    /** The stack's accessible name. Default 'Notifications'. */
    label?: string;
    /** The key that moves focus to the newest toast. Default 'F8'; null for none. */
    hotkey?: string | null;
    /** Default 60: over dialogs (50). */
    zIndex?: number;
}

const ToastContext = createContext<ToastApi | null>(null);

/** useToast gives the queue. It throws outside a ToastProvider, so a missing provider fails loudly, not silently. */
export function useToast(): ToastApi {
    const api = useContext(ToastContext);
    if (!api) throw new Error('useToast: no ToastProvider above this component');
    return api;
}

const TONE_WORD: Record<ToastTone, string> = { info: 'Note', success: 'Done', warning: 'Warning', danger: 'Error', neutral: '' };
const TONE_COLOR: Record<ToastTone, string> = { info: studio.info, success: studio.success, warning: studio.warning, danger: studio.danger, neutral: studio.textQuiet };
const TONES: readonly ToastTone[] = ['info', 'success', 'warning', 'danger', 'neutral'];

const assertive = (tone: ToastTone) => tone === 'warning' || tone === 'danger';

let counter = 0;
const nextId = () => `tux-toast-${++counter}`;

export const ToastProvider: React.FC<ToastProviderProps> = ({ children, max = 4, duration = 5000, placement = 'bottom-end', label = 'Notifications', hotkey = 'F8', zIndex = 60 }) => {
    const [toasts, setToasts] = useState<ToastEntry[]>([]);
    const [paused, setPaused] = useState({ hover: false, focus: false });
    const [mounted, setMounted] = useState(false);
    const viewport = useRef<HTMLElement>(null);
    // Where focus was before it went into the stack; it goes back there when
    // the last toast with focus closes.
    const returnTo = useRef<HTMLElement | null>(null);
    useEffect(() => setMounted(true), []);
    // The stack goes away with its last toast, with no mouseleave or blur:
    // the time must not stay stopped for the next toast.
    useEffect(() => {
        if (toasts.length === 0) setPaused((p) => (p.hover || p.focus ? { hover: false, focus: false } : p));
    }, [toasts.length]);
    const leaveStack = useCallback(() => {
        const to = returnTo.current;
        returnTo.current = null;
        if (to && to.isConnected) to.focus();
    }, []);

    const dismiss = useCallback((id: string) => setToasts((all) => all.filter((t) => t.id !== id)), []);
    const clear = useCallback(() => setToasts([]), []);
    const show = useCallback(
        (toast: ToastOptions) => {
            const tone = toast.tone ?? 'info';
            if (!TONES.includes(tone)) throw new Error(`useToast: unknown tone "${String(tone)}"`);
            const id = toast.id ?? nextId();
            const fallback = tone === 'danger' || toast.action ? null : tone === 'warning' ? Math.round(duration * 1.6) : duration;
            const entry: ToastEntry = { ...toast, id, tone, duration: toast.duration === undefined ? fallback : toast.duration };
            setToasts((all) => {
                const at = all.findIndex((t) => t.id === id);
                if (at >= 0) return all.map((t, i) => (i === at ? entry : t));
                const next = [...all, entry];
                return next.length > Math.max(1, max) ? next.slice(next.length - Math.max(1, max)) : next;
            });
            return id;
        },
        [duration, max],
    );

    useEffect(() => {
        if (!hotkey) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== hotkey) return;
            const items = viewport.current?.querySelectorAll<HTMLElement>('[data-tux-toast]');
            if (!items || items.length === 0) return;
            event.preventDefault();
            const from = document.activeElement;
            if (from instanceof HTMLElement && from !== document.body && !viewport.current?.contains(from)) returnTo.current = from;
            items[items.length - 1].focus();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [hotkey]);

    const api = useMemo<ToastApi>(() => ({ show, dismiss, clear, toasts }), [show, dismiss, clear, toasts]);
    const stopped = paused.hover || paused.focus;
    const top = placement.startsWith('top');
    const start = placement.endsWith('start');

    const layer = (
        <div style={{ position: 'fixed', zIndex, inset: 0, pointerEvents: 'none' }}>
            <ShellStyles />
            {/* The live regions: always there, so the first toast is announced. */}
            <div role="status" aria-live="polite" aria-atomic="false" style={visuallyHidden}>
                {toasts.filter((t) => !assertive(t.tone)).map((t) => (
                    <div key={t.id}>
                        <Announcement toast={t} />
                    </div>
                ))}
            </div>
            <div role="alert" aria-live="assertive" aria-atomic="false" style={visuallyHidden}>
                {toasts.filter((t) => assertive(t.tone)).map((t) => (
                    <div key={t.id}>
                        <Announcement toast={t} />
                    </div>
                ))}
            </div>
            {toasts.length > 0 ? (
                <section
                    ref={viewport}
                    aria-label={label}
                    onMouseEnter={() => setPaused((p) => ({ ...p, hover: true }))}
                    onMouseLeave={() => setPaused((p) => ({ ...p, hover: false }))}
                    onFocus={(event) => {
                        const from = event.relatedTarget;
                        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnTo.current = from;
                        setPaused((p) => ({ ...p, focus: true }));
                    }}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused((p) => ({ ...p, focus: false }));
                    }}
                    style={{
                        position: 'absolute',
                        [top ? 'top' : 'bottom']: 16,
                        [start ? 'left' : 'right']: 16,
                        width: 'min(380px, calc(100vw - 32px))',
                        pointerEvents: 'auto',
                    }}
                >
                    <ol style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: 0, padding: 0, listStyle: 'none' }}>
                        {toasts.map((t) => (
                            <ToastItem key={t.id} toast={t} paused={stopped} onDismiss={dismiss} onLeave={leaveStack} />
                        ))}
                    </ol>
                </section>
            ) : null}
        </div>
    );

    return (
        <ToastContext.Provider value={api}>
            {children}
            {mounted && typeof document !== 'undefined' ? createPortal(layer, document.body) : null}
        </ToastContext.Provider>
    );
};

// Announcement is what a screen reader hears: the tone's word, the title and
// the description, as text.
const Announcement: React.FC<{ toast: ToastEntry }> = ({ toast }) => {
    const word = toast.toneLabel ?? TONE_WORD[toast.tone];
    return (
        <>
            {word ? `${word}: ` : ''}
            {toast.title}
            {toast.description ? <>. {toast.description}</> : null}
        </>
    );
};

// setTimeout fires at once for a delay of 2^31 ms or more: longer times are
// cut to the longest delay it takes (about 24.8 days).
const LONGEST_DELAY = 2 ** 31 - 1;

const ToastItem: React.FC<{ toast: ToastEntry; paused: boolean; onDismiss: (id: string) => void; onLeave: () => void }> = ({ toast, paused, onDismiss, onLeave }) => {
    const remaining = useRef<number | null>(toast.duration);
    const startedAt = useRef(0);
    const item = useRef<HTMLLIElement>(null);

    // A replaced toast (same id) starts its time again.
    useEffect(() => {
        remaining.current = toast.duration;
    }, [toast]);

    useEffect(() => {
        if (paused || remaining.current === null) return;
        startedAt.current = Date.now();
        const timer = setTimeout(() => onDismiss(toast.id), Math.min(LONGEST_DELAY, Math.max(0, remaining.current)));
        return () => {
            clearTimeout(timer);
            if (remaining.current !== null) remaining.current -= Date.now() - startedAt.current;
        };
    }, [paused, toast, onDismiss]);

    const close = () => {
        // Keep focus in the stack: the next toast, else the one before, else
        // where focus was before it came into the stack.
        const all = Array.from(item.current?.parentElement?.querySelectorAll<HTMLElement>('[data-tux-toast]') ?? []);
        const at = all.indexOf(item.current as HTMLElement);
        const hadFocus = item.current?.contains(document.activeElement) ?? false;
        onDismiss(toast.id);
        if (!hadFocus) return;
        const next = all[at + 1] ?? all[at - 1];
        if (next) next.focus();
        else onLeave();
    };

    const word = toast.toneLabel ?? TONE_WORD[toast.tone];
    const color = TONE_COLOR[toast.tone];

    return (
        <li
            ref={item}
            data-tux-toast=""
            data-tone={toast.tone}
            tabIndex={-1}
            className="tux-focus"
            onKeyDown={(event) => {
                if (event.key === 'Escape') {
                    event.stopPropagation();
                    close();
                }
            }}
            style={{
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
                padding: '10px 10px 10px 12px',
                borderRadius: radius(8),
                background: studio.card,
                border: `1px solid ${studio.line}`,
                boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                color: studio.text,
                fontFamily: studio.font,
                fontSize: 13,
                lineHeight: 1.4,
                boxSizing: 'border-box',
            }}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: '1 1 auto', minWidth: 0 }}>
                {word ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: studio.textFaint }}>
                        <span aria-hidden="true" style={{ width: 8, height: 8, flex: 'none', borderRadius: radius('50%'), background: color }} />
                        {word}
                    </span>
                ) : null}
                <span style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{toast.title}</span>
                {toast.description ? <span style={{ color: studio.textMuted, overflowWrap: 'anywhere' }}>{toast.description}</span> : null}
                {toast.action ? (
                    <span style={{ marginTop: 6 }}>
                        <button
                            type="button"
                            className="tux-icon-btn tux-focus"
                            onClick={() => {
                                toast.action!.onClick();
                                close();
                            }}
                            style={{ height: 28, padding: '0 10px', border: `1px solid ${studio.line}`, borderRadius: radius(6), background: 'transparent', color: studio.text, font: 'inherit', fontSize: 13, cursor: 'pointer' }}
                        >
                            {toast.action.label}
                        </button>
                    </span>
                ) : null}
            </div>
            <button
                type="button"
                className="tux-icon-btn tux-focus"
                aria-label="Dismiss"
                title="Dismiss"
                onClick={close}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, flex: 'none', border: 0, borderRadius: radius(4), background: 'transparent', color: studio.textFaint, cursor: 'pointer' }}
            >
                <ShellIcon name="close" size={14} />
            </button>
        </li>
    );
};

const visuallyHidden: React.CSSProperties = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

export default ToastProvider;
