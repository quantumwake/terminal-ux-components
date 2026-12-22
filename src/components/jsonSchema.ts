// jsonSchema.ts reads the subset of JSON Schema (draft 2020-12) that a form
// can show, checks a value against it, and names each problem by a JSON
// Pointer (RFC 6901), for SchemaForm.
//
// The subset is what the Alethic API documents use (api.yaml, and the
// configuration schema of each processor kind): objects with properties and
// required; strings with enum, const, pattern, minLength, maxLength and
// format; integers and numbers with minimum and maximum; booleans; arrays
// with items, minItems and maxItems; local $ref (#/$defs/…); allOf, merged;
// oneOf of objects told apart by one property (the OpenAPI discriminator);
// title, description and default.
//
// compileSchema refuses anything else with a SchemaError that names the
// place, so a form never silently drops a rule it cannot show: anyOf, not,
// if/then/else, patternProperties, a remote $ref, a type list, a map
// (additionalProperties with a schema), a cycle of $ref.

export type JsonSchema = { [keyword: string]: unknown } | boolean;

interface Common {
    /** Where this node is in the schema, for messages: '#/properties/settings'. */
    at: string;
    title?: string;
    description?: string;
    default?: unknown;
    readOnly?: boolean;
}

export interface ObjectNode extends Common {
    kind: 'object';
    properties: Array<{ name: string; node: SchemaNode; required: boolean }>;
    /** false: a key not in `properties` is a problem. */
    closed: boolean;
}
export interface StringNode extends Common {
    kind: 'string';
    enum?: string[];
    pattern?: RegExp;
    minLength?: number;
    maxLength?: number;
    format?: string;
}
export interface NumberNode extends Common {
    kind: 'integer' | 'number';
    enum?: number[];
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    exclusiveMaximum?: number;
}
export interface BooleanNode extends Common {
    kind: 'boolean';
}
export interface ArrayNode extends Common {
    kind: 'array';
    items: SchemaNode;
    minItems?: number;
    maxItems?: number;
}
export interface OneOfNode extends Common {
    kind: 'oneOf';
    /** The property that says which variant an object is. */
    discriminator: string;
    variants: Array<{ value: string; title?: string; node: ObjectNode }>;
}

export type SchemaNode = ObjectNode | StringNode | NumberNode | BooleanNode | ArrayNode | OneOfNode;

export interface FieldError {
    /** A JSON Pointer: '' for the whole value, '/settings/model', '/key/0'. */
    path: string;
    message: string;
}

/** SchemaError is a schema the form cannot show. `at` names the place in the schema. */
export class SchemaError extends Error {
    readonly at: string;
    constructor(at: string, message: string) {
        super(`#${at}: ${message}`);
        this.name = 'SchemaError';
        this.at = at;
    }
}

const ANNOTATIONS = new Set(['$schema', '$id', '$comment', '$defs', 'definitions', 'title', 'description', 'default', 'examples', 'readOnly', 'writeOnly', 'deprecated', 'discriminator']);
const SUPPORTED = new Set([
    ...ANNOTATIONS,
    'type', 'enum', 'const', '$ref', 'allOf', 'oneOf',
    'properties', 'required', 'additionalProperties',
    'items', 'minItems', 'maxItems',
    'pattern', 'minLength', 'maxLength', 'format',
    'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum',
]);
const TYPES = new Set(['object', 'string', 'integer', 'number', 'boolean', 'array']);
const MAX_NODES = 5000;
const MAX_DEPTH = 32;

type Raw = { [keyword: string]: unknown };

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);

export function escapePointer(token: string): string {
    return token.replace(/~/g, '~0').replace(/\//g, '~1');
}

function unescapePointer(token: string): string {
    return token.replace(/~1/g, '/').replace(/~0/g, '~');
}

/**
 * toPointer turns a path as the API writes it (`processors[2].settings.model`)
 * into a JSON Pointer (`/processors/2/settings/model`). A pointer ('' or
 * '/…') is returned as it is. `base` (in either form) is taken off the front:
 * toPointer('processors[2].settings.model', 'processors[2]') is '/settings/model'.
 * A path outside `base` gives null.
 */
export function toPointer(path: string, base = ''): string | null {
    const asPointer = (p: string) => {
        if (p === '' || p.startsWith('/')) return p;
        const tokens: string[] = [];
        for (const part of p.split('.')) {
            const m = part.match(/^([^[\]]*)((\[\d+\])*)$/);
            if (!m) return '/' + p.split('.').map(escapePointer).join('/');
            if (m[1]) tokens.push(m[1]);
            for (const idx of m[2].matchAll(/\[(\d+)\]/g)) tokens.push(idx[1]);
        }
        return tokens.map((t) => '/' + escapePointer(t)).join('');
    };
    const p = asPointer(path);
    const b = asPointer(base);
    if (!b) return p;
    if (p === b) return '';
    return p.startsWith(b + '/') ? p.slice(b.length) : null;
}

function resolveRef(root: JsonSchema, ref: string, at: string): JsonSchema {
    if (!ref.startsWith('#')) throw new SchemaError(at, `a $ref to another document is not supported: ${ref}`);
    const pointer = ref.slice(1);
    if (pointer !== '' && !pointer.startsWith('/')) throw new SchemaError(at, `a $ref by anchor is not supported: ${ref}`);
    let here: unknown = root;
    for (const token of pointer.split('/').slice(1).map(unescapePointer)) {
        if (!isObject(here) || !(token in here)) throw new SchemaError(at, `$ref names nothing: ${ref}`);
        here = here[token];
    }
    if (typeof here !== 'boolean' && !isObject(here)) throw new SchemaError(at, `$ref names something that is not a schema: ${ref}`);
    return here as JsonSchema;
}

/**
 * compileSchema reads a schema into the nodes a form draws. It throws a
 * SchemaError for anything outside the subset (see the top of this file).
 */
export function compileSchema(schema: unknown): SchemaNode {
    if (!isObject(schema)) throw new SchemaError('', 'the schema is not an object');
    let count = 0;

    // flatten resolves $ref and merges allOf into one keyword map. The
    // keywords beside a $ref or an allOf win (a description beside
    // `allOf: [{$ref: Name}]`).
    const flatten = (raw: JsonSchema, at: string, refs: string[], followed: string[]): Raw => {
        if (typeof raw === 'boolean' || !isObject(raw)) throw new SchemaError(at, 'a true or false schema is not supported here');
        for (const k of Object.keys(raw)) {
            if (!SUPPORTED.has(k) && !k.startsWith('x-')) throw new SchemaError(at, `the keyword "${k}" is not supported`);
        }
        let out: Raw = {};
        if (typeof raw.$ref === 'string') {
            if (refs.includes(raw.$ref)) throw new SchemaError(at, `$ref makes a cycle: ${[...refs, raw.$ref].join(' → ')}`);
            followed.push(raw.$ref);
            out = flatten(resolveRef(schema, raw.$ref, at), raw.$ref, [...refs, raw.$ref], followed);
        } else if (raw.$ref !== undefined) {
            throw new SchemaError(at, '$ref is not a string');
        }
        if (raw.allOf !== undefined) {
            if (!Array.isArray(raw.allOf) || raw.allOf.length === 0) throw new SchemaError(at, 'allOf is not a list of schemas');
            raw.allOf.forEach((part, i) => {
                out = merge(out, flatten(part as JsonSchema, `${at}/allOf/${i}`, refs, followed), `${at}/allOf/${i}`);
            });
        }
        const own: Raw = { ...raw };
        delete own.$ref;
        delete own.allOf;
        return merge(out, own, at);
    };

    const build = (raw: JsonSchema, at: string, depth: number, refs: string[]): SchemaNode => {
        if (++count > MAX_NODES) throw new SchemaError(at, `the schema has more than ${MAX_NODES} parts`);
        if (depth > MAX_DEPTH) throw new SchemaError(at, `the schema is deeper than ${MAX_DEPTH} levels`);
        // The refs on this branch, so a cycle through $ref (also inside an
        // allOf) is found and refused.
        const followed: string[] = [];
        const s = flatten(raw, at, refs, followed);
        const branch = [...refs, ...followed];
        const common: Common = { at };
        if (s.title !== undefined) common.title = str(s.title, at, 'title');
        if (s.description !== undefined) common.description = str(s.description, at, 'description');
        if (s.default !== undefined) common.default = s.default;
        if (s.readOnly === true) common.readOnly = true;

        if (s.oneOf !== undefined) return buildOneOf(s, common, at, depth, branch);

        let type = s.type;
        if (Array.isArray(type)) throw new SchemaError(at, 'a list of types is not supported');
        if (type === undefined) {
            if (s.properties !== undefined) type = 'object';
            else if (s.items !== undefined) type = 'array';
            else if (Array.isArray(s.enum) && s.enum.every((v) => typeof v === 'string')) type = 'string';
            else if (typeof s.const === 'string') type = 'string';
            else throw new SchemaError(at, 'the schema has no type');
        }
        if (typeof type !== 'string' || !TYPES.has(type)) throw new SchemaError(at, `the type "${String(type)}" is not supported`);

        switch (type) {
            case 'object': {
                const props = s.properties ?? {};
                if (!isObject(props)) throw new SchemaError(at, 'properties is not an object');
                const required = s.required ?? [];
                if (!Array.isArray(required) || required.some((r) => typeof r !== 'string')) throw new SchemaError(at, 'required is not a list of names');
                if (isObject(s.additionalProperties)) throw new SchemaError(at, 'additionalProperties with a schema (a map) is not supported');
                const names = Object.keys(props);
                for (const r of required as string[]) if (!names.includes(r)) throw new SchemaError(at, `"${r}" is required but has no schema`);
                return {
                    ...common,
                    kind: 'object',
                    closed: s.additionalProperties === false,
                    properties: names.map((name) => ({
                        name,
                        node: build(props[name] as JsonSchema, `${at}/properties/${escapePointer(name)}`, depth + 1, branch),
                        required: (required as string[]).includes(name),
                    })),
                };
            }
            case 'string': {
                const node: StringNode = { ...common, kind: 'string' };
                const values = s.enum ?? (s.const !== undefined ? [s.const] : undefined);
                if (values !== undefined) {
                    if (!Array.isArray(values) || values.length === 0 || values.some((v) => typeof v !== 'string')) throw new SchemaError(at, 'enum is not a list of strings');
                    node.enum = values as string[];
                }
                if (s.pattern !== undefined) {
                    const source = str(s.pattern, at, 'pattern');
                    try {
                        node.pattern = new RegExp(source, 'u');
                    } catch {
                        throw new SchemaError(at, `the pattern is not a regular expression: ${source}`);
                    }
                }
                if (s.minLength !== undefined) node.minLength = count0(s.minLength, at, 'minLength');
                if (s.maxLength !== undefined) node.maxLength = count0(s.maxLength, at, 'maxLength');
                if (s.format !== undefined) node.format = str(s.format, at, 'format');
                return node;
            }
            case 'integer':
            case 'number': {
                const node: NumberNode = { ...common, kind: type };
                if (s.enum !== undefined) {
                    if (!Array.isArray(s.enum) || s.enum.length === 0 || s.enum.some((v) => typeof v !== 'number')) throw new SchemaError(at, 'enum is not a list of numbers');
                    node.enum = s.enum as number[];
                }
                for (const k of ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum'] as const) {
                    if (s[k] === undefined) continue;
                    if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) throw new SchemaError(at, `${k} is not a number`);
                    node[k] = s[k] as number;
                }
                return node;
            }
            case 'boolean':
                return { ...common, kind: 'boolean' };
            case 'array': {
                if (s.items === undefined || Array.isArray(s.items)) throw new SchemaError(at, 'an array needs one items schema');
                const node: ArrayNode = { ...common, kind: 'array', items: build(s.items as JsonSchema, `${at}/items`, depth + 1, branch) };
                if (s.minItems !== undefined) node.minItems = count0(s.minItems, at, 'minItems');
                if (s.maxItems !== undefined) node.maxItems = count0(s.maxItems, at, 'maxItems');
                return node;
            }
        }
        throw new SchemaError(at, `the type "${type}" is not supported`);
    };

    const buildOneOf = (s: Raw, common: Common, at: string, depth: number, refs: string[]): OneOfNode => {
        if (!Array.isArray(s.oneOf) || s.oneOf.length === 0) throw new SchemaError(at, 'oneOf is not a list of schemas');
        const variants = s.oneOf.map((v, i) => build(v as JsonSchema, `${at}/oneOf/${i}`, depth + 1, refs));
        if (variants.some((v) => v.kind !== 'object')) throw new SchemaError(at, 'oneOf is supported only for objects');
        const objects = variants as ObjectNode[];
        const single = (o: ObjectNode, name: string) => {
            const p = o.properties.find((q) => q.name === name);
            return p && p.required && p.node.kind === 'string' && p.node.enum?.length === 1 ? p.node.enum[0] : undefined;
        };
        const named = isObject(s.discriminator) && typeof s.discriminator.propertyName === 'string' ? s.discriminator.propertyName : undefined;
        const candidates = named ? [named] : objects[0].properties.map((p) => p.name);
        const discriminator = candidates.find((name) => {
            const values = objects.map((o) => single(o, name));
            return values.every((v) => v !== undefined) && new Set(values).size === values.length;
        });
        if (!discriminator) throw new SchemaError(at, 'oneOf needs one required property with one different value in each variant');
        return {
            ...common,
            kind: 'oneOf',
            discriminator,
            variants: objects.map((o) => ({ value: single(o, discriminator)!, title: o.title, node: o })),
        };
    };

    return build(schema, '', 0, []);
}

function merge(a: Raw, b: Raw, at: string): Raw {
    const out: Raw = { ...a };
    for (const [k, v] of Object.entries(b)) {
        if (k === 'type' && out.type !== undefined && v !== out.type) throw new SchemaError(at, `allOf joins the types "${String(out.type)}" and "${String(v)}"`);
        if (k === 'required' && Array.isArray(out.required) && Array.isArray(v)) out.required = [...new Set([...(out.required as unknown[]), ...v])];
        else if (k === 'properties' && isObject(out.properties) && isObject(v)) out.properties = { ...out.properties, ...v };
        else out[k] = v;
    }
    return out;
}

function str(v: unknown, at: string, keyword: string): string {
    if (typeof v !== 'string') throw new SchemaError(at, `${keyword} is not a string`);
    return v;
}

function count0(v: unknown, at: string, keyword: string): number {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) throw new SchemaError(at, `${keyword} is not a whole number of 0 or more`);
    return v;
}

const FORMATS: Record<string, { test: (v: string) => boolean; message: string }> = {
    uuid: { test: (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v), message: 'Enter a UUID, for example 0190c8e2-7b1c-7f00-8000-000000000000.' },
    'date-time': { test: (v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i.test(v) && !Number.isNaN(Date.parse(v)), message: 'Enter a date and time, for example 2026-01-31T09:30:00Z.' },
    date: { test: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)), message: 'Enter a date, for example 2026-01-31.' },
    email: { test: (v) => /^[^\s@]+@[^\s@]+$/.test(v), message: 'Enter an email address.' },
    uri: { test: (v) => /^[a-z][a-z0-9+.-]*:\S*$/i.test(v), message: 'Enter an address with a scheme, for example https://example.com.' },
};


/** The variant of a oneOf that a value is, by its discriminator; else undefined. */
export function variantOf(node: OneOfNode, value: unknown) {
    if (!isObject(value)) return undefined;
    return node.variants.find((v) => v.value === value[node.discriminator]);
}

/**
 * validateValue checks a value against a compiled schema. Each problem has a
 * JSON Pointer and a sentence for a person. An absent optional field is no
 * problem; an absent required field is ("Enter a value.").
 */
export function validateValue(node: SchemaNode, value: unknown, path = ''): FieldError[] {
    const out: FieldError[] = [];
    const add = (p: string, message: string) => out.push({ path: p, message });

    switch (node.kind) {
        case 'object': {
            if (!isObject(value)) {
                add(path, 'The value has the wrong type: it must be an object.');
                break;
            }
            for (const p of node.properties) {
                const v = value[p.name];
                const at = `${path}/${escapePointer(p.name)}`;
                if (v === undefined) {
                    if (p.required) add(at, p.node.kind === 'string' && p.node.enum ? 'Select a value.' : p.node.kind === 'oneOf' ? 'Select a type.' : 'Enter a value.');
                    continue;
                }
                out.push(...validateValue(p.node, v, at));
            }
            if (node.closed) {
                for (const k of Object.keys(value)) {
                    if (!node.properties.some((p) => p.name === k) && value[k] !== undefined) add(`${path}/${escapePointer(k)}`, 'This field is not permitted here.');
                }
            }
            break;
        }
        case 'oneOf': {
            const variant = variantOf(node, value);
            if (!variant) {
                add(`${path}/${escapePointer(node.discriminator)}`, 'Select a type.');
                break;
            }
            out.push(...validateValue(variant.node, value, path));
            break;
        }
        case 'string': {
            if (typeof value !== 'string') {
                add(path, 'The value has the wrong type: it must be text.');
                break;
            }
            if (node.enum && !node.enum.includes(value)) add(path, 'Select one of the values in the list.');
            else if (node.minLength !== undefined && [...value].length < node.minLength) add(path, node.minLength === 1 ? 'Enter a value.' : `Enter ${node.minLength} characters or more.`);
            else if (node.maxLength !== undefined && [...value].length > node.maxLength) add(path, `Enter ${node.maxLength} characters or fewer.`);
            else if (node.pattern && !node.pattern.test(value)) add(path, 'The value does not have the necessary form.');
            else if (node.format && FORMATS[node.format] && !FORMATS[node.format].test(value)) add(path, FORMATS[node.format].message);
            break;
        }
        case 'integer':
        case 'number': {
            if (typeof value !== 'number' || !Number.isFinite(value)) {
                add(path, node.kind === 'integer' ? 'Enter a whole number.' : 'Enter a number.');
                break;
            }
            if (node.kind === 'integer' && !Number.isInteger(value)) add(path, 'Enter a whole number.');
            else if (node.enum && !node.enum.includes(value)) add(path, 'Select one of the values in the list.');
            else if (node.minimum !== undefined && value < node.minimum) add(path, `Enter ${node.minimum} or more.`);
            else if (node.maximum !== undefined && value > node.maximum) add(path, `Enter ${node.maximum} or less.`);
            else if (node.exclusiveMinimum !== undefined && value <= node.exclusiveMinimum) add(path, `Enter more than ${node.exclusiveMinimum}.`);
            else if (node.exclusiveMaximum !== undefined && value >= node.exclusiveMaximum) add(path, `Enter less than ${node.exclusiveMaximum}.`);
            break;
        }
        case 'boolean':
            if (typeof value !== 'boolean') add(path, 'The value has the wrong type: it must be true or false.');
            break;
        case 'array': {
            if (!Array.isArray(value)) {
                add(path, 'The value has the wrong type: it must be a list.');
                break;
            }
            if (node.minItems !== undefined && value.length < node.minItems) add(path, node.minItems === 1 ? 'Add one item or more.' : `Add ${node.minItems} items or more.`);
            if (node.maxItems !== undefined && value.length > node.maxItems) add(path, `Remove items: ${node.maxItems} at most.`);
            value.forEach((item, i) => {
                if (item === undefined) add(`${path}/${i}`, 'Enter a value.');
                else out.push(...validateValue(node.items, item, `${path}/${i}`));
            });
            break;
        }
    }
    return out;
}

/**
 * initialValue is the smallest value to start a form with: each required
 * field, at its default when it has one. An optional field stays absent, so
 * the server applies its own default.
 */
export function initialValue(node: SchemaNode): unknown {
    switch (node.kind) {
        case 'object': {
            const out: Raw = {};
            for (const p of node.properties) {
                if (!p.required) continue;
                const v = p.node.default !== undefined ? structuredCloneSafe(p.node.default) : p.node.kind === 'object' || p.node.kind === 'oneOf' ? initialValue(p.node) : p.node.kind === 'string' && p.node.enum?.length === 1 ? p.node.enum[0] : undefined;
                if (v !== undefined) out[p.name] = v;
            }
            return out;
        }
        case 'oneOf': {
            if (node.default !== undefined) return structuredCloneSafe(node.default);
            return initialValue(node.variants[0].node);
        }
        case 'array':
            return node.default !== undefined ? structuredCloneSafe(node.default) : [];
        default:
            return node.default;
    }
}

function structuredCloneSafe<T>(v: T): T {
    return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}

/** The value at a JSON Pointer, or undefined. */
export function valueAt(value: unknown, pointer: string): unknown {
    if (pointer === '') return value;
    let here: unknown = value;
    for (const token of pointer.split('/').slice(1).map(unescapePointer)) {
        if (Array.isArray(here)) here = here[Number(token)];
        else if (isObject(here)) here = here[token];
        else return undefined;
    }
    return here;
}
