import React, { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { EditorView } from '@codemirror/view';
import { StringStream } from '@codemirror/language';
import { CodeEditor } from './CodeEditor';
import { celParser, isCodeLanguage, languageExtension } from './codeLanguages';
import { jsonPointerRange, placeProblem } from './codeProblems';
import { axeViolations } from './axe.test-helper';

// jsdom has no layout; CodeMirror measures through these.
beforeAll(() => {
    const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) }) as DOMRect;
    const list = () => Object.assign([], { item: () => null }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = rect;
    Range.prototype.getClientRects = list;
    HTMLElement.prototype.getClientRects = list;
});

const content = (container: HTMLElement) => container.querySelector<HTMLElement>('.cm-content')!;
const viewOf = (container: HTMLElement) => EditorView.findFromDOM(container.querySelector<HTMLElement>('.cm-editor')!)!;

// tokens runs the CEL tokenizer over one line: [text, token] pairs.
function tokens(line: string): Array<[string, string | null]> {
    const state = celParser.startState!(2);
    const stream = new StringStream(line, 4, 2);
    const out: Array<[string, string | null]> = [];
    while (!stream.eol()) {
        stream.start = stream.pos;
        const style = celParser.token(stream, state);
        out.push([stream.current(), style]);
    }
    return out.filter(([text]) => text.trim() !== '');
}

describe('CEL tokenizer', () => {
    it('colours keywords, literals, numbers, strings, functions, names and operators', () => {
        expect(tokens(`row.score >= 0.5u && has(row.x) || 'a\\'b' in ["c"] // why`)).toEqual([
            ['row', 'variableName'],
            ['.', 'punctuation'],
            ['score', 'variableName'],
            ['>=', 'operator'],
            ['0.5u', 'number'],
            ['&&', 'operator'],
            ['has', 'fn'],
            ['(', 'bracket'],
            ['row', 'variableName'],
            ['.', 'punctuation'],
            ['x', 'variableName'],
            [')', 'bracket'],
            ['||', 'operator'],
            ["'a\\'b'", 'string'],
            ['in', 'keyword'],
            ['[', 'bracket'],
            ['"c"', 'string'],
            [']', 'bracket'],
            ['// why', 'comment'],
        ]);
    });

    it('reads raw and bytes strings, hex numbers, null, and a character it does not know as invalid', () => {
        expect(tokens(`r'\\d+' b"x" 0xFFu null #`)).toEqual([
            ["r'\\d+'", 'string'],
            ['b"x"', 'string'],
            ['0xFFu', 'number'],
            ['null', 'atom'],
            ['#', 'invalid'],
        ]);
    });

    it('keeps a triple-quoted string open across lines', () => {
        const state = celParser.startState!(2);
        const first = new StringStream(`'''one`, 4, 2);
        expect(celParser.token(first, state)).toBe('string');
        expect(state.triple).toBe("'''");
        const second = new StringStream(`two''' + 1`, 4, 2);
        expect(celParser.token(second, state)).toBe('string');
        expect(second.current()).toBe("two'''");
        expect(state.triple).toBeNull();
    });
});

describe('placeProblem and jsonPointerRange', () => {
    const json = '{\n  "settings": {\n    "model": "gpt",\n    "key": ["a", 2]\n  }\n}';
    it('finds a value by JSON Pointer, the name of an object, and the nearest parent of a missing place', () => {
        const at = (p: string) => {
            const r = jsonPointerRange(json, p)!;
            return json.slice(r.from, r.to);
        };
        expect(at('/settings/model')).toBe('"gpt"');
        expect(at('/settings')).toBe('"settings"');
        expect(at('/settings/key/1')).toBe('2');
        expect(at('/settings/missing')).toBe('"settings"');
        expect(at('')).toBe('{');
        expect(jsonPointerRange('{not json', '/a')).toBeNull();
    });

    it('places by line and column (1-based), by offsets, and clamps a place outside the text', () => {
        const text = 'local x = 1\nreturn y + 1';
        expect(placeProblem(text, { message: 'unknown y', line: 2, column: 8 })).toMatchObject({ from: 19, to: 20, line: 2, column: 8, severity: 'error' });
        expect(placeProblem(text, { message: 'line', line: 2 })).toMatchObject({ from: 12, to: 24 });
        expect(placeProblem(text, { message: 'far', from: 500 })).toMatchObject({ from: 24, to: 24, line: 2 });
        expect(placeProblem(text, { message: 'none' })).toMatchObject({ from: 0, to: 11, line: 1, column: 1 });
        expect(placeProblem(json, { message: 'bad', path: '/settings/model' }, true)).toMatchObject({ line: 3, column: 14 });
    });
});

function Live(props: Partial<React.ComponentProps<typeof CodeEditor>> & { initial?: string; spy?: (v: string) => void }) {
    const [value, setValue] = useState(props.initial ?? 'row.score > 1');
    return (
        <CodeEditor
            language="cel"
            label="Condition"
            {...props}
            value={value}
            onChange={(v) => {
                setValue(v);
                props.spy?.(v);
            }}
        />
    );
}

describe('CodeEditor', () => {
    it('is a labelled multi-line textbox with the text, coloured by the language', () => {
        const { container } = render(<Live />);
        const box = screen.getByRole('textbox', { name: 'Condition' });
        expect(box).toHaveAttribute('aria-multiline', 'true');
        expect(content(container)).toHaveTextContent('row.score > 1');
        expect(container.querySelector('[data-language="cel"]')).not.toBeNull();
        // The highlighter gave the number a class.
        expect(within(content(container)).getByText('1').className).not.toBe('');
    });

    it('reports an edit; a change of value from the page does not echo back', () => {
        const spy = vi.fn();
        const { container, rerender } = render(<CodeEditor language="lua" label="Script" value="return 1" onChange={spy} />);
        act(() => {
            const v = viewOf(container);
            v.dispatch({ changes: { from: v.state.doc.length, insert: ' + 2' } });
        });
        expect(spy).toHaveBeenCalledWith('return 1 + 2');
        spy.mockClear();
        rerender(<CodeEditor language="lua" label="Script" value="return 3" onChange={spy} />);
        expect(viewOf(container).state.doc.toString()).toBe('return 3');
        expect(spy).not.toHaveBeenCalled();
    });

    it('read only: the text cannot change, the box says so, and it stays a tab stop', () => {
        const { container } = render(<CodeEditor language="json" label="Body" value={'{"a": 1}'} readOnly />);
        const box = screen.getByRole('textbox', { name: 'Body' });
        expect(box).toHaveAttribute('aria-readonly', 'true');
        // Editable DOM, read-only state: the keyboard can reach it, move and select.
        expect(box).toHaveAttribute('contenteditable', 'true');
        expect(viewOf(container).state.readOnly).toBe(true);
    });

    it('problems: drawn in the text, listed under it with a word and a place, aria-invalid, and a press goes there', () => {
        const json = '{\n  "model": 3\n}';
        const { container } = render(<CodeEditor language="json" label="Settings" value={json} problems={[{ message: 'Enter text.', path: '/model' }, { message: 'Unused.', severity: 'warning', line: 1 }]} />);
        const box = screen.getByRole('textbox', { name: 'Settings' });
        expect(box).toHaveAttribute('aria-invalid', 'true');
        const list = screen.getByRole('list', { name: 'Problems' });
        expect(box.getAttribute('aria-describedby')).toBe(list.parentElement!.id);
        const items = within(list).getAllByRole('button');
        expect(items[0]).toHaveTextContent('Error2:12Enter text.');
        expect(items[1]).toHaveTextContent('Warning1:1Unused.');
        expect(container.querySelector('.cm-lintRange-error')).toHaveTextContent('3');
        fireEvent.click(items[0]);
        const sel = viewOf(container).state.selection.main;
        expect(json.slice(sel.from, sel.to)).toBe('3');
    });

    it('Tab is not taken by the editor (no keyboard trap)', () => {
        const { container } = render(<Live />);
        const v = viewOf(container);
        const before = v.state.doc.toString();
        act(() => {
            fireEvent.keyDown(content(container), { key: 'Tab', code: 'Tab', keyCode: 9 });
        });
        expect(v.state.doc.toString()).toBe(before);
    });

    it('has no axe violations, with and without problems', async () => {
        const { container, rerender } = render(<CodeEditor language="text" label="Prompt" value="Hello {{ row.name }}" />);
        expect(await axeViolations(container)).toEqual([]);
        rerender(<CodeEditor language="text" label="Prompt" value="Hello {{ row.name }}" problems={[{ message: 'Templates are not supported yet.', from: 6, to: 20 }]} />);
        expect(await axeViolations(container)).toEqual([]);
    });

    it('refuses a language it does not know', () => {
        expect(isCodeLanguage('cel')).toBe(true);
        expect(isCodeLanguage('python')).toBe(false);
        expect(() => languageExtension('python')).toThrow(RangeError);
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(() => render(<CodeEditor language={'python' as never} label="x" value="" />)).toThrow(/unknown language "python"/);
        spy.mockRestore();
    });
});
