// codeProblems.ts places a problem (a diagnostic) in a text: by offsets, by
// line and column, or, in JSON, by a JSON Pointer. CodeEditor uses it; it
// has no CodeMirror in it, so a page can use it to place problems in its
// own list too.

export type CodeProblemSeverity = 'error' | 'warning' | 'info';

export interface CodeProblem {
    message: string;
    /** Default 'error'. */
    severity?: CodeProblemSeverity;
    /**
     * Offsets in the text (0-based, in UTF-16 code units, as JavaScript
     * strings count). They win over line and path.
     */
    from?: number;
    to?: number;
    /**
     * 1-based, as compilers write them. Without a column, the whole line.
     * CRLF, LF and CR alone each end a line. A column counts UTF-16 code
     * units: a character outside the Basic Multilingual Plane (an emoji)
     * counts as 2.
     */
    line?: number;
    column?: number;
    endLine?: number;
    endColumn?: number;
    /** In JSON: a JSON Pointer ('/settings/model'). A missing place goes to its nearest parent that is there. */
    path?: string;
    /** Who found it: 'cel', 'schema', 'server'. */
    source?: string;
}

export interface PlacedProblem extends CodeProblem {
    severity: CodeProblemSeverity;
    from: number;
    to: number;
    /** 1-based line and column of `from`, for the list. */
    line: number;
    column: number;
}

// The lines of a text: where each starts and where its text ends (before
// its line ending, which is CRLF, LF or CR alone).
interface Lines {
    starts: number[];
    ends: number[];
}

function linesOf(text: string): Lines {
    const starts = [0];
    const ends: number[] = [];
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        if (c !== 10 && c !== 13) continue;
        ends.push(i);
        if (c === 13 && text.charCodeAt(i + 1) === 10) i++;
        starts.push(i + 1);
    }
    ends.push(text.length);
    return { starts, ends };
}

/**
 * toEditorText gives the text as CodeMirror holds it: each CRLF or CR alone
 * becomes LF. editorOffset moves an offset in the first text to the same
 * place in the second.
 */
export function toEditorText(text: string): string {
    return text.replace(/\r\n?/g, '\n');
}

export function editorOffset(text: string, offset: number): number {
    let pairs = 0;
    for (let i = text.indexOf('\r\n'); i >= 0 && i + 1 < offset; i = text.indexOf('\r\n', i + 2)) pairs++;
    return offset - pairs;
}

/** placeProblem gives a problem its offsets in `text`. A place outside the text is clamped into it. */
export function placeProblem(text: string, problem: CodeProblem, json = false): PlacedProblem {
    const { starts, ends } = linesOf(text);
    const clamp = (n: number) => Math.max(0, Math.min(text.length, Math.floor(n)));
    let from: number;
    let to: number;
    if (typeof problem.from === 'number') {
        from = clamp(problem.from);
        to = clamp(typeof problem.to === 'number' ? problem.to : problem.from);
    } else if (typeof problem.line === 'number') {
        const li = Math.max(0, Math.min(starts.length - 1, Math.floor(problem.line) - 1));
        const end = ends[li];
        if (typeof problem.column === 'number') {
            from = Math.min(end, starts[li] + Math.max(0, Math.floor(problem.column) - 1));
            if (typeof problem.endLine === 'number' || typeof problem.endColumn === 'number') {
                const le = Math.max(0, Math.min(starts.length - 1, Math.floor(problem.endLine ?? problem.line) - 1));
                to = Math.min(ends[le], starts[le] + Math.max(0, Math.floor(problem.endColumn ?? 1) - 1));
            } else {
                // To the end of the word at the column, else one character.
                const m = /^[\w$]+/.exec(text.slice(from, end));
                to = from + (m ? m[0].length : Math.min(1, end - from));
            }
        } else {
            from = starts[li];
            to = end;
        }
    } else if (json && typeof problem.path === 'string') {
        const r = jsonPointerRange(text, problem.path);
        from = r ? r.from : 0;
        to = r ? r.to : ends[0];
    } else {
        from = 0;
        to = ends[0];
    }
    if (to < from) [from, to] = [to, from];
    let li = 0;
    while (li + 1 < starts.length && starts[li + 1] <= from) li++;
    return { ...problem, severity: problem.severity ?? 'error', from, to, line: li + 1, column: from - starts[li] + 1 };
}

const WS = /\s/;

/**
 * jsonPointerRange finds the place of a JSON Pointer in JSON text: the
 * property's name for an object or a list, the value for anything else.
 * A pointer that goes past what is there gives its nearest parent that is
 * there. Text that is not JSON gives null.
 */
export function jsonPointerRange(text: string, pointer: string): { from: number; to: number } | null {
    const tokens = pointer === '' ? [] : pointer.split('/').slice(1).map((t) => t.replace(/~1/g, '/').replace(/~0/g, '~'));
    let i = 0;
    const ws = () => {
        while (i < text.length && WS.test(text[i])) i++;
    };
    // skip moves i past one value; false when the text is not JSON there.
    const skipString = (): boolean => {
        if (text[i] !== '"') return false;
        i++;
        while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
        if (i >= text.length) return false;
        i++;
        return true;
    };
    const skip = (): boolean => {
        ws();
        const c = text[i];
        if (c === '"') return skipString();
        if (c === '{' || c === '[') {
            // Brackets, with strings skipped whole.
            let depth = 0;
            while (i < text.length) {
                const d = text[i];
                if (d === '"') {
                    if (!skipString()) return false;
                    continue;
                }
                if (d === '{' || d === '[') depth++;
                else if (d === '}' || d === ']') {
                    depth--;
                    if (depth === 0) {
                        i++;
                        return true;
                    }
                }
                i++;
            }
            return false;
        }
        const m = /^(-?\d+(\.\d+)?([eE][+-]?\d+)?|true|false|null)/.exec(text.slice(i, i + 400));
        if (!m) return false;
        i += m[0].length;
        return true;
    };

    // The best place so far: the root value, then each step that is found.
    ws();
    let best: { from: number; to: number } | null = null;
    const valueStart = i;
    if (!skip()) return null;
    best = text[valueStart] === '{' || text[valueStart] === '[' ? { from: valueStart, to: valueStart + 1 } : { from: valueStart, to: i };
    i = valueStart;

    for (const token of tokens) {
        ws();
        const open = text[i];
        if (open === '{') {
            i++;
            let found = false;
            for (;;) {
                ws();
                if (text[i] === '}') break;
                const keyFrom = i;
                if (!skipString()) return best;
                const keyTo = i;
                let key: string;
                try {
                    key = JSON.parse(text.slice(keyFrom, keyTo)) as string;
                } catch {
                    return best;
                }
                ws();
                if (text[i] !== ':') return best;
                i++;
                ws();
                const vFrom = i;
                if (key === token) {
                    const save = i;
                    if (!skip()) return best;
                    const composite = text[vFrom] === '{' || text[vFrom] === '[';
                    best = composite ? { from: keyFrom, to: keyTo } : { from: vFrom, to: i };
                    i = save;
                    found = true;
                    break;
                }
                if (!skip()) return best;
                ws();
                if (text[i] === ',') i++;
                else break;
            }
            if (!found) return best;
        } else if (open === '[') {
            if (!/^\d+$/.test(token)) return best;
            const want = Number(token);
            i++;
            let found = false;
            for (let n = 0; ; n++) {
                ws();
                if (text[i] === ']') break;
                const vFrom = i;
                if (n === want) {
                    const save = i;
                    if (!skip()) return best;
                    const composite = text[vFrom] === '{' || text[vFrom] === '[';
                    best = composite ? { from: vFrom, to: vFrom + 1 } : { from: vFrom, to: i };
                    i = save;
                    found = true;
                    break;
                }
                if (!skip()) return best;
                ws();
                if (text[i] === ',') i++;
                else break;
            }
            if (!found) return best;
        } else {
            return best;
        }
    }
    return best;
}
