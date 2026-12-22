// diffLines compares two texts line by line (Myers' O(ND) algorithm), for
// a version against the one before it.
//
// - The common start and end are taken off first, so a small change in a
//   large text costs little.
// - The work is capped: past `maxEdits` changed lines the middle is shown as
//   one block removed and one added, and `exact` is false. A page never
//   freezes on two unrelated texts.
// - A final line break does not make an empty last line: "a\n" and "a" are
//   one line each, so a text that only gains a final line break shows no
//   change.

export type DiffKind = 'same' | 'added' | 'removed';

export interface DiffLine {
    kind: DiffKind;
    text: string;
    /** The line's number in the text before (same and removed lines). */
    before?: number;
    /** The line's number in the text after (same and added lines). */
    after?: number;
}

export interface DiffResult {
    lines: DiffLine[];
    added: number;
    removed: number;
    /** False when the change was too large to align, and the middle is one removed block and one added block. */
    exact: boolean;
}

export interface DiffOptions {
    /** The most changed lines to align. Default 2000. */
    maxEdits?: number;
}

export function splitLines(text: string): string[] {
    if (text === '') return [];
    const lines = text.split(/\r\n|\n|\r/);
    if (lines[lines.length - 1] === '') lines.pop();
    return lines;
}

export function diffLines(before: string, after: string, { maxEdits = 2000 }: DiffOptions = {}): DiffResult {
    if (typeof before !== 'string' || typeof after !== 'string') throw new TypeError('diffLines: both texts must be strings');
    const a = splitLines(before);
    const b = splitLines(after);

    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let endA = a.length;
    let endB = b.length;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA--;
        endB--;
    }

    // Lines as numbers, so the inner loop compares numbers.
    const ids = new Map<string, number>();
    const id = (s: string) => {
        let v = ids.get(s);
        if (v === undefined) ids.set(s, (v = ids.size));
        return v;
    };
    const x = a.slice(start, endA).map(id);
    const y = b.slice(start, endB).map(id);
    const middle = myers(x, y, maxEdits);

    const lines: DiffLine[] = [];
    for (let i = 0; i < start; i++) lines.push({ kind: 'same', text: a[i], before: i + 1, after: i + 1 });
    let i = start;
    let j = start;
    let added = 0;
    let removed = 0;
    const ops = middle ?? [...x.map(() => 'removed' as const), ...y.map(() => 'added' as const)];
    for (const op of ops) {
        if (op === 'same') {
            lines.push({ kind: 'same', text: a[i], before: i + 1, after: j + 1 });
            i++;
            j++;
        } else if (op === 'removed') {
            lines.push({ kind: 'removed', text: a[i], before: i + 1 });
            i++;
            removed++;
        } else {
            lines.push({ kind: 'added', text: b[j], after: j + 1 });
            j++;
            added++;
        }
    }
    for (let k = endA; k < a.length; k++) lines.push({ kind: 'same', text: a[k], before: k + 1, after: k - endA + endB + 1 });
    return { lines, added, removed, exact: middle !== null };
}

// myers gives the edit script from x to y, removals before additions in each
// change, or null when it needs more than maxEdits edits.
function myers(x: number[], y: number[], maxEdits: number): DiffKind[] | null {
    const n = x.length;
    const m = y.length;
    if (n === 0) return y.map(() => 'added');
    if (m === 0) return x.map(() => 'removed');
    const max = Math.min(n + m, maxEdits);
    const offset = max + 1;
    const v = new Int32Array(2 * max + 3);
    // trace[d] holds v[-d..d] after step d.
    const trace: Int32Array[] = [];
    for (let d = 0; d <= max; d++) {
        for (let k = -d; k <= d; k += 2) {
            let px: number;
            if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) px = v[offset + k + 1];
            else px = v[offset + k - 1] + 1;
            let py = px - k;
            while (px < n && py < m && x[px] === y[py]) {
                px++;
                py++;
            }
            v[offset + k] = px;
            if (px >= n && py >= m) {
                trace.push(v.slice(offset - d, offset + d + 1));
                return backtrack(trace, n, m);
            }
        }
        trace.push(v.slice(offset - d, offset + d + 1));
    }
    return null;
}

function backtrack(trace: Int32Array[], n: number, m: number): DiffKind[] {
    const out: DiffKind[] = [];
    let px = n;
    let py = m;
    for (let d = trace.length - 1; d > 0; d--) {
        const prev = trace[d - 1];
        const at = (k: number) => prev[k + (d - 1)];
        const k = px - py;
        const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
        const pk = down ? k + 1 : k - 1;
        const sx = at(pk);
        const sy = sx - pk;
        while (px > sx + (down ? 0 : 1) && py > sy + (down ? 1 : 0)) {
            out.push('same');
            px--;
            py--;
        }
        if (down) {
            out.push('added');
            py--;
        } else {
            out.push('removed');
            px--;
        }
    }
    while (px > 0 && py > 0) {
        out.push('same');
        px--;
        py--;
    }
    out.reverse();
    // In each run of changes, show the removed lines first, then the added.
    const sorted: DiffKind[] = [];
    let run: DiffKind[] = [];
    const flush = () => {
        sorted.push(...run.filter((r) => r === 'removed'), ...run.filter((r) => r === 'added'));
        run = [];
    };
    for (const op of out) {
        if (op === 'same') {
            flush();
            sorted.push(op);
        } else run.push(op);
    }
    flush();
    return sorted;
}
