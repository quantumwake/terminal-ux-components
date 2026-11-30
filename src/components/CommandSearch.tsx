import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// CommandSearch is the search field at the top of a side menu: type, and
// matching things appear in sections under the field (pages from `items`,
// then whatever each async `source` finds), ready for the arrow keys and
// Enter.
//
// `items` are filtered here (label, hint and keywords, all words must
// match). Each `source` is searched by the caller: it gets the query and an
// AbortSignal, and its section shows "Searching…", its results, or that it
// failed, without holding up the other sections. A newer query aborts the
// older searches, and late answers to an old query are dropped.
//
// ARIA: a combobox owning a listbox; the active option is
// aria-activedescendant, so focus stays in the field while the arrows move.
// Escape clears the results, then the field. `shortcut` ('/' by default)
// focuses the field from anywhere outside an input.

export interface CommandItem {
    id: string;
    label: string;
    /** Smaller text after the label: a path, a kind. */
    hint?: string;
    icon?: React.ReactNode;
    /** The section heading for a static item. Default 'Go to'. */
    group?: string;
    /** More words that should find it. */
    keywords?: string[];
    /** Where Enter goes when no onSelect handles it. */
    href?: string;
    onSelect?: () => void;
}

export interface CommandSource {
    id: string;
    /** The section heading. */
    label: string;
    search: (query: string, signal: AbortSignal) => Promise<CommandItem[]> | CommandItem[];
    /** Search only from this many characters. Default 2. */
    minQuery?: number;
}

export interface CommandSearchProps {
    items?: CommandItem[];
    sources?: CommandSource[];
    /** Called with every choice; the item's own onSelect runs too. */
    onSelect?: (item: CommandItem) => void;
    placeholder?: string;
    /** Accessible name. Default 'Search'. */
    label?: string;
    /** Wait this long after typing before asking the sources. Default 150ms. */
    debounceMs?: number;
    /** Most results per section. Default 8. */
    maxPerSection?: number;
    /** A key that focuses the field ('/', or null for none). Default '/'. */
    shortcut?: string | null;
    /** Shown when nothing matches anywhere. Default 'No results'. */
    emptyText?: string;
}

interface Section {
    id: string;
    label: string;
    items: CommandItem[];
    state: 'ready' | 'loading' | 'error';
}

// matches is whether every word of the query is in the item's label, hint or keywords.
export function matchesQuery(item: CommandItem, query: string): boolean {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return false;
    const hay = [item.label, item.hint ?? '', ...(item.keywords ?? [])].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
}

type SourceState = { items: CommandItem[]; state: Section['state'] };

export const CommandSearch: React.FC<CommandSearchProps> = ({
    items = [],
    sources = [],
    onSelect,
    placeholder = 'Search',
    label = 'Search',
    debounceMs = 150,
    maxPerSection = 8,
    shortcut = '/',
    emptyText = 'No results',
}) => {
    const id = useId();
    const input = useRef<HTMLInputElement>(null);
    const box = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const [found, setFound] = useState<Record<string, SourceState>>({});
    const trimmed = query.trim();

    // Sources are read through a ref and keyed by id, so a caller passing a
    // new array each render does not restart the searches (or loop).
    const sourcesRef = useRef(sources);
    sourcesRef.current = sources;
    const sourceKey = sources.map((s) => `${s.id}:${s.minQuery ?? 2}`).join('|');

    // Ask every source once typing pauses; a new query aborts the last round.
    useEffect(() => {
        const all = sourcesRef.current;
        if (all.length === 0) return;
        const wanted = all.filter((s) => trimmed.length >= (s.minQuery ?? 2));
        if (wanted.length === 0) {
            setFound({});
            return;
        }
        setFound(Object.fromEntries(wanted.map((s) => [s.id, { items: [], state: 'loading' as const }])));
        const controller = new AbortController();
        const timer = setTimeout(() => {
            for (const source of wanted) {
                Promise.resolve()
                    .then(() => source.search(trimmed, controller.signal))
                    .then((results) => {
                        if (controller.signal.aborted) return;
                        setFound((f) => ({ ...f, [source.id]: { items: results ?? [], state: 'ready' } }));
                    })
                    .catch(() => {
                        if (controller.signal.aborted) return;
                        setFound((f) => ({ ...f, [source.id]: { items: [], state: 'error' } }));
                    });
            }
        }, debounceMs);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [trimmed, sourceKey, debounceMs]);

    const sections = useMemo<Section[]>(() => {
        if (!trimmed) return [];
        const out: Section[] = [];
        const groups = new Map<string, CommandItem[]>();
        for (const item of items) {
            if (!matchesQuery(item, trimmed)) continue;
            const g = item.group ?? 'Go to';
            groups.set(g, [...(groups.get(g) ?? []), item]);
        }
        for (const [g, list] of groups) out.push({ id: `items:${g}`, label: g, items: list.slice(0, maxPerSection), state: 'ready' });
        for (const source of sources) {
            const f = found[source.id];
            // A source that answered with nothing takes no room.
            if (!f || (f.state === 'ready' && f.items.length === 0)) continue;
            out.push({ id: `source:${source.id}`, label: source.label, items: f.items.slice(0, maxPerSection), state: f.state });
        }
        return out;
    }, [trimmed, items, sources, found, maxPerSection]);

    const flat = useMemo(() => sections.flatMap((s) => s.items.map((item) => ({ item, section: s.id }))), [sections]);
    const showing = open && trimmed.length > 0;

    // The active option resets to the first when the results change.
    useEffect(() => setActive(0), [trimmed]);
    const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

    // The shortcut focuses the field from anywhere but another text field.
    useEffect(() => {
        if (!shortcut) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== shortcut || event.metaKey || event.ctrlKey || event.altKey) return;
            const target = event.target as HTMLElement | null;
            if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
            event.preventDefault();
            input.current?.focus();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [shortcut]);

    // A click outside closes the results (the query stays).
    useEffect(() => {
        if (!showing) return;
        const onPointer = (event: MouseEvent) => {
            if (box.current?.contains(event.target as Node)) return;
            setOpen(false);
        };
        document.addEventListener('mousedown', onPointer);
        return () => document.removeEventListener('mousedown', onPointer);
    }, [showing]);

    const choose = (item: CommandItem) => {
        setOpen(false);
        onSelect?.(item);
        item.onSelect?.();
        if (!onSelect && !item.onSelect && item.href && typeof window !== 'undefined') window.location.assign(item.href);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            if (showing) return setOpen(false);
            setQuery('');
            return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!showing) return setOpen(true);
            if (flat.length === 0) return;
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setActive((activeIndex + step + flat.length) % flat.length);
            return;
        }
        if (event.key === 'Enter' && showing && flat[activeIndex]) {
            event.preventDefault();
            choose(flat[activeIndex].item);
        }
    };

    const optionId = (i: number) => `${id}-opt-${i}`;
    const listId = `${id}-list`;
    let index = -1;
    const anyLoading = sections.some((s) => s.state === 'loading');

    return (
        <div ref={box} style={{ position: 'relative', fontFamily: studio.font }}>
            <ShellStyles />
            <input
                ref={input}
                type="search"
                role="combobox"
                aria-label={label}
                aria-expanded={showing}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={showing && flat.length > 0 ? optionId(activeIndex) : undefined}
                placeholder={shortcut ? `${placeholder}  ${shortcut}` : placeholder}
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
                className="tux-focus"
                style={{ width: '100%', boxSizing: 'border-box', height: 30, padding: '0 10px', border: `1px solid ${studio.line}`, borderRadius: radius(6), background: studio.ground, color: studio.text, font: 'inherit', fontSize: 13 }}
            />
            {showing ? (
                <div
                    id={listId}
                    role="listbox"
                    aria-label={`${label} results`}
                    aria-busy={anyLoading || undefined}
                    className="tux-scroll"
                    style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 40, width: '100%', maxHeight: 'min(60vh, 420px)', overflowY: 'auto', padding: 6, borderRadius: radius(8), background: studio.card, border: `1px solid ${studio.line}`, boxShadow: '0 8px 24px rgba(0,0,0,0.35)', boxSizing: 'border-box' }}
                >
                    {sections.map((section) => (
                        <div key={section.id} role="group" aria-label={section.label}>
                            <div aria-hidden="true" style={{ padding: '6px 8px 4px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet }}>
                                {section.label}
                            </div>
                            {section.state === 'loading' ? <Note>Searching…</Note> : null}
                            {section.state === 'error' ? <Note>Couldn't search {section.label.toLowerCase()}.</Note> : null}
                            {section.items.map((item) => {
                                index += 1;
                                const i = index;
                                const on = i === activeIndex;
                                return (
                                    <div
                                        key={`${section.id}:${item.id}`}
                                        id={optionId(i)}
                                        role="option"
                                        aria-selected={on}
                                        onMouseDown={(event) => event.preventDefault()}
                                        onMouseEnter={() => setActive(i)}
                                        onClick={() => choose(item)}
                                        style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: radius(6), background: on ? studio.selected : 'transparent', color: studio.text, fontSize: 13, cursor: 'pointer' }}
                                    >
                                        {item.icon ? <span aria-hidden="true" style={{ display: 'inline-flex', color: studio.textFaint, flex: 'none' }}>{item.icon}</span> : null}
                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
                                        {item.hint ? <span style={{ marginLeft: 'auto', paddingLeft: 8, fontSize: 12, color: studio.textFaint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.hint}</span> : null}
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                    {flat.length === 0 && sections.every((s) => s.state === 'ready') ? <Note>{emptyText}</Note> : null}
                </div>
            ) : null}
        </div>
    );
};

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ padding: '4px 8px 6px', fontSize: 12, color: studio.textFaint }}>{children}</div>;

export default CommandSearch;
