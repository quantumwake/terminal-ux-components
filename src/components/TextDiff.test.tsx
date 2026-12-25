import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { TextDiff } from './TextDiff';
import { diffLines, splitLines } from './diffLines';
import { axeViolations } from './axe.test-helper';

// lcs is the length of the longest common subsequence, by the table: the
// slow and plainly right answer to hold diffLines to.
function lcs(a: string[], b: string[]): number {
    const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) t[i][j] = a[i - 1] === b[j - 1] ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]);
    return t[a.length][b.length];
}

// A small random generator with a seed, so a failure repeats.
function random(seed: number) {
    let s = seed;
    return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

describe('diffLines', () => {
    it('gives the lines with their numbers, removed before added', () => {
        const d = diffLines('a\nb\nc\n', 'a\nB\nc\nd');
        expect(d.lines).toEqual([
            { kind: 'same', text: 'a', before: 1, after: 1 },
            { kind: 'removed', text: 'b', before: 2 },
            { kind: 'added', text: 'B', after: 2 },
            { kind: 'same', text: 'c', before: 3, after: 3 },
            { kind: 'added', text: 'd', after: 4 },
        ]);
        expect([d.added, d.removed, d.exact]).toEqual([2, 1, true]);
    });

    it('sees no change in a final line break, and handles empty texts', () => {
        expect(diffLines('a\n', 'a').lines).toEqual([{ kind: 'same', text: 'a', before: 1, after: 1 }]);
        expect(diffLines('', '').lines).toEqual([]);
        expect(diffLines('', 'x').lines).toEqual([{ kind: 'added', text: 'x', after: 1 }]);
        expect(splitLines('a\r\nb')).toEqual(['a', 'b']);
    });

    it('on 300 random pairs: rebuilds both texts, and keeps the most lines (a true LCS)', () => {
        const next = random(7);
        for (let n = 0; n < 300; n++) {
            const make = () => Array.from({ length: Math.floor(next() * 14) }, () => 'abcd'[Math.floor(next() * 4)]);
            const a = make();
            const b = make();
            const d = diffLines(a.join('\n'), b.join('\n'));
            expect(d.lines.filter((l) => l.kind !== 'added').map((l) => l.text)).toEqual(a);
            expect(d.lines.filter((l) => l.kind !== 'removed').map((l) => l.text)).toEqual(b);
            expect(d.lines.filter((l) => l.kind === 'same').length).toBe(lcs(a, b));
        }
    });

    it('past maxEdits: one block out and one block in, and says it is not exact', () => {
        const a = Array.from({ length: 50 }, (_, i) => `a${i}`).join('\n');
        const b = Array.from({ length: 50 }, (_, i) => `b${i}`).join('\n');
        const d = diffLines(`head\n${a}\ntail`, `head\n${b}\ntail`, { maxEdits: 10 });
        expect(d.exact).toBe(false);
        expect(d.lines[0]).toMatchObject({ kind: 'same', text: 'head' });
        expect(d.lines.slice(1, 51).every((l) => l.kind === 'removed')).toBe(true);
        expect(d.lines.slice(51, 101).every((l) => l.kind === 'added')).toBe(true);
        expect(d.lines[101]).toMatchObject({ kind: 'same', text: 'tail', before: 52, after: 52 });
    });

    it('refuses a value that is not text', () => {
        expect(() => diffLines(null as unknown as string, 'a')).toThrow(TypeError);
    });
});

const before = ['local x = 1', 'local y = 2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'return x + y'].join('\n');
const after = ['local x = 1', 'local y = 3', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'return x * y'].join('\n');

describe('TextDiff', () => {
    it('unified: each changed line is a sign and a word, with both line numbers', () => {
        render(<TextDiff before={before} after={after} context={1} beforeLabel="v3" afterLabel="v4" />);
        const table = screen.getByRole('table', { name: 'Changes' });
        const removed = within(table).getAllByText('Removed');
        const added = within(table).getAllByText('Added');
        expect(removed).toHaveLength(2);
        expect(added).toHaveLength(2);
        expect(removed[0].closest('tr')).toHaveTextContent('2−Removedlocal y = 2');
        expect(added[0].closest('tr')).toHaveTextContent('2+Addedlocal y = 3');
        expect(screen.getByText(/added, /)).toHaveTextContent('+2 added, −2 removed');
    });

    it('folds a long run of unchanged lines, and a press shows it', () => {
        render(<TextDiff before={before} after={after} context={1} />);
        expect(screen.queryByText('l5')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Show 5 unchanged lines' }));
        expect(screen.getByText('l5')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /unchanged/ })).toBeNull();
    });

    it('split: before and after side by side, with the view switch', () => {
        const onViewChange = vi.fn();
        render(<TextDiff before={before} after={after} view="split" onViewChange={onViewChange} beforeLabel="Version 3" afterLabel="Version 4" />);
        expect(screen.getByRole('columnheader', { name: 'Version 3' })).toBeInTheDocument();
        const row = screen.getByText('local y = 2').closest('tr')!;
        expect(within(row).getByText('local y = 3')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Side by side' })).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(screen.getByRole('button', { name: 'Unified' }));
        expect(onViewChange).toHaveBeenCalledWith('unified');
    });

    it('shows markup as text, never as HTML', () => {
        const { container } = render(<TextDiff before="" after={'<img src=x onerror="alert(1)">'} />);
        expect(container.querySelector('img')).toBeNull();
        expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    });

    it('says when there is no change', () => {
        render(<TextDiff before="a" after="a" />);
        expect(screen.getByText(/No change/)).toBeInTheDocument();
    });

    it('has no axe violations in either view', async () => {
        const { container, rerender } = render(<TextDiff before={before} after={after} onViewChange={() => {}} />);
        expect(await axeViolations(container)).toEqual([]);
        rerender(<TextDiff before={before} after={after} view="split" onViewChange={() => {}} />);
        expect(await axeViolations(container)).toEqual([]);
    });

    it('refuses texts over maxLines with a message, and a value that is not text', () => {
        render(<TextDiff before={'a\n'.repeat(30)} after="b" maxLines={20} />);
        expect(screen.getByRole('status')).toHaveTextContent('Too large to compare here: 31 lines, 20 at most.');
        expect(screen.queryByRole('table')).toBeNull();
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(() => render(<TextDiff before={42 as unknown as string} after="b" />)).toThrow(TypeError);
        spy.mockRestore();
    });
});
