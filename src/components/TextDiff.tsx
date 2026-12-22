import React, { useEffect, useMemo, useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';
import { diffLines, splitLines } from './diffLines';
import type { DiffLine } from './diffLines';

// TextDiff shows two versions of a text: unified (one column, removed lines
// then added ones) or split (before on the left, after on the right).
//
// - Each changed line is a sign (+ or −) and a word for screen readers
//   ("Added", "Removed"), not colour alone; the line's surface is
//   `diffAdded` or `diffRemoved`.
// - Long runs of unchanged lines fold to a button ("Show 24 unchanged
//   lines"); `context` lines stay around each change.
// - The texts are React text nodes: nothing is parsed as HTML.
// - Texts over `maxLines` are not compared; the component says so.

export type TextDiffView = 'unified' | 'split';

export interface TextDiffProps {
    before: string;
    after: string;
    /** Default 'unified'. */
    view?: TextDiffView;
    /** With it, a switch between the two views is drawn above the diff. */
    onViewChange?: (view: TextDiffView) => void;
    /** The names of the versions: 'Version 3', 'Version 4'. Default 'Before', 'After'. */
    beforeLabel?: string;
    afterLabel?: string;
    /** Unchanged lines kept around each change. Default 3. */
    context?: number;
    /** Wrap long lines (default) or scroll sideways. */
    wrap?: boolean;
    /** Lines in the two texts together at most. Default 20000. */
    maxLines?: number;
    /** The table's accessible name. Default 'Changes'. */
    label?: string;
}

type Block = { type: 'lines'; lines: DiffLine[] } | { type: 'fold'; id: number; lines: DiffLine[] };

// blocks folds each run of unchanged lines longer than 2 * context + 1.
function blocks(lines: DiffLine[], context: number, open: Set<number>): Block[] {
    const out: Block[] = [];
    let i = 0;
    let buffer: DiffLine[] = [];
    const push = (l: DiffLine[]) => {
        if (l.length === 0) return;
        buffer.push(...l);
    };
    const flush = () => {
        if (buffer.length) out.push({ type: 'lines', lines: buffer });
        buffer = [];
    };
    while (i < lines.length) {
        if (lines[i].kind !== 'same') {
            push([lines[i]]);
            i++;
            continue;
        }
        let j = i;
        while (j < lines.length && lines[j].kind === 'same') j++;
        const run = lines.slice(i, j);
        const head = i === 0 ? 0 : context;
        const tail = j === lines.length ? 0 : context;
        const id = i;
        if (run.length > head + tail + 1 && !open.has(id)) {
            push(run.slice(0, head));
            flush();
            out.push({ type: 'fold', id, lines: run.slice(head, run.length - tail) });
            push(run.slice(run.length - tail));
        } else push(run);
        i = j;
    }
    flush();
    return out;
}

// pairs lays a block of lines out as split rows: in each change, the i-th
// removed line beside the i-th added line.
function pairs(lines: DiffLine[]): Array<[DiffLine | null, DiffLine | null]> {
    const out: Array<[DiffLine | null, DiffLine | null]> = [];
    let i = 0;
    while (i < lines.length) {
        if (lines[i].kind === 'same') {
            out.push([lines[i], lines[i]]);
            i++;
            continue;
        }
        const removed: DiffLine[] = [];
        const added: DiffLine[] = [];
        while (i < lines.length && lines[i].kind === 'removed') removed.push(lines[i++]);
        while (i < lines.length && lines[i].kind === 'added') added.push(lines[i++]);
        for (let k = 0; k < Math.max(removed.length, added.length); k++) out.push([removed[k] ?? null, added[k] ?? null]);
    }
    return out;
}

export const TextDiff: React.FC<TextDiffProps> = ({ before, after, view = 'unified', onViewChange, beforeLabel = 'Before', afterLabel = 'After', context = 3, wrap = true, maxLines = 20000, label = 'Changes' }) => {
    const [open, setOpen] = useState<Set<number>>(() => new Set());
    // The before-side number of the first line a fold showed: focus goes to
    // that row, as the fold's button is gone.
    const [reveal, setReveal] = useState<number | null>(null);
    const scroller = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (reveal === null) return;
        scroller.current?.querySelector<HTMLElement>(`tr[data-before="${reveal}"]`)?.focus();
        setReveal(null);
    }, [reveal]);
    const lineCount = useMemo(() => count(before) + count(after), [before, after]);
    const tooLarge = lineCount > maxLines;
    const result = useMemo(() => (tooLarge ? null : diffLines(before, after)), [before, after, tooLarge]);
    const shown = useMemo(() => (result ? blocks(result.lines, Math.max(0, context), open) : []), [result, context, open]);

    const toggle = onViewChange ? (
        <div role="group" aria-label="View" style={{ display: 'inline-flex', gap: 2, padding: 2, borderRadius: radius(6), background: studio.track }}>
            {(['unified', 'split'] as const).map((v) => (
                <button key={v} type="button" className="tux-icon-btn tux-focus" aria-pressed={view === v} onClick={() => onViewChange(v)} style={{ height: 26, padding: '0 10px', border: 0, borderRadius: radius(4), background: view === v ? studio.segment : 'transparent', color: view === v ? studio.text : studio.textFaint, font: 'inherit', fontSize: 12, cursor: 'pointer' }}>
                    {v === 'unified' ? 'Unified' : 'Side by side'}
                </button>
            ))}
        </div>
    ) : null;

    const head = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {result ? (
                <span style={{ fontSize: 12, color: studio.textFaint }}>
                    <span style={{ fontFamily: studio.mono, color: studio.text }}>+{result.added}</span> added, <span style={{ fontFamily: studio.mono, color: studio.text }}>−{result.removed}</span> removed
                    {result.added === 0 && result.removed === 0 ? (before === after ? ' · No change' : ' · Only line endings changed') : ''}
                    {!result.exact ? ' · Too many changes to align: shown as one block out and one block in' : ''}
                </span>
            ) : null}
            <span style={{ flex: '1 1 auto' }} />
            {toggle}
        </div>
    );

    if (tooLarge) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: studio.font, fontSize: 13, color: studio.text }}>
                {head}
                <div role="status" style={{ padding: '10px 12px', borderRadius: radius(6), background: studio.card, color: studio.textMuted }}>
                    Too large to compare here: {lineCount.toLocaleString('en-US')} lines, {maxLines.toLocaleString('en-US')} at most.
                </div>
            </div>
        );
    }

    const cell: React.CSSProperties = { padding: '0 10px', fontFamily: studio.mono, fontSize: 12, lineHeight: '20px', whiteSpace: wrap ? 'pre-wrap' : 'pre', overflowWrap: wrap ? 'anywhere' : 'normal', verticalAlign: 'top', color: studio.text };
    const num: React.CSSProperties = { ...cell, width: '1%', padding: '0 8px', textAlign: 'right', color: studio.textFaint, whiteSpace: 'nowrap', userSelect: 'none', fontVariantNumeric: 'tabular-nums' };
    const surface = (l: DiffLine | null): string | undefined => (!l ? studio.panel : l.kind === 'added' ? studio.diffAdded : l.kind === 'removed' ? studio.diffRemoved : undefined);
    const columns = view === 'split' ? 6 : 4;

    const foldRow = (b: Extract<Block, { type: 'fold' }>) => (
        <tr key={`f${b.id}`}>
            <td colSpan={columns} style={{ padding: 0, background: studio.panel }}>
                <button type="button" className="tux-icon-btn tux-focus" onClick={() => {
                        setOpen((s) => new Set(s).add(b.id));
                        setReveal(b.lines[0].before ?? null);
                    }} style={{ width: '100%', height: 24, border: 0, background: 'transparent', color: studio.textFaint, font: 'inherit', fontFamily: studio.font, fontSize: 12, textAlign: 'left', padding: '0 10px', cursor: 'pointer' }}>
                    {b.lines.length === 1 ? 'Show 1 unchanged line' : `Show ${b.lines.length} unchanged lines`}
                </button>
            </td>
        </tr>
    );

    const rows: React.ReactNode[] = [];
    for (const b of shown) {
        if (b.type === 'fold') {
            rows.push(foldRow(b));
            continue;
        }
        if (view === 'split') {
            pairs(b.lines).forEach(([l, r], i) => {
                rows.push(
                    <tr key={`${l?.before ?? 'x'}:${r?.after ?? 'x'}:${i}`} data-before={l?.kind === 'same' ? l.before : undefined} tabIndex={l?.kind === 'same' ? -1 : undefined} className="tux-focus">
                        <td style={{ ...num, background: surface(l) }}>{l?.before ?? ''}</td>
                        <Sign line={l?.kind === 'same' ? null : l} style={{ ...cell, background: surface(l) }} />
                        <td style={{ ...cell, width: '49%', background: surface(l) }}>{l ? l.text || '\u00a0' : ''}</td>
                        <td style={{ ...num, background: surface(r), borderLeft: `1px solid ${studio.line}` }}>{r?.after ?? ''}</td>
                        <Sign line={r?.kind === 'same' ? null : r} style={{ ...cell, background: surface(r) }} />
                        <td style={{ ...cell, width: '49%', background: surface(r) }}>{r ? r.text || '\u00a0' : ''}</td>
                    </tr>,
                );
            });
        } else {
            b.lines.forEach((l) => {
                rows.push(
                    <tr key={`${l.kind}:${l.before ?? ''}:${l.after ?? ''}`} data-before={l.kind === 'same' ? l.before : undefined} tabIndex={l.kind === 'same' ? -1 : undefined} className="tux-focus" style={{ background: surface(l) }}>
                        <td style={num}>{l.before ?? ''}</td>
                        <td style={num}>{l.after ?? ''}</td>
                        <Sign line={l} style={cell} />
                        <td style={cell}>{l.text || '\u00a0'}</td>
                    </tr>,
                );
            });
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: studio.font, fontSize: 13, color: studio.text, minWidth: 0 }}>
            <ShellStyles />
            {head}
            {/* A tab stop, so the keyboard can scroll a long or wide diff. */}
            <div ref={scroller} className="tux-scroll tux-focus" tabIndex={0} style={{ overflow: 'auto', borderRadius: radius(8), background: studio.card }}>
                <table aria-label={label} style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' }}>
                    <thead>
                        {view === 'split' ? (
                            <tr>
                                <th colSpan={3} scope="colgroup" style={headCell}>
                                    {beforeLabel}
                                </th>
                                <th colSpan={3} scope="colgroup" style={{ ...headCell, borderLeft: `1px solid ${studio.line}` }}>
                                    {afterLabel}
                                </th>
                            </tr>
                        ) : (
                            <tr>
                                <th scope="col" style={{ ...headCell, textAlign: 'right' }}>
                                    {beforeLabel}
                                </th>
                                <th scope="col" style={{ ...headCell, textAlign: 'right' }}>
                                    {afterLabel}
                                </th>
                                <th scope="col" style={headCell}>
                                    <span style={visuallyHidden}>Change</span>
                                </th>
                                <th scope="col" style={headCell}>
                                    <span style={visuallyHidden}>Text</span>
                                </th>
                            </tr>
                        )}
                    </thead>
                    <tbody>{rows}</tbody>
                </table>
            </div>
        </div>
    );
};

// count is the number of lines as the diff finds them (splitLines: CRLF, LF
// and CR alone each end a line; a line ending at the end adds no line).
function count(text: string): number {
    if (typeof text !== 'string') throw new TypeError('TextDiff: before and after must be strings');
    return splitLines(text).length;
}

const Sign: React.FC<{ line: DiffLine | null; style: React.CSSProperties }> = ({ line, style }) => {
    const kind = line?.kind;
    return (
        <td style={{ ...style, width: '1%', padding: '0 4px', textAlign: 'center', color: kind === 'added' ? studio.success : kind === 'removed' ? studio.danger : studio.textQuiet }}>
            {kind === 'added' || kind === 'removed' ? (
                <>
                    <span aria-hidden="true">{kind === 'added' ? '+' : '−'}</span>
                    <span style={visuallyHidden}>{kind === 'added' ? 'Added' : 'Removed'}</span>
                </>
            ) : null}
        </td>
    );
};

const headCell: React.CSSProperties = { padding: '6px 10px', fontFamily: studio.font, fontSize: 12, fontWeight: 400, color: studio.textFaint, textAlign: 'left', background: studio.panel, borderBottom: `1px solid ${studio.line}`, whiteSpace: 'nowrap' };

const visuallyHidden: React.CSSProperties = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

export default TextDiff;
