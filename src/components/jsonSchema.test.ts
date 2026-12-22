import { describe, expect, it } from 'vitest';
import { compileSchema, initialValue, SchemaError, toPointer, validateValue, valueAt } from './jsonSchema';
import type { ObjectNode, OneOfNode } from './jsonSchema';
import kinds from './__fixtures__/alethic-processor-kinds.json';

const schemaOf = (kind: string) => kinds.items.find((k) => k.kind === kind)!.configuration_schema;

describe('compileSchema: the Alethic processor kinds', () => {
    it.each(kinds.items.map((k) => [k.kind, k.configuration_schema] as const))('reads the %s configuration schema', (_kind, schema) => {
        const node = compileSchema(schema) as ObjectNode;
        expect(node.kind).toBe('object');
        expect(node.closed).toBe(true);
        expect(node.properties.map((p) => p.name)).toEqual(['enabled', 'input', 'output', 'limits', 'settings']);
        expect(node.properties.find((p) => p.name === 'settings')!.required).toBe(true);
    });

    it('merges allOf with the description beside it, and keeps pattern, length and limits', () => {
        const node = compileSchema(schemaOf('llm')) as ObjectNode;
        const settings = node.properties.find((p) => p.name === 'settings')!.node as ObjectNode;
        const secret = settings.properties.find((p) => p.name === 'secret_id')!.node;
        expect(secret.kind).toBe('string');
        expect(secret.description).toMatch(/The secret with the key/);
        expect(secret.kind === 'string' && secret.pattern?.test('0190c8e2-7b1c-7f00-8000-000000000000')).toBe(true);
        const topP = settings.properties.find((p) => p.name === 'top_p')!.node;
        expect(topP).toMatchObject({ kind: 'number', minimum: 0, maximum: 1 });
    });

    it('finds the discriminator of a oneOf without the OpenAPI keyword (the engine drops it)', () => {
        const node = compileSchema(schemaOf('wasm')) as ObjectNode;
        const settings = node.properties.find((p) => p.name === 'settings')!.node as ObjectNode;
        const code = settings.properties.find((p) => p.name === 'code')!.node as OneOfNode;
        expect(code.kind).toBe('oneOf');
        expect(code.discriminator).toBe('type');
        expect(code.variants.map((v) => v.value)).toEqual(['lua', 'module']);
    });
});

describe('validateValue', () => {
    const llm = compileSchema(schemaOf('llm'));

    it('accepts a correct configuration and names each problem by a JSON Pointer', () => {
        expect(validateValue(llm, { settings: { model: 'gpt', user_prompt_id: '0190c8e2-7b1c-7f00-8000-000000000000' } })).toEqual([]);
        const problems = validateValue(llm, { settings: { model: '', top_p: 2, max_tokens: 1.5 }, limits: { max_attempts: 0 }, extra: 1 });
        expect(problems).toEqual(
            expect.arrayContaining([
                { path: '/settings/model', message: 'Enter a value.' },
                { path: '/settings/user_prompt_id', message: 'Enter a value.' },
                { path: '/settings/top_p', message: 'Enter 1 or less.' },
                { path: '/settings/max_tokens', message: 'Enter a whole number.' },
                { path: '/limits/max_attempts', message: 'Enter 1 or more.' },
                { path: '/extra', message: 'This field is not permitted here.' },
            ]),
        );
    });

    it('checks the pattern, the enum, a list and a oneOf variant', () => {
        const join = compileSchema(schemaOf('join'));
        expect(validateValue(join, { settings: { key: [] } })).toEqual([{ path: '/settings/key', message: 'Add one item or more.' }]);
        const files = compileSchema(schemaOf('file_source'));
        expect(validateValue(files, { settings: { read_as: 'pdf', table: { delimiter: '"' } } })).toEqual([
            { path: '/settings/read_as', message: 'Select one of the values in the list.' },
            { path: '/settings/table/delimiter', message: 'The value does not have the necessary form.' },
        ]);
        const wasm = compileSchema(schemaOf('wasm'));
        expect(validateValue(wasm, { settings: { code: { type: 'lua' } } })).toEqual([{ path: '/settings/code/source', message: 'Enter a value.' }]);
        expect(validateValue(wasm, { settings: { code: { type: 'python' } } })).toEqual([{ path: '/settings/code/type', message: 'Select a type.' }]);
    });

    it('starts from the required fields only, so the server applies its defaults', () => {
        expect(initialValue(compileSchema(schemaOf('wasm')))).toEqual({ settings: { code: { type: 'lua' } } });
        expect(initialValue(compileSchema(schemaOf('expression')))).toEqual({ settings: {} });
    });
});

describe('toPointer', () => {
    it('turns the API path form into a JSON Pointer, and takes a base off', () => {
        expect(toPointer('processors[2].settings.model')).toBe('/processors/2/settings/model');
        expect(toPointer('processors[2].settings.model', 'processors[2]')).toBe('/settings/model');
        expect(toPointer('/settings/model')).toBe('/settings/model');
        expect(toPointer('states[0].name', 'processors[2]')).toBeNull();
        expect(toPointer('a/b')).toBe('/a~1b');
        expect(valueAt({ a: [{ 'b/c': 1 }] }, '/a/0/b~1c')).toBe(1);
    });
});

describe('compileSchema refuses what a form cannot show', () => {
    const refuse = (schema: unknown) => {
        try {
            compileSchema(schema);
        } catch (e) {
            expect(e).toBeInstanceOf(SchemaError);
            return (e as SchemaError).message;
        }
        throw new Error('not refused');
    };
    it.each([
        ['not an object', 'text', /not an object/],
        ['anyOf', { anyOf: [{ type: 'string' }] }, /"anyOf" is not supported/],
        ['if/then', { type: 'object', if: {}, then: {} }, /"if" is not supported/],
        ['a remote $ref', { $ref: 'https://example.com/s.json' }, /another document/],
        ['a $ref to nothing', { $ref: '#/$defs/Missing' }, /names nothing/],
        ['a cycle', { $ref: '#/$defs/A', $defs: { A: { type: 'object', properties: { child: { $ref: '#/$defs/A' } } } } }, /cycle/],
        ['a cycle through allOf', { $ref: '#/$defs/A', $defs: { A: { allOf: [{ $ref: '#/$defs/A' }] } } }, /cycle/],
        ['a list of types', { type: ['string', 'null'] }, /list of types/],
        ['a map', { type: 'object', additionalProperties: { type: 'string' } }, /a map/],
        ['a bad pattern', { type: 'string', pattern: '(' }, /not a regular expression/],
        ['allOf with two types', { allOf: [{ type: 'string' }, { type: 'integer' }] }, /joins the types/],
        ['a oneOf of strings', { oneOf: [{ type: 'string' }, { type: 'integer' }] }, /only for objects/],
        ['a oneOf with no discriminator', { oneOf: [{ type: 'object', properties: { a: { type: 'string' } } }, { type: 'object', properties: { b: { type: 'string' } } }] }, /one required property/],
        ['no type', { description: 'what' }, /no type/],
        ['a required name with no schema', { type: 'object', required: ['x'], properties: {} }, /"x" is required/],
        ['a negative maxLength', { type: 'string', maxLength: -1 }, /maxLength/],
    ])('%s', (_name, schema, message) => {
        expect(refuse(schema)).toMatch(message);
    });
});
