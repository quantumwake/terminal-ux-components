import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { SchemaForm, words } from './SchemaForm';
import type { SchemaFormProps } from './SchemaForm';
import { axeViolations } from './axe.test-helper';
import kinds from './__fixtures__/alethic-processor-kinds.json';

const schemaOf = (kind: string) => kinds.items.find((k) => k.kind === kind)!.configuration_schema;

// Live keeps the value in state, as a page does, and shows it for asserts.
function Live({ initial, onValue, ...rest }: Omit<SchemaFormProps, 'value' | 'onChange'> & { initial: unknown; onValue?: (v: unknown) => void }) {
    const [value, setValue] = useState<unknown>(initial);
    return (
        <SchemaForm
            {...rest}
            value={value}
            onChange={(v) => {
                setValue(v);
                onValue?.(v);
            }}
        />
    );
}

const small = {
    type: 'object',
    required: ['model'],
    properties: {
        model: { type: 'string', minLength: 1, maxLength: 20, description: 'The name of the model.' },
        max_tokens: { type: 'integer', minimum: 1, maximum: 100 },
        mode: { type: 'string', enum: ['each_row', 'batch'], default: 'each_row' },
        enabled: { type: 'boolean', default: true },
        key: { type: 'array', maxItems: 2, items: { type: 'string', minLength: 1 } },
    },
};

describe('SchemaForm', () => {
    it('labels each field, ties the description to it, and marks the required one', () => {
        render(<SchemaForm schema={small} value={{}} onChange={() => {}} label="Settings" />);
        const model = screen.getByLabelText(/^Model/);
        expect(model).toHaveAttribute('aria-required', 'true');
        expect(model).toHaveAccessibleDescription('The name of the model.');
        expect(screen.getByLabelText(/^Max tokens/)).toHaveAttribute('inputmode', 'numeric');
        expect(screen.getByRole('combobox', { name: /^Mode/ })).toHaveAccessibleDescription('Default: each_row.');
        expect(screen.getByRole('checkbox', { name: 'Enabled' })).toBeChecked();
        expect(screen.getByRole('group', { name: /^Key/ })).toBeInTheDocument();
        expect(screen.getByRole('form', { name: 'Settings' })).toBeInTheDocument();
    });

    it('edits the value: text, a whole number, a select, a checkbox, and a list', () => {
        const onValue = vi.fn();
        render(<Live schema={small} initial={{}} onValue={onValue} />);
        fireEvent.change(screen.getByLabelText(/^Model/), { target: { value: 'm1' } });
        fireEvent.change(screen.getByLabelText(/^Max tokens/), { target: { value: '12' } });
        fireEvent.change(screen.getByRole('combobox', { name: /^Mode/ }), { target: { value: '1' } });
        fireEvent.click(screen.getByRole('checkbox', { name: 'Enabled' }));
        fireEvent.click(screen.getByRole('button', { name: 'Add key' }));
        fireEvent.change(screen.getByLabelText(/^Key 1/), { target: { value: 'id' } });
        expect(onValue).toHaveBeenLastCalledWith({ model: 'm1', max_tokens: 12, mode: 'batch', enabled: false, key: ['id'] });
        fireEvent.click(screen.getByRole('button', { name: 'Add key' }));
        expect(screen.getByRole('button', { name: 'Add key' })).toBeDisabled();
        fireEvent.click(screen.getByRole('button', { name: 'Remove key 1' }));
        expect(onValue).toHaveBeenLastCalledWith({ model: 'm1', max_tokens: 12, mode: 'batch', enabled: false, key: [''] });
        // Clearing an optional field takes it out of the value.
        fireEvent.change(screen.getByLabelText(/^Max tokens/), { target: { value: '' } });
        expect(onValue).toHaveBeenLastCalledWith({ model: 'm1', mode: 'batch', enabled: false, key: [''] });
    });

    it('shows a problem after the field loses focus, with aria-invalid and the text tied to it', () => {
        render(<Live schema={small} initial={{ model: 'm', max_tokens: 500 }} />);
        const field = screen.getByLabelText(/^Max tokens/);
        expect(field).not.toHaveAttribute('aria-invalid');
        fireEvent.blur(field);
        expect(field).toHaveAttribute('aria-invalid', 'true');
        expect(field).toHaveAccessibleDescription('Enter 100 or less.');
    });

    it('keeps text that is not a number yet, with its problem, and does not change the value', () => {
        const onValue = vi.fn();
        render(<Live schema={small} initial={{ model: 'm', max_tokens: 5 }} onValue={onValue} />);
        const field = screen.getByLabelText(/^Max tokens/);
        fireEvent.change(field, { target: { value: '1.5' } });
        expect(field).toHaveValue('1.5');
        expect(onValue).not.toHaveBeenCalled();
        expect(field).toHaveAccessibleDescription('Enter a whole number.');
    });

    it('on submit with problems: no onSubmit, every problem shows, focus goes to the first', () => {
        const onSubmit = vi.fn();
        render(<Live schema={small} initial={{}} onSubmit={onSubmit} submitLabel="Save" />);
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).not.toHaveBeenCalled();
        const model = screen.getByLabelText(/^Model/);
        expect(model).toHaveAttribute('aria-invalid', 'true');
        expect(document.activeElement).toBe(model);
        fireEvent.change(model, { target: { value: 'ok' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledWith({ model: 'ok' });
    });

    it('shows a server problem at its field at once, from the API path form, and the others in a list', () => {
        render(
            <SchemaForm
                schema={schemaOf('llm')}
                value={{ settings: { model: 'x', user_prompt_id: 'nope' } }}
                onChange={() => {}}
                errorBase="processors[2]"
                errors={[
                    { path: 'processors[2].settings.model', error: 'The provider has no such model.' },
                    { path: 'processors[2]', error: 'The processor has no route.' },
                    { path: 'states[0].name', error: 'The state name is taken.' },
                ]}
            />,
        );
        const model = screen.getByLabelText(/^Model/);
        expect(model).toHaveAttribute('aria-invalid', 'true');
        expect(model).toHaveAccessibleDescription(/The provider has no such model\./);
        const list = screen.getByRole('alert');
        expect(list).toHaveTextContent('The processor has no route.');
        // A problem outside errorBase is listed with its own path, never dropped.
        expect(list).toHaveTextContent('states[0].name The state name is taken.');
    });

    it('draws a oneOf as a type select, and a new type starts with its own required fields', () => {
        const onValue = vi.fn();
        render(<Live schema={schemaOf('wasm')} initial={{ settings: { code: { type: 'lua', source: 'return 1' } } }} onValue={onValue} />);
        const code = screen.getByRole('group', { name: /^Code/ });
        const type = within(code).getByRole('combobox', { name: /^Type/ });
        expect(within(code).getByLabelText(/^Source/)).toHaveValue('return 1');
        fireEvent.change(type, { target: { value: '1' } });
        expect(onValue).toHaveBeenLastCalledWith({ settings: { code: { type: 'module' } } });
        expect(within(code).getByLabelText(/^Digest/)).toBeInTheDocument();
        expect(within(code).queryByLabelText(/^Source/)).toBeNull();
    });

    it('takes a field of the host by path (a picker, a code editor), or hides it', () => {
        render(
            <SchemaForm
                schema={schemaOf('llm')}
                value={{ settings: { model: 'x' } }}
                onChange={() => {}}
                fields={{
                    '/settings/secret_id': { label: 'Provider key', render: (p) => <select id={p.id} aria-describedby={p.describedBy}><option>k1</option></select> },
                    '/enabled': { widget: 'hidden' },
                    '/output/computed/*/expression': { widget: 'textarea' },
                }}
            />,
        );
        expect(screen.getByRole('combobox', { name: /^Provider key/ })).toHaveAccessibleDescription(/The secret with the key/);
        expect(screen.queryByRole('checkbox', { name: 'Enabled' })).toBeNull();
    });

    it('read only: no control changes the value, and no add or remove', () => {
        render(<SchemaForm schema={small} value={{ model: 'm', key: ['a'] }} onChange={() => {}} readOnly />);
        expect(screen.getByLabelText(/^Model/)).toHaveAttribute('readonly');
        expect(screen.getByRole('checkbox', { name: 'Enabled' })).toBeDisabled();
        expect(screen.queryByRole('button', { name: /Add|Remove/ })).toBeNull();
    });

    it('has no axe violations for each Alethic processor kind', async () => {
        for (const kind of kinds.items) {
            const { container, unmount } = render(<SchemaForm schema={kind.configuration_schema} value={{ settings: {} }} onChange={() => {}} label={kind.kind} showErrors />);
            expect(await axeViolations(container), kind.kind).toEqual([]);
            unmount();
        }
    });

    it('refuses a schema it cannot show: says why, draws no field, and tells the host', () => {
        const onSchemaError = vi.fn();
        render(<SchemaForm schema={{ type: 'object', properties: { a: { anyOf: [{ type: 'string' }] } } }} value={{}} onChange={() => {}} onSchemaError={onSchemaError} />);
        expect(screen.getByRole('alert')).toHaveTextContent('This form cannot be shown');
        expect(screen.getByRole('alert')).toHaveTextContent('#/properties/a: the keyword "anyOf" is not supported');
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(onSchemaError).toHaveBeenCalledWith(expect.objectContaining({ name: 'SchemaError', at: '/properties/a' }));
    });

    it('turns a property name into words', () => {
        expect(words('max_tokens')).toBe('Max tokens');
        expect(words('batchMaxRows')).toBe('Batch max rows');
    });
});
