// CodeSnippets.tsx — the same task written several ways (a CLI, a Python
// client, a Go client, curl), one tab each, with a copy button for the
// tab in view. It is for "how do I connect" panels: short, ready-to-run
// text the reader copies into a terminal or an editor.
//
// Layout, top to bottom, so nothing jams on one line at phone width:
//   the tab strip   wraps onto a second row when the tabs do not fit
//   the code well   the recessed terminal surface; long lines scroll
//                   inside the well, never the page
//   the foot        the tab's note on the left, copy on the right
//
// The host owns the text. A snippet may carry a secret the host chose to
// show (a show-once key); nothing here stores or logs it.
import React, { ReactNode, useId, useRef, useState } from 'react';
import { Check, Clipboard } from 'lucide-react';
import { studio, radius } from '../theme/studio';

export interface CodeSnippet {
    /** Stable id; the tab's key and the value onChange reports. */
    id: string;
    /** The tab's label ("statefs CLI", "Python"). */
    label: string;
    /** The text shown and copied, exactly. */
    code: string;
    /** A line under the code (what it needs, what it prints). */
    note?: ReactNode;
}

export interface CodeSnippetsProps {
    snippets: CodeSnippet[];
    /** The tab in view (controlled). Without it the first tab opens. */
    value?: string;
    onChange?: (id: string) => void;
    /** The tab strip's accessible name. */
    label?: string;
    copyLabel?: string;
    copiedLabel?: string;
    className?: string;
}

const tabStyle = (selected: boolean): React.CSSProperties => ({
    border: 0,
    borderRadius: radius(6),
    padding: '6px 10px',
    font: 'inherit',
    fontSize: 13,
    lineHeight: '18px',
    cursor: 'pointer',
    background: selected ? studio.segment : 'transparent',
    color: selected ? studio.text : studio.textFaint,
});

export const CodeSnippets: React.FC<CodeSnippetsProps> = ({
    snippets,
    value,
    onChange,
    label = 'Snippets',
    copyLabel = 'Copy',
    copiedLabel = 'Copied',
    className = '',
}) => {
    const base = useId();
    const [own, setOwn] = useState<string | undefined>(undefined);
    const [copied, setCopied] = useState('');
    const codeRef = useRef<HTMLPreElement>(null);
    const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    if (snippets.length === 0) return null;

    const wanted = value ?? own;
    const current = snippets.find((s) => s.id === wanted) ?? snippets[0];
    const pick = (id: string) => {
        setOwn(id);
        setCopied('');
        onChange?.(id);
    };

    // Arrow keys move along the strip (the WAI-ARIA tabs pattern), Home
    // and End jump to its ends; focus follows the pick.
    const onKey = (e: React.KeyboardEvent) => {
        const at = snippets.findIndex((s) => s.id === current.id);
        const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: snippets.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const next = snippets[(to + snippets.length) % snippets.length];
        pick(next.id);
        tabRefs.current[next.id]?.focus();
    };

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(current.code);
            setCopied(current.id);
            setTimeout(() => setCopied((c) => (c === current.id ? '' : c)), 1500);
        } catch {
            // No clipboard (an insecure context): select the text instead,
            // so one keystroke copies it.
            const el = codeRef.current;
            const sel = typeof window === 'undefined' ? null : window.getSelection();
            if (!el || !sel) return;
            const range = document.createRange();
            range.selectNodeContents(el);
            sel.removeAllRanges();
            sel.addRange(range);
        }
    };

    const panelId = `${base}-panel`;
    const done = copied === current.id;
    return (
        <div
            className={className}
            data-code-snippets=""
            style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0, fontFamily: studio.font, color: studio.text }}
        >
            {snippets.length > 1 && (
                <div
                    role="tablist"
                    aria-label={label}
                    onKeyDown={onKey}
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 4,
                        alignSelf: 'flex-start',
                        maxWidth: '100%',
                        background: studio.track,
                        border: `1px solid ${studio.line}`,
                        borderRadius: radius(8),
                        padding: 3,
                    }}
                >
                    {snippets.map((s) => {
                        const selected = s.id === current.id;
                        return (
                            <button
                                key={s.id}
                                ref={(el) => {
                                    tabRefs.current[s.id] = el;
                                }}
                                id={`${base}-tab-${s.id}`}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                aria-controls={panelId}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => pick(s.id)}
                                style={tabStyle(selected)}
                            >
                                {s.label}
                            </button>
                        );
                    })}
                </div>
            )}
            <div
                id={panelId}
                role={snippets.length > 1 ? 'tabpanel' : undefined}
                aria-labelledby={snippets.length > 1 ? `${base}-tab-${current.id}` : undefined}
                style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}
            >
                <pre
                    ref={codeRef}
                    tabIndex={0}
                    aria-label={`${current.label} code`}
                    style={{
                        margin: 0,
                        padding: '10px 12px',
                        background: studio.terminal,
                        border: `1px solid ${studio.line}`,
                        borderRadius: radius(6),
                        fontFamily: studio.mono,
                        fontSize: 12,
                        lineHeight: 1.6,
                        color: studio.text,
                        whiteSpace: 'pre',
                        overflowX: 'auto',
                        maxWidth: '100%',
                    }}
                >
                    <code>{current.code}</code>
                </pre>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ fontSize: 12, lineHeight: 1.5, color: studio.textFaint, minWidth: 0 }}>{current.note}</div>
                    <button
                        type="button"
                        onClick={copy}
                        aria-label={done ? copiedLabel : `${copyLabel} ${current.label}`}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            flexShrink: 0,
                            padding: '5px 10px',
                            borderRadius: radius(6),
                            border: `1px solid ${studio.line}`,
                            background: studio.card,
                            color: studio.text,
                            font: 'inherit',
                            fontSize: 12,
                            cursor: 'pointer',
                        }}
                    >
                        {done ? <Check style={{ width: 12, height: 12 }} aria-hidden /> : <Clipboard style={{ width: 12, height: 12 }} aria-hidden />}
                        {done ? copiedLabel : copyLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CodeSnippets;
