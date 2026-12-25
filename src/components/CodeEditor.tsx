import React, { useEffect, useId, useMemo, useRef } from 'react';
import { Annotation, Compartment, EditorSelection, EditorState, Transaction } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLineGutter, highlightSpecialChars, keymap, lineNumbers, placeholder as placeholderExt } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { search, searchKeymap } from '@codemirror/search';
import { setDiagnostics } from '@codemirror/lint';
import type { Diagnostic } from '@codemirror/lint';
import { tags as t } from '@lezer/highlight';
import { studio, radius } from '../theme/studio';
import { languageExtension } from './codeLanguages';
import type { CodeLanguage } from './codeLanguages';
import { editorOffset, placeProblem, toEditorText } from './codeProblems';
import type { CodeProblem, PlacedProblem } from './codeProblems';

// CodeEditor edits code on CodeMirror 6: CEL, Lua, JSON or plain text. It is
// bundled with the page (no CDN), and its colours are the theme tokens, so
// it repaints with the theme like every other part.
//
// - The page owns the text (`value`, `onChange`). A new `value` from the
//   page is not an edit: it is not in the undo history, and it does not
//   call onChange. CodeMirror holds line endings as LF: a CRLF or CR text
//   shows the same, and onChange gives it back with LF.
// - A read-only editor stays a tab stop: the keyboard can move in it,
//   select and copy, but not change the text.
// - `problems` are drawn in the text (an underline, and the message on
//   hover) and listed under it. Each item in the list is a button that puts
//   the cursor on the problem. The editor is aria-invalid while it has an
//   error, and names the list in aria-describedby.
// - Tab is not taken: it moves focus on, as everywhere else (no keyboard
//   trap). Indent with Mod-] and Mod-[.
// - An unknown language throws a RangeError (check data with
//   isCodeLanguage first).

export interface CodeEditorProps {
    value: string;
    onChange?: (value: string) => void;
    /** 'cel', 'lua', 'json' or 'text'. */
    language: CodeLanguage;
    /** The editor's accessible name ("Expression", "Script"). */
    label: string;
    readOnly?: boolean;
    problems?: readonly CodeProblem[];
    /** List the problems under the editor. Default true. */
    showProblems?: boolean;
    /** Line numbers. Default true. */
    lineNumbers?: boolean;
    /** Wrap long lines. Default false. */
    wrap?: boolean;
    /** CSS heights. Default minHeight 120px, maxHeight 480px (then it scrolls). */
    height?: string;
    minHeight?: string;
    maxHeight?: string;
    placeholder?: string;
    /** Spaces per indent. Default 2 (4 for Lua). */
    tabSize?: number;
    autoFocus?: boolean;
    onBlur?: () => void;
    /** Ids of other elements that describe the editor (a field's help). */
    describedBy?: string;
    /** More CodeMirror extensions (completion for a page's columns). */
    extensions?: Extension[];
}

const External = Annotation.define<boolean>();
const NO_EXTENSIONS: Extension[] = [];
const NO_PROBLEMS: readonly CodeProblem[] = [];

const highlight = HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword, t.modifier, t.self], color: studio.codeKeyword },
    { tag: [t.string, t.special(t.string), t.regexp, t.character], color: studio.codeString },
    { tag: [t.number, t.bool, t.atom, t.null, t.integer, t.float], color: studio.codeNumber },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.propertyName, t.standard(t.variableName)], color: studio.codeName },
    { tag: [t.comment, t.lineComment, t.blockComment], color: studio.codeComment, fontStyle: 'italic' },
    { tag: [t.operator, t.punctuation, t.bracket, t.separator], color: studio.textMuted },
    { tag: t.invalid, color: studio.danger },
]);

const theme = EditorView.theme({
    '&': { color: studio.text, backgroundColor: studio.card, fontSize: '13px' },
    '&.cm-focused': { outline: `2px solid ${studio.accent}`, outlineOffset: '-2px' },
    '.cm-scroller': { fontFamily: studio.mono, lineHeight: '1.55' },
    '.cm-content': { caretColor: studio.accent, padding: '6px 0' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: studio.accent, borderLeftWidth: '2px' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': { backgroundColor: studio.selected },
    '.cm-gutters': { backgroundColor: studio.panel, color: studio.textFaint, border: 'none', borderRight: `1px solid ${studio.line}` },
    '.cm-activeLineGutter': { backgroundColor: studio.selected, color: studio.text },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 10px', fontVariantNumeric: 'tabular-nums' },
    '.cm-placeholder': { color: studio.textFaint },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'transparent', outline: `1px solid ${studio.textQuiet}` },
    '.cm-nonmatchingBracket, &.cm-focused .cm-nonmatchingBracket': { backgroundColor: 'transparent', outline: `1px solid ${studio.danger}` },
    '.cm-searchMatch': { backgroundColor: 'transparent', outline: `1px solid ${studio.accent}` },
    '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: studio.selected },
    '.cm-lintRange': { backgroundImage: 'none', textDecorationLine: 'underline', textDecorationStyle: 'wavy', textDecorationSkipInk: 'none', textUnderlineOffset: '3px' },
    '.cm-lintRange-error': { textDecorationColor: studio.danger },
    '.cm-lintRange-warning': { textDecorationColor: studio.warning },
    '.cm-lintRange-info': { textDecorationColor: studio.info },
    '.cm-lintPoint:after': { borderBottomColor: studio.danger },
    '.cm-tooltip': { backgroundColor: studio.card, color: studio.text, border: `1px solid ${studio.line}`, borderRadius: radius(6), boxShadow: '0 8px 24px rgba(0,0,0,0.35)', fontFamily: studio.font },
    '.cm-diagnostic': { padding: '4px 8px', fontFamily: studio.font, fontSize: '12px' },
    '.cm-diagnostic-error': { borderLeft: `3px solid ${studio.danger}` },
    '.cm-diagnostic-warning': { borderLeft: `3px solid ${studio.warning}` },
    '.cm-diagnostic-info': { borderLeft: `3px solid ${studio.info}` },
    '.cm-panels': { backgroundColor: studio.panel, color: studio.text, fontFamily: studio.font, fontSize: '12px' },
    '.cm-panels-top': { borderBottom: `1px solid ${studio.line}` },
    '.cm-panel input, .cm-panel button': { font: 'inherit', color: studio.text, backgroundColor: studio.ground, border: `1px solid ${studio.line}`, borderRadius: radius(4) },
});

const SEVERITY_WORD = { error: 'Error', warning: 'Warning', info: 'Note' } as const;
const SEVERITY_COLOR = { error: studio.danger, warning: studio.warning, info: studio.info } as const;

export const CodeEditor: React.FC<CodeEditorProps> = ({
    value,
    onChange,
    language,
    label,
    readOnly = false,
    problems = NO_PROBLEMS,
    showProblems = true,
    lineNumbers: numbers = true,
    wrap = false,
    height,
    minHeight = '120px',
    maxHeight = '480px',
    placeholder,
    tabSize,
    autoFocus = false,
    onBlur,
    describedBy,
    extensions = NO_EXTENSIONS,
}) => {
    // Refuse an unknown language before anything is drawn.
    const languageExt = useMemo(() => languageExtension(language), [language]);
    const host = useRef<HTMLDivElement>(null);
    const view = useRef<EditorView | null>(null);
    const listId = `tux-code-${useId().replace(/:/g, '')}-problems`;
    const latest = useRef({ onChange, onBlur });
    latest.current = { onChange, onBlur };
    const parts = useRef({ language: new Compartment(), readOnly: new Compartment(), wrap: new Compartment(), numbers: new Compartment(), aria: new Compartment(), tab: new Compartment(), placeholder: new Compartment(), extra: new Compartment(), height: new Compartment() });

    // The text as the view holds it (LF line endings). Problems are placed in
    // it; offsets the page gave in `value` move with it.
    const text = useMemo(() => toEditorText(value), [value]);
    const placed: PlacedProblem[] = useMemo(() => problems.map((p) => placeProblem(text, inEditorText(value, text, p), language === 'json')), [problems, value, text, language]);
    const hasError = placed.some((p) => p.severity === 'error');
    const listShown = showProblems && placed.length > 0;
    const size = tabSize ?? (language === 'lua' ? 4 : 2);
    const aria = {
        'aria-label': label,
        ...(readOnly ? { 'aria-readonly': 'true' } : {}),
        ...(hasError ? { 'aria-invalid': 'true' } : {}),
        ...([describedBy, listShown ? listId : ''].filter(Boolean).length ? { 'aria-describedby': [describedBy, listShown ? listId : ''].filter(Boolean).join(' ') } : {}),
    };
    const heightTheme = EditorView.theme({ '&': { height: height ?? 'auto', minHeight, maxHeight: height ? 'none' : maxHeight }, '.cm-scroller': { overflow: 'auto' } });

    // Make the view once; later props reconfigure it.
    useEffect(() => {
        const c = parts.current;
        const state = EditorState.create({
            doc: text,
            extensions: [
                c.language.of(languageExt),
                c.readOnly.of(EditorState.readOnly.of(readOnly)),
                c.wrap.of(wrap ? EditorView.lineWrapping : []),
                c.numbers.of(numbers ? [lineNumbers(), highlightActiveLineGutter()] : []),
                c.aria.of(EditorView.contentAttributes.of(aria)),
                c.tab.of([EditorState.tabSize.of(size), indentUnit.of(' '.repeat(size))]),
                c.placeholder.of(placeholder ? placeholderExt(placeholder) : []),
                c.extra.of(extensions),
                c.height.of(heightTheme),
                history(),
                drawSelection(),
                highlightSpecialChars(),
                indentOnInput(),
                bracketMatching(),
                search({ top: true }),
                syntaxHighlighting(highlight),
                keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
                theme,
                EditorView.updateListener.of((update) => {
                    if (update.docChanged && !update.transactions.some((tr) => tr.annotation(External))) latest.current.onChange?.(update.state.doc.toString());
                    if (update.focusChanged && !update.view.hasFocus) latest.current.onBlur?.();
                }),
            ],
        });
        const v = new EditorView({ state, parent: host.current! });
        view.current = v;
        if (autoFocus) v.focus();
        return () => {
            v.destroy();
            view.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // The page changed the text: put it in, keeping the cursor where it can.
    useEffect(() => {
        const v = view.current;
        if (!v) return;
        const now = v.state.doc.toString();
        if (now === text) return;
        const head = Math.min(v.state.selection.main.head, text.length);
        // Not in the undo history: undo must not bring back the text from
        // before the page changed it (another file), nor call onChange.
        v.dispatch({ changes: { from: 0, to: now.length, insert: text }, selection: EditorSelection.cursor(head), annotations: [External.of(true), Transaction.addToHistory.of(false)] });
    }, [text]);

    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.language.reconfigure(languageExt) });
    }, [languageExt]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.readOnly.reconfigure(EditorState.readOnly.of(readOnly)) });
    }, [readOnly]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.wrap.reconfigure(wrap ? EditorView.lineWrapping : []) });
    }, [wrap]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.numbers.reconfigure(numbers ? [lineNumbers(), highlightActiveLineGutter()] : []) });
    }, [numbers]);
    const ariaKey = JSON.stringify(aria);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.aria.reconfigure(EditorView.contentAttributes.of(aria)) });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ariaKey]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.tab.reconfigure([EditorState.tabSize.of(size), indentUnit.of(' '.repeat(size))]) });
    }, [size]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.placeholder.reconfigure(placeholder ? placeholderExt(placeholder) : []) });
    }, [placeholder]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.extra.reconfigure(extensions) });
    }, [extensions]);
    useEffect(() => {
        view.current?.dispatch({ effects: parts.current.height.reconfigure(heightTheme) });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [height, minHeight, maxHeight]);

    // The problems, placed in the text the view has now.
    useEffect(() => {
        const v = view.current;
        if (!v) return;
        const doc = v.state.doc.toString();
        const diagnostics: Diagnostic[] = problems.map((p) => {
            const q = placeProblem(doc, inEditorText(value, doc, p), language === 'json');
            return { from: q.from, to: q.to, severity: q.severity, message: q.message, source: q.source };
        });
        v.dispatch(setDiagnostics(v.state, diagnostics));
    }, [problems, value, language]);

    const goTo = (p: PlacedProblem) => {
        const v = view.current;
        if (!v) return;
        const at = Math.min(p.from, v.state.doc.length);
        v.dispatch({ selection: EditorSelection.range(at, Math.min(p.to, v.state.doc.length)), scrollIntoView: true });
        v.focus();
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0, fontFamily: studio.font }}>
            <div ref={host} data-language={language} style={{ borderRadius: radius(6), overflow: 'hidden', border: `1px solid ${hasError ? studio.danger : studio.line}` }} />
            {listShown ? (
                <div id={listId} style={{ fontSize: 12, color: studio.textMuted }}>
                    <span style={{ color: studio.textFaint }}>{placed.length === 1 ? 'One problem' : `${placed.length} problems`}</span>
                    <ul aria-label="Problems" style={{ margin: '4px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {placed.map((p, i) => (
                            <li key={i}>
                                <button
                                    type="button"
                                    className="tux-icon-btn tux-focus"
                                    onClick={() => goTo(p)}
                                    style={{ display: 'flex', alignItems: 'baseline', gap: 8, width: '100%', padding: '3px 6px', border: 0, borderRadius: radius(4), background: 'transparent', color: studio.text, font: 'inherit', fontSize: 12, textAlign: 'left', cursor: 'pointer' }}
                                >
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none', color: studio.textFaint }}>
                                        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: radius('50%'), background: SEVERITY_COLOR[p.severity] }} />
                                        {SEVERITY_WORD[p.severity]}
                                    </span>
                                    <span style={{ flex: 'none', fontFamily: studio.mono, color: studio.textFaint }}>
                                        {p.line}:{p.column}
                                    </span>
                                    <span style={{ overflowWrap: 'anywhere' }}>{p.message}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </div>
    );
};

export default CodeEditor;

// inEditorText moves a problem's offsets from the page's text to the view's
// (CRLF counts 2 in the first, 1 in the second). Lines and columns need no
// change: placeProblem reads CRLF, LF and CR alone as line endings.
function inEditorText(value: string, text: string, p: CodeProblem): CodeProblem {
    if (value === text || (typeof p.from !== 'number' && typeof p.to !== 'number')) return p;
    return { ...p, from: typeof p.from === 'number' ? editorOffset(value, p.from) : p.from, to: typeof p.to === 'number' ? editorOffset(value, p.to) : p.to };
}
