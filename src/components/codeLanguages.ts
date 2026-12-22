import { StreamLanguage, LanguageSupport } from '@codemirror/language';
import type { StreamParser } from '@codemirror/language';
import { json } from '@codemirror/lang-json';
import { lua } from '@codemirror/legacy-modes/mode/lua';
import { tags } from '@lezer/highlight';
import type { Extension } from '@codemirror/state';

// The languages of CodeEditor: CEL (Alethic expressions, checks and
// conditions), Lua (scripts), JSON, and plain text. CEL has no CodeMirror
// mode, so a small tokenizer here colours it: keywords, literals, numbers,
// strings (quoted, triple-quoted, raw and bytes), comments, operators, and
// a name before '(' as a function.

export const CODE_LANGUAGES = ['cel', 'lua', 'json', 'text'] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

export function isCodeLanguage(name: unknown): name is CodeLanguage {
    return typeof name === 'string' && (CODE_LANGUAGES as readonly string[]).includes(name);
}

const CEL_KEYWORDS = new Set(['in', 'as', 'break', 'const', 'continue', 'else', 'for', 'function', 'if', 'import', 'let', 'loop', 'package', 'namespace', 'return', 'var', 'void', 'while']);
const CEL_ATOMS = new Set(['true', 'false', 'null']);

interface CelState {
    /** Inside a triple-quoted string: its quote. */
    triple: string | null;
}

export const celParser: StreamParser<CelState> = {
    name: 'cel',
    startState: () => ({ triple: null }),
    token(stream, state) {
        if (state.triple) {
            while (!stream.eol()) {
                if (stream.match(state.triple)) {
                    state.triple = null;
                    return 'string';
                }
                if (stream.next() === '\\') stream.next();
            }
            return 'string';
        }
        if (stream.eatSpace()) return null;
        if (stream.match('//')) {
            stream.skipToEnd();
            return 'comment';
        }
        // Strings: an optional r/R (raw) and b/B (bytes) prefix, then ' or ", single or triple.
        const prefix = stream.match(/^(?:[rR][bB]?|[bB][rR]?)(?=['"])/);
        const raw = Boolean(prefix && /[rR]/.test((prefix as RegExpMatchArray)[0]));
        const q = stream.peek();
        if (q === '"' || q === "'") {
            if (stream.match(q.repeat(3))) {
                state.triple = q.repeat(3);
                while (!stream.eol()) {
                    if (stream.match(state.triple)) {
                        state.triple = null;
                        break;
                    }
                    if (stream.next() === '\\' && !raw) stream.next();
                }
                return 'string';
            }
            stream.next();
            while (!stream.eol()) {
                const c = stream.next();
                if (c === '\\' && !raw) stream.next();
                else if (c === q) break;
            }
            return 'string';
        }
        if (stream.match(/^0[xX][0-9a-fA-F]+[uU]?/) || stream.match(/^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[uU]?/)) return 'number';
        if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) {
            const word = stream.current();
            if (CEL_ATOMS.has(word)) return 'atom';
            if (CEL_KEYWORDS.has(word)) return 'keyword';
            if (stream.match(/^\s*\(/, false)) return 'fn';
            return 'variableName';
        }
        if (stream.match(/^(?:==|!=|<=|>=|&&|\|\||[-+*/%<>!?:])/)) return 'operator';
        if (stream.match(/^[()[\]{}]/)) return 'bracket';
        if (stream.match(/^[.,]/)) return 'punctuation';
        stream.next();
        return 'invalid';
    },
    languageData: { commentTokens: { line: '//' }, closeBrackets: { brackets: ['(', '[', '{', "'", '"'] } },
    tokenTable: { fn: tags.function(tags.variableName) },
};

export const celLanguage = StreamLanguage.define(celParser);
const luaLanguage = StreamLanguage.define(lua);

/** The CodeMirror extension for a language. It throws a RangeError for a name it does not know. */
export function languageExtension(name: string): Extension {
    switch (name) {
        case 'cel':
            return new LanguageSupport(celLanguage);
        case 'lua':
            return new LanguageSupport(luaLanguage);
        case 'json':
            return json();
        case 'text':
            return [];
        default:
            throw new RangeError(`CodeEditor: unknown language "${name}"; use one of ${CODE_LANGUAGES.join(', ')}`);
    }
}
