// Regressions from the review of e7cc860 (0.24.0 before release). Each test
// failed on that code.
import React, { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { EditorView } from '@codemirror/view';
import { undo } from '@codemirror/commands';
import { CodeEditor } from './CodeEditor';
import { SchemaForm } from './SchemaForm';
import { ToastProvider, useToast } from './Toast';
import type { ToastApi } from './Toast';
import { TextDiff } from './TextDiff';
import { OrganizationSwitcher } from './OrganizationSwitcher';
import { compileSchema, initialValue, SchemaError, validateValue, valueAt } from './jsonSchema';
import { studio } from '../theme/studio';

beforeAll(() => {
    const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) }) as DOMRect;
    const list = () => Object.assign([], { item: () => null }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = rect;
    Range.prototype.getClientRects = list;
    HTMLElement.prototype.getClientRects = list;
});

const schemaStart = (schema: unknown) => initialValue(compileSchema(schema));
const viewOf = (c: HTMLElement) => EditorView.findFromDOM(c.querySelector<HTMLElement>('.cm-editor')!)!;

describe('1. CodeEditor: a value from the page is not in the undo history', () => {
    it('undo after the page replaced the text does not bring the old text back, nor call onChange', () => {
        const onChange = vi.fn();
        const { container, rerender } = render(<CodeEditor language="text" label="T" value="one" onChange={onChange} />);
        rerender(<CodeEditor language="text" label="T" value="two" onChange={onChange} />);
        const v = viewOf(container);
        act(() => {
            undo(v);
        });
        expect(v.state.doc.toString()).toBe('two');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('the edits a person makes after it can still be undone', () => {
        const { container, rerender } = render(<CodeEditor language="text" label="T" value="one" onChange={() => {}} />);
        rerender(<CodeEditor language="text" label="T" value="two" onChange={() => {}} />);
        const v = viewOf(container);
        act(() => {
            v.dispatch({ changes: { from: 3, insert: '!' }, userEvent: 'input' });
        });
        act(() => {
            undo(v);
        });
        expect(v.state.doc.toString()).toBe('two');
    });
});

describe('2. SchemaForm: a draft goes with its field', () => {
    function Live({ schema, initial, onSubmit }: { schema: unknown; initial: unknown; onSubmit: (v: unknown) => void }) {
        const [v, setV] = useState<unknown>(initial);
        return (
            <>
                <SchemaForm schema={schema} value={v} onChange={setV} onSubmit={onSubmit} submitLabel="Save" />
                <button type="button" onClick={() => setV({ x: 7 })}>
                    reset
                </button>
            </>
        );
    }

    it('removing the list item with text that is not a number takes its problem away', () => {
        const onSubmit = vi.fn();
        render(<Live schema={{ type: 'object', properties: { n: { type: 'array', items: { type: 'integer' } } } }} initial={{ n: [1, 5] }} onSubmit={onSubmit} />);
        fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'abc' } });
        expect(screen.getByText('Enter a whole number.')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Remove .* 1/ }));
        expect(screen.getAllByRole('textbox').map((i) => (i as HTMLInputElement).value)).toEqual(['5']);
        expect(screen.queryByText('Enter a whole number.')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledWith({ n: [5] });
    });

    it('a new value from the page replaces text that is not a number, and its problem', () => {
        const onSubmit = vi.fn();
        render(<Live schema={{ type: 'object', properties: { x: { type: 'integer' } } }} initial={{ x: 1 }} onSubmit={onSubmit} />);
        fireEvent.change(screen.getByRole('textbox'), { target: { value: '1.x' } });
        fireEvent.click(screen.getByRole('button', { name: 'reset' }));
        expect(screen.getByRole('textbox')).toHaveValue('7');
        expect(screen.queryByText('Enter a whole number.')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledWith({ x: 7 });
    });
});

function grab() {
    const ref: { api?: ToastApi } = {};
    const Grab = () => {
        ref.api = useToast();
        return null;
    };
    return { ref, Grab };
}

describe('3. Toast: the time runs again after the pointer closes the last toast', () => {
    it('a toast shown after that closes by itself', () => {
        vi.useFakeTimers();
        try {
            const { ref, Grab } = grab();
            render(
                <ToastProvider duration={1000}>
                    <Grab />
                </ToastProvider>,
            );
            act(() => {
                ref.api!.show({ title: 'one' });
            });
            fireEvent.mouseEnter(screen.getByRole('region', { name: 'Notifications' }));
            fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
            act(() => {
                ref.api!.show({ title: 'two' });
            });
            act(() => {
                vi.advanceTimersByTime(1500);
            });
            expect(ref.api!.toasts).toEqual([]);
        } finally {
            vi.useRealTimers();
        }
    });

    it('a duration of 2^31 ms or more does not close the toast at once', () => {
        vi.useFakeTimers();
        try {
            const { ref, Grab } = grab();
            render(
                <ToastProvider>
                    <Grab />
                </ToastProvider>,
            );
            act(() => {
                ref.api!.show({ title: 'long', duration: 2 ** 31 });
            });
            act(() => {
                vi.advanceTimersByTime(50);
            });
            expect(ref.api!.toasts).toHaveLength(1);
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('4. jsonSchema refuses or keeps every rule', () => {
    const variants = [
        { type: 'object', required: ['kind'], properties: { kind: { const: 'a' } } },
        { type: 'object', required: ['kind'], properties: { kind: { const: 'b' } } },
    ];

    it('properties and required beside oneOf apply to each variant', () => {
        const n = compileSchema({ type: 'object', required: ['name'], properties: { name: { type: 'string' }, kind: { type: 'string', enum: ['a', 'b'] } }, oneOf: variants });
        expect(validateValue(n, { kind: 'a' })).toEqual([{ path: '/name', message: 'Enter a value.' }]);
        expect(validateValue(n, { kind: 'a', name: 'x' })).toEqual([]);
    });

    it('const and enum on integers, numbers and booleans are checked', () => {
        const n = compileSchema({ type: 'object', properties: { i: { type: 'integer', const: 1 }, b: { type: 'boolean', const: true }, e: { type: 'boolean', enum: [true] } } });
        expect(validateValue(n, { i: 2, b: false, e: false }).map((e) => e.path)).toEqual(['/i', '/b', '/e']);
        expect(validateValue(n, { i: 1, b: true, e: true })).toEqual([]);
    });

    it('allOf keeps the stricter limit, intersects enums, and refuses two different patterns', () => {
        const n = compileSchema({ allOf: [{ type: 'integer', minimum: 1, maximum: 10 }, { minimum: 0, maximum: 5 }] });
        expect(validateValue(n, 0)).toEqual([{ path: '', message: 'Enter 1 or more.' }]);
        expect(validateValue(n, 6)).toEqual([{ path: '', message: 'Enter 5 or less.' }]);
        const e = compileSchema({ allOf: [{ type: 'string', enum: ['a', 'b'] }, { enum: ['b', 'c'] }] });
        expect(validateValue(e, 'a')).toHaveLength(1);
        expect(validateValue(e, 'b')).toEqual([]);
        expect(() => compileSchema({ allOf: [{ type: 'string', pattern: 'a' }, { pattern: 'b' }] })).toThrow(SchemaError);
    });

    it('refuses const or enum on an object or a list', () => {
        expect(() => compileSchema({ type: 'object', const: {} })).toThrow(/const/);
        expect(() => compileSchema({ type: 'array', items: { type: 'string' }, enum: [[]] })).toThrow(/enum/);
    });
});

describe('5. Line numbers read on a diff line', () => {
    it('TextDiff numbers and the CodeEditor gutter use textFaint (4.5:1 on diff lines, tested in themes.test.ts)', () => {
        render(<TextDiff before="a" after="b" />);
        const row = screen.getByText('Added').closest('tr')!;
        expect((row.cells[1] as HTMLElement).style.color).toBe(studio.textFaint);
        const { container } = render(<CodeEditor language="text" label="G" value="x" />);
        const gutter = container.querySelector<HTMLElement>('.cm-gutters')!;
        expect(getComputedStyle(gutter).color).not.toBe('');
        // The theme rule names textFaint, not textQuiet.
        const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join('') + Array.from(document.adoptedStyleSheets ?? []).flatMap((s) => Array.from(s.cssRules).map((r) => r.cssText)).join('');
        expect(css).toMatch(/cm-gutters[^}]*--studio-text-faint/);
    });
});

describe('6. A read-only CodeEditor is a tab stop', () => {
    it('the content can take focus and cannot change from the keyboard', () => {
        const { container } = render(<CodeEditor language="json" label="Body" value={'{"a":1}'} readOnly />);
        const box = screen.getByRole('textbox', { name: 'Body' });
        expect(box).toHaveAttribute('contenteditable', 'true');
        expect(box).toHaveAttribute('aria-readonly', 'true');
        fireEvent.keyDown(box, { key: 'Enter', code: 'Enter', keyCode: 13 });
        expect(viewOf(container).state.doc.toString()).toBe('{"a":1}');
    });
});

describe('7. CRLF text: problems sit where the editor shows them', () => {
    it('the underline and a press on the list item land on the line named', () => {
        const value = 'a = 1\r\nb = 2\r\nbad()';
        const onChange = vi.fn();
        const { container } = render(<CodeEditor language="lua" label="S" value={value} onChange={onChange} problems={[{ message: 'x', line: 3, column: 1 }]} />);
        expect(container.querySelector('.cm-lintRange-error')).toHaveTextContent('bad');
        fireEvent.click(within(screen.getByRole('list', { name: 'Problems' })).getAllByRole('button')[0]);
        const v = viewOf(container);
        const s = v.state.selection.main;
        expect(v.state.doc.sliceString(s.from, s.to)).toBe('bad');
        expect(onChange).not.toHaveBeenCalled();
    });
});

describe('8. Focus never falls to the page body', () => {
    it('Escape on the last toast returns focus to where it was', () => {
        const { ref, Grab } = grab();
        render(
            <ToastProvider>
                <button type="button">page</button>
                <Grab />
            </ToastProvider>,
        );
        act(() => {
            ref.api!.show({ title: 'one', tone: 'danger' });
        });
        const page = screen.getByRole('button', { name: 'page' });
        page.focus();
        fireEvent.keyDown(document, { key: 'F8' });
        const li = document.querySelector<HTMLElement>('[data-tux-toast]')!;
        expect(document.activeElement).toBe(li);
        fireEvent.keyDown(li, { key: 'Escape' });
        expect(document.activeElement).toBe(page);
    });

    it('a TextDiff fold that opens keeps focus in the diff', () => {
        const a = Array.from({ length: 40 }, (_, i) => 'l' + i).join('\n');
        render(<TextDiff before={a} after={a.replace('l20', 'X')} />);
        const button = screen.getAllByRole('button', { name: /Show \d+ unchanged/ })[0];
        button.focus();
        fireEvent.click(button);
        expect(document.activeElement).not.toBe(document.body);
        expect(screen.getByRole('table').closest('[tabindex]')!.contains(document.activeElement)).toBe(true);
    });

    it('a switch that starts while the menu has focus puts focus on the chip', () => {
        const { rerender } = render(<OrganizationSwitcher current="a" organizations={['a', 'b']} />);
        fireEvent.click(screen.getByRole('button', { name: 'Organization: a' }));
        expect(document.activeElement?.getAttribute('role')).toBe('menuitemradio');
        rerender(<OrganizationSwitcher current="a" organizations={['a', 'b']} pending />);
        expect(document.activeElement).toBe(screen.getByRole('button', { name: /Organization: a/ }));
    });

    it('ArrowUp from the find field goes to the last organization', () => {
        render(<OrganizationSwitcher current="a" organizations={['a', 'b', 'c', 'd']} filterAt={2} />);
        fireEvent.click(screen.getByRole('button', { name: 'Organization: a' }));
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
        expect(document.activeElement).toHaveTextContent('d');
    });
});

describe('9. TextDiff line endings', () => {
    it('counts lines split by CR alone against maxLines', () => {
        render(<TextDiff before={Array.from({ length: 30 }, (_, i) => 'l' + i).join('\r')} after="x" maxLines={20} />);
        expect(screen.getByRole('status')).toHaveTextContent('Too large to compare here');
    });

    it('says when only the line endings changed', () => {
        render(<TextDiff before={'a\r\nb'} after={'a\nb'} />);
        expect(screen.getByText(/Only line endings changed/)).toBeInTheDocument();
        expect(screen.queryByText(/No change/)).toBeNull();
    });
});

describe('10. Names of Object.prototype', () => {
    it('an absent optional property named constructor or toString is no problem', () => {
        const n = compileSchema({ type: 'object', properties: { constructor: { type: 'string' }, toString: { type: 'string' } } });
        expect(validateValue(n, {})).toEqual([]);
    });

    it('a $ref into the prototype names nothing', () => {
        for (const ref of ['#/__proto__', '#/constructor', '#/$defs/__proto__', '#/$defs/toString']) {
            expect(() => compileSchema({ $defs: {}, type: 'object', properties: { a: { $ref: ref } } }), ref).toThrow(/names nothing/);
        }
    });

    it('a property named __proto__ is refused', () => {
        const schema = JSON.parse('{"type":"object","properties":{"__proto__":{"type":"string"}}}');
        expect(() => compileSchema(schema)).toThrow(/__proto__/);
    });

    it('valueAt reads own keys only', () => {
        expect(valueAt({}, '/__proto__')).toBeUndefined();
        expect(valueAt({}, '/constructor')).toBeUndefined();
    });

    it('initialValue of a required field named constructor is an own key', () => {
        const n = compileSchema({ type: 'object', required: ['constructor'], properties: { constructor: { type: 'string', default: 'x' } } });
        expect(Object.prototype.hasOwnProperty.call(initialValue(n), 'constructor')).toBe(true);
    });
});

describe('11. Small rules', () => {
    it('a required checkbox with no default counts as false: no problem, and the submit sends false', () => {
        const onSubmit = vi.fn();
        const onChange = vi.fn();
        render(<SchemaForm schema={{ type: 'object', required: ['b'], properties: { b: { type: 'boolean' } } }} value={{}} onChange={onChange} onSubmit={onSubmit} submitLabel="Save" />);
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(screen.queryByText('Enter a value.')).toBeNull();
        expect(onSubmit).toHaveBeenCalledWith({ b: false });
        expect(onChange).toHaveBeenCalledWith({ b: false });
        expect(schemaStart({ type: 'object', required: ['b'], properties: { b: { type: 'boolean' } } })).toEqual({ b: false });
    });

    it('a server problem outside errorBase is listed, not dropped', () => {
        render(<SchemaForm schema={{ type: 'object', properties: { a: { type: 'string' } } }} value={{}} onChange={() => {}} errorBase="processors[2]" errors={[{ path: 'states[0].name', error: 'The name is taken.' }]} />);
        expect(screen.getByRole('alert')).toHaveTextContent('The name is taken.');
    });
});
