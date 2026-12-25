import React, { createContext, useContext, useId, useMemo, useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';
import { compileSchema, escapePointer, initialValue, own as ownKey, SchemaError, toPointer, validateValue, variantOf, withRequiredBooleans } from './jsonSchema';
import type { ArrayNode, FieldError, NumberNode, ObjectNode, OneOfNode, SchemaNode, StringNode } from './jsonSchema';

// SchemaForm draws a form from a JSON Schema (the subset in jsonSchema.ts)
// and edits a JSON value. The page owns the value (`value`, `onChange`).
//
// - Each field has a label (the schema's title, else the property name in
//   words), its description, and its problem, tied to the control by
//   aria-describedby; a field with a problem has aria-invalid.
// - A problem shows after the field loses focus, or after a submit; a
//   problem from the server (`errors`) shows at once. A problem at a path
//   that is not a field goes into the list at the top.
// - A schema outside the subset is refused: the form shows why, in words,
//   and draws no fields (a form that drops a rule is worse than none).
// - Mutations happen in dialogs: put the form in a TerminalDialog and give
//   its accept button `form={id}` and `type="submit"`.

export interface SchemaFieldRenderProps {
    /** The control's id: give it to the control, the label points at it. */
    id: string;
    path: string;
    node: SchemaNode;
    value: unknown;
    onChange: (value: unknown) => void;
    onBlur: () => void;
    label: string;
    required: boolean;
    readOnly: boolean;
    /** The id list for aria-describedby (the description and the problem). */
    describedBy?: string;
    invalid: boolean;
}

export interface SchemaFieldOptions {
    label?: string;
    description?: string;
    placeholder?: string;
    /** 'textarea' for long text, 'password' for a secret, 'hidden' to leave the field out. */
    widget?: 'input' | 'textarea' | 'password' | 'hidden';
    /** Draw the control yourself (a picker of secrets, a code editor). The form keeps the label, description and problem. */
    render?: (props: SchemaFieldRenderProps) => React.ReactNode;
}

export interface SchemaFormError {
    /** A JSON Pointer ('/settings/model') or the API form ('settings.model', 'key[0]'). */
    path: string;
    message?: string;
    /** The API's ErrorDetail calls the text `error`. */
    error?: string;
}

export interface SchemaFormProps {
    /** The JSON Schema (draft 2020-12 subset). */
    schema: unknown;
    value: unknown;
    onChange: (value: unknown) => void;
    /** Called with the value when the form is submitted and has no problem. */
    onSubmit?: (value: unknown) => void;
    /** Problems from the server, shown at once at their field. */
    errors?: readonly SchemaFormError[];
    /** Taken off the front of each error path ('processors[2]'). */
    errorBase?: string;
    /**
     * Per field, by JSON Pointer. A `*` token matches any list index: the key
     * '/output/computed/' + '*' + '/expression' covers each computed column.
     */
    fields?: Record<string, SchemaFieldOptions>;
    readOnly?: boolean;
    /** The form element's id, for a submit button outside it (`form={id}`). */
    id?: string;
    /** The form's accessible name. */
    label?: string;
    /** A submit button at the end, with this text. Leave it out when the dialog has the button. */
    submitLabel?: string;
    /** Show problems before blur and submit. */
    showErrors?: boolean;
    /** Told when the schema is refused (the form shows the reason too). */
    onSchemaError?: (error: SchemaError) => void;
}

interface FormContext {
    base: string;
    fields: Record<string, SchemaFieldOptions>;
    readOnly: boolean;
    problems: Map<string, string>;
    touch: (path: string) => void;
    setDraft: (path: string, message: string | null) => void;
}

const Ctx = createContext<FormContext | null>(null);

export const SchemaForm: React.FC<SchemaFormProps> = ({ schema, value, onChange, onSubmit, errors, errorBase, fields = {}, readOnly = false, id, label, submitLabel, showErrors = false, onSchemaError }) => {
    const auto = useId();
    const formId = id ?? `tux-form-${auto.replace(/:/g, '')}`;
    const compiled = useMemo(() => {
        try {
            return { node: compileSchema(schema) };
        } catch (e) {
            if (e instanceof SchemaError) return { error: e };
            throw e;
        }
    }, [schema]);
    const [touched, setTouched] = useState<Set<string>>(() => new Set());
    const [submitted, setSubmitted] = useState(false);
    const [drafts, setDrafts] = useState<Map<string, string>>(() => new Map());

    React.useEffect(() => {
        if (compiled.error) onSchemaError?.(compiled.error);
    }, [compiled, onSchemaError]);

    // A required true-or-false field that is absent is false (an unticked
    // box): it is checked and sent as false, never as a missing value.
    const full = useMemo(() => (compiled.node ? withRequiredBooleans(compiled.node, value) : value), [compiled, value]);
    const own = useMemo(() => (compiled.node ? validateValue(compiled.node, full) : []), [compiled, full]);
    // Server problems: those inside errorBase go to their field; the others
    // are listed at the top of the form with the path as the server wrote it.
    const [server, elsewhere] = useMemo(() => {
        const inside: FieldError[] = [];
        const outside: FieldError[] = [];
        for (const e of errors ?? []) {
            const message = e.message ?? e.error ?? 'This value is not accepted.';
            const p = toPointer(e.path, errorBase);
            if (p !== null) inside.push({ path: p, message });
            else outside.push({ path: e.path, message });
        }
        return [inside, outside];
    }, [errors, errorBase]);

    if (compiled.error) {
        return (
            <div role="alert" style={{ padding: '10px 12px', borderRadius: radius(6), background: studio.card, borderLeft: `3px solid ${studio.danger}`, color: studio.text, fontFamily: studio.font, fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>This form cannot be shown</div>
                <div style={{ color: studio.textMuted, marginTop: 2, fontFamily: studio.mono, fontSize: 12, overflowWrap: 'anywhere' }}>{compiled.error.message}</div>
            </div>
        );
    }
    const root = compiled.node!;

    // The problem shown at each path: the server's first, then a draft (text
    // that is not a number yet), then the schema's when the field was left
    // or the form submitted.
    const problems = new Map<string, string>();
    for (const e of server) if (!problems.has(e.path)) problems.set(e.path, e.message);
    for (const [p, m] of drafts) if (!problems.has(p)) problems.set(p, m);
    for (const e of own) if (!problems.has(e.path) && (showErrors || submitted || touched.has(e.path))) problems.set(e.path, e.message);

    const shown = new Set(fieldPaths(root, value, '', fields));
    // The top group draws no problem of its own: one at '' goes in the list.
    if (root.kind === 'object' || root.kind === 'oneOf' || root.kind === 'array') shown.delete('');
    const loose = [...elsewhere.map((e) => [e.path, e.message] as const), ...[...problems].filter(([p]) => !shown.has(p))];

    const ctx: FormContext = {
        base: formId,
        fields,
        readOnly,
        problems,
        touch: (p) => setTouched((t) => (t.has(p) ? t : new Set(t).add(p))),
        setDraft: (p, m) =>
            setDrafts((d) => {
                if ((m === null && !d.has(p)) || d.get(p) === m) return d;
                const n = new Map(d);
                if (m === null) n.delete(p);
                else n.set(p, m);
                return n;
            }),
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (readOnly) return;
        setSubmitted(true);
        const bad = [...drafts.keys(), ...own.map((e) => e.path)];
        if (bad.length > 0) {
            const first = [...shown].find((p) => bad.includes(p));
            if (first !== undefined) document.getElementById(fieldId(formId, first))?.focus();
            return;
        }
        // The page's value gets the false of each unticked required checkbox
        // too, so the value it holds is the one sent.
        if (full !== value) onChange(full);
        onSubmit?.(full);
    };

    return (
        <Ctx.Provider value={ctx}>
            <form id={formId} aria-label={label} noValidate onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: studio.font, fontSize: 13, color: studio.text }}>
                <ShellStyles />
                {loose.length > 0 ? (
                    <div role="alert" style={{ padding: '10px 12px', borderRadius: radius(6), background: studio.card, borderLeft: `3px solid ${studio.danger}` }}>
                        <div style={{ fontWeight: 600 }}>{loose.length === 1 ? 'One problem' : `${loose.length} problems`}</div>
                        <ul style={{ margin: '4px 0 0', paddingLeft: 18, color: studio.textMuted }}>
                            {loose.map(([p, m], i) => (
                                <li key={`${i}:${p}`}>
                                    {p ? <span style={{ fontFamily: studio.mono, fontSize: 12 }}>{p} </span> : null}
                                    {m}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
                <NodeField node={root} path="" value={value} onChange={onChange} label={label ?? ''} required root />
                {submitLabel && onSubmit && !readOnly ? (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="tux-focus" style={{ ...button, background: studio.accent, color: studio.ink, border: 0, fontWeight: 600 }}>
                            {submitLabel}
                        </button>
                    </div>
                ) : null}
            </form>
        </Ctx.Provider>
    );
};

// fieldId is the control's id for a JSON Pointer.
export function fieldId(formId: string, path: string): string {
    return `${formId}-f${path || '/'}`;
}

function options(fields: Record<string, SchemaFieldOptions>, path: string): SchemaFieldOptions | undefined {
    if (fields[path]) return fields[path];
    const parts = path.split('/');
    for (const [key, o] of Object.entries(fields)) {
        const k = key.split('/');
        if (k.length === parts.length && k.every((t, i) => t === parts[i] || (t === '*' && /^\d+$/.test(parts[i])))) return o;
    }
    return undefined;
}

// fieldPaths lists the paths that have a place on screen for a problem.
function fieldPaths(node: SchemaNode, value: unknown, path: string, fields: Record<string, SchemaFieldOptions>): string[] {
    if (options(fields, path)?.widget === 'hidden') return [];
    if (options(fields, path)?.render) return [path];
    const obj = typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    switch (node.kind) {
        case 'object':
            return [path, ...node.properties.flatMap((p) => fieldPaths(p.node, ownKey(obj, p.name), `${path}/${escapePointer(p.name)}`, fields))];
        case 'oneOf': {
            const variant = variantOf(node, value);
            const disc = `${path}/${escapePointer(node.discriminator)}`;
            return [path, disc, ...(variant ? variant.node.properties.filter((p) => p.name !== node.discriminator).flatMap((p) => fieldPaths(p.node, ownKey(obj, p.name), `${path}/${escapePointer(p.name)}`, fields)) : [])];
        }
        case 'array':
            return [path, ...(Array.isArray(value) ? value.flatMap((v, i) => fieldPaths(node.items, v, `${path}/${i}`, fields)) : [])];
        default:
            return [path];
    }
}

/** words turns a property name into a label: 'max_tokens' is 'Max tokens', 'batchMaxRows' is 'Batch max rows'. */
export function words(name: string): string {
    const s = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase();
    return s ? s[0].toUpperCase() + s.slice(1) : name;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

interface NodeFieldProps {
    node: SchemaNode;
    path: string;
    value: unknown;
    onChange: (value: unknown) => void;
    label: string;
    required: boolean;
    root?: boolean;
    /** An item of a list: a remove button for its heading. */
    remove?: React.ReactNode;
}

const NodeField: React.FC<NodeFieldProps> = (props) => {
    const ctx = useContext(Ctx)!;
    const opts = options(ctx.fields, props.path);
    if (opts?.widget === 'hidden') return null;
    const label = opts?.label ?? props.label;
    if (opts?.render) return <Leaf {...props} label={label} custom={opts.render} />;
    switch (props.node.kind) {
        case 'object':
            return <ObjectField {...props} node={props.node} label={label} />;
        case 'oneOf':
            return <OneOfField {...props} node={props.node} label={label} />;
        case 'array':
            return <ArrayField {...props} node={props.node} label={label} />;
        default:
            return <Leaf {...props} label={label} />;
    }
};

// Group is a fieldset: a legend, the description, the problem at the
// group's own path (a list with too few items), and the fields.
const Group: React.FC<{ path: string; label: string; required: boolean; description?: string; root?: boolean; remove?: React.ReactNode; children: React.ReactNode }> = ({ path, label, required, description, root, remove, children }) => {
    const ctx = useContext(Ctx)!;
    const id = fieldId(ctx.base, path);
    const problem = ctx.problems.get(path);
    const descId = description ? `${id}-d` : undefined;
    const errId = problem ? `${id}-e` : undefined;
    if (root) return <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>;
    return (
        <fieldset id={id} tabIndex={-1} aria-describedby={[descId, errId].filter(Boolean).join(' ') || undefined} aria-invalid={problem ? true : undefined} style={{ margin: 0, padding: '0 0 0 12px', border: 0, borderLeft: `2px solid ${problem ? studio.danger : studio.line}`, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <legend style={{ padding: 0, marginBottom: 2, width: '100%' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 600, color: studio.text }}>
                        {label}
                        {required ? <RequiredMark /> : null}
                    </span>
                    {remove ? <span style={{ marginLeft: 'auto' }}>{remove}</span> : null}
                </span>
            </legend>
            {description ? <Description id={descId!} text={description} /> : null}
            {problem ? <Problem id={errId!} text={problem} /> : null}
            {children}
        </fieldset>
    );
};

const ObjectField: React.FC<NodeFieldProps & { node: ObjectNode }> = ({ node, path, value, onChange, label, required, root, remove }) => {
    const obj = isPlainObject(value) ? value : {};
    const ctx = useContext(Ctx)!;
    const set = (name: string, v: unknown) => {
        const next: Record<string, unknown> = { ...obj };
        if (v === undefined) delete next[name];
        else next[name] = v;
        // An optional group left empty goes away, so its required fields do not ask for a value.
        onChange(!required && Object.keys(next).length === 0 ? undefined : next);
    };
    return (
        <Group path={path} label={label} required={required} description={options(ctx.fields, path)?.description ?? node.description} root={root} remove={remove}>
            {node.properties.map((p) => (
                <NodeField key={p.name} node={p.node} path={`${path}/${escapePointer(p.name)}`} value={ownKey(obj, p.name)} onChange={(v) => set(p.name, v)} label={p.node.title ?? words(p.name)} required={p.required} />
            ))}
        </Group>
    );
};

const OneOfField: React.FC<NodeFieldProps & { node: OneOfNode }> = ({ node, path, value, onChange, label, required, root, remove }) => {
    const ctx = useContext(Ctx)!;
    const obj = isPlainObject(value) ? value : {};
    const variant = variantOf(node, value);
    const discPath = `${path}/${escapePointer(node.discriminator)}`;
    const choose = (v: string) => {
        const next = node.variants.find((x) => x.value === v);
        if (!next) return onChange(required ? {} : undefined);
        const start = initialValue(next.node) as Record<string, unknown>;
        onChange({ ...start, [node.discriminator]: v });
    };
    const discNode: StringNode = { at: '', kind: 'string', enum: node.variants.map((v) => v.value) };
    return (
        <Group path={path} label={label} required={required} description={options(ctx.fields, path)?.description ?? node.description} root={root} remove={remove}>
            <Leaf node={discNode} path={discPath} value={variant?.value} onChange={(v) => choose(v as string)} label={words(node.discriminator)} required optionLabels={Object.fromEntries(node.variants.map((v) => [v.value, v.title ?? v.value]))} />
            {variant
                ? variant.node.properties
                      .filter((p) => p.name !== node.discriminator)
                      .map((p) => (
                          <NodeField
                              key={`${variant.value}:${p.name}`}
                              node={p.node}
                              path={`${path}/${escapePointer(p.name)}`}
                              value={ownKey(obj, p.name)}
                              onChange={(v) => {
                                  const next = { ...obj };
                                  if (v === undefined) delete next[p.name];
                                  else next[p.name] = v;
                                  onChange(next);
                              }}
                              label={p.node.title ?? words(p.name)}
                              required={p.required}
                          />
                      ))
                : null}
        </Group>
    );
};

const ArrayField: React.FC<NodeFieldProps & { node: ArrayNode }> = ({ node, path, value, onChange, label, required, root, remove }) => {
    const ctx = useContext(Ctx)!;
    const list = Array.isArray(value) ? value : [];
    const full = node.maxItems !== undefined && list.length >= node.maxItems;
    // A key for each item, so an item's field state (text that is not a
    // number yet) moves with the item when one before it is removed.
    const keys = useRef<{ next: number; ids: number[] }>({ next: 0, ids: [] }).current;
    while (keys.ids.length < list.length) keys.ids.push(keys.next++);
    if (keys.ids.length > list.length) keys.ids.length = list.length;
    const set = (i: number, v: unknown) => {
        const next = list.slice();
        next[i] = v === undefined && node.items.kind === 'string' ? '' : v;
        onChange(next);
    };
    const drop = (i: number) => {
        keys.ids.splice(i, 1);
        const next = list.filter((_, j) => j !== i);
        onChange(next.length === 0 && !required ? undefined : next);
    };
    const add = () => {
        const start = node.items.kind === 'string' ? (node.items.default ?? '') : initialValue(node.items);
        onChange([...list, start]);
        // Focus the new item's control after it renders.
        const at = `${path}/${list.length}`;
        setTimeout(() => {
            const el = document.getElementById(fieldId(ctx.base, at));
            (el?.querySelector<HTMLElement>('input,select,textarea') ?? el)?.focus();
        }, 0);
    };
    const itemLabel = node.items.title ?? singular(label);
    return (
        <Group path={path} label={label} required={required} description={options(ctx.fields, path)?.description ?? node.description} root={root} remove={remove}>
            {list.length === 0 ? <span style={{ color: studio.textFaint }}>None yet.</span> : null}
            {list.map((item, i) => {
                const removeButton = ctx.readOnly ? null : (
                    <button type="button" className="tux-icon-btn tux-focus" onClick={() => drop(i)} style={button} aria-label={`Remove ${itemLabel.toLowerCase()} ${i + 1}`}>
                        Remove
                    </button>
                );
                const composite = node.items.kind === 'object' || node.items.kind === 'oneOf' || node.items.kind === 'array';
                return (
                    <div key={keys.ids[i]} style={{ display: 'flex', alignItems: composite ? 'stretch' : 'flex-end', gap: 8 }}>
                        <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                            <NodeField node={node.items} path={`${path}/${i}`} value={item} onChange={(v) => set(i, v)} label={`${itemLabel} ${i + 1}`} required remove={composite ? removeButton : undefined} />
                        </div>
                        {composite ? null : removeButton}
                    </div>
                );
            })}
            {ctx.readOnly ? null : (
                <span>
                    <button type="button" className="tux-icon-btn tux-focus" onClick={add} disabled={full} style={{ ...button, opacity: full ? 0.5 : 1 }}>
                        Add {itemLabel.toLowerCase()}
                    </button>
                    {full ? <span style={{ marginLeft: 8, color: studio.textFaint }}>{node.maxItems} at most.</span> : null}
                </span>
            )}
        </Group>
    );
};

function singular(label: string): string {
    return label.endsWith('ies') ? label.slice(0, -3) + 'y' : label.endsWith('s') && !label.endsWith('ss') ? label.slice(0, -1) : label;
}

// Leaf is one control: text, number, select, checkbox, or the host's own.
const Leaf: React.FC<NodeFieldProps & { custom?: SchemaFieldOptions['render']; optionLabels?: Record<string, string> }> = ({ node, path, value, onChange, label, required, custom, optionLabels }) => {
    const ctx = useContext(Ctx)!;
    const opts = options(ctx.fields, path);
    const id = fieldId(ctx.base, path);
    const problem = ctx.problems.get(path);
    const description = opts?.description ?? node.description;
    const def = node.default !== undefined && !required ? `Default: ${typeof node.default === 'string' ? node.default : JSON.stringify(node.default)}.` : undefined;
    const descId = description || def ? `${id}-d` : undefined;
    const errId = problem ? `${id}-e` : undefined;
    const describedBy = [descId, errId].filter(Boolean).join(' ') || undefined;
    const readOnly = ctx.readOnly || node.readOnly === true;
    const onBlur = () => ctx.touch(path);
    const controlStyle: React.CSSProperties = { ...control, borderColor: problem ? studio.danger : studio.line, opacity: readOnly ? 0.75 : 1 };

    let input: React.ReactNode;
    if (custom) {
        input = custom({ id, path, node, value, onChange, onBlur, label, required, readOnly, describedBy, invalid: Boolean(problem) });
    } else if (node.kind === 'boolean') {
        const checked = typeof value === 'boolean' ? value : node.default === true;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label htmlFor={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: readOnly ? 'default' : 'pointer', color: studio.text }}>
                    <input
                        id={id}
                        type="checkbox"
                        className="tux-focus"
                        checked={checked}
                        disabled={readOnly}
                        aria-describedby={describedBy}
                        aria-invalid={problem ? true : undefined}
                        onChange={(e) => onChange(e.target.checked)}
                        onBlur={onBlur}
                        style={{ width: 16, height: 16, margin: 0, accentColor: studio.accent }}
                    />
                    {label}
                </label>
                {description || def ? <Description id={descId!} text={[description, def].filter(Boolean).join(' ')} /> : null}
                {problem ? <Problem id={errId!} text={problem} /> : null}
            </div>
        );
    } else if ((node.kind === 'string' || node.kind === 'integer' || node.kind === 'number') && node.enum) {
        const values = node.enum as Array<string | number>;
        const current = values.findIndex((v) => v === value);
        input = (
            <select
                id={id}
                className="tux-focus"
                value={current >= 0 ? String(current) : ''}
                disabled={readOnly}
                aria-required={required || undefined}
                aria-invalid={problem ? true : undefined}
                aria-describedby={describedBy}
                onChange={(e) => onChange(e.target.value === '' ? undefined : values[Number(e.target.value)])}
                onBlur={onBlur}
                style={controlStyle}
            >
                {required && current >= 0 ? null : <option value="">{required ? 'Select…' : node.default !== undefined ? `Default (${String(node.default)})` : 'Not set'}</option>}
                {values.map((v, i) => (
                    <option key={String(v)} value={String(i)}>
                        {optionLabels?.[String(v)] ?? String(v)}
                    </option>
                ))}
            </select>
        );
    } else if (node.kind === 'integer' || node.kind === 'number') {
        input = <NumberInput id={id} node={node} path={path} value={value} onChange={onChange} onBlur={onBlur} required={required} readOnly={readOnly} describedBy={describedBy} invalid={Boolean(problem)} style={controlStyle} placeholder={opts?.placeholder} />;
    } else if (node.kind === 'string') {
        const common = {
            id,
            className: 'tux-focus',
            value: typeof value === 'string' ? value : '',
            readOnly,
            placeholder: opts?.placeholder ?? (node.default !== undefined ? String(node.default) : undefined),
            'aria-required': required || undefined,
            'aria-invalid': problem ? true : undefined,
            'aria-describedby': describedBy,
            onBlur,
            spellCheck: false,
        };
        // Array items keep '' (a place in the list); other fields drop it.
        const emit = (text: string) => onChange(text === '' && !/\/\d+$/.test(path) ? undefined : text);
        input =
            opts?.widget === 'textarea' ? (
                <textarea {...common} rows={4} onChange={(e) => emit(e.target.value)} style={{ ...controlStyle, height: 'auto', minHeight: 80, padding: '8px 10px', resize: 'vertical', lineHeight: 1.5 }} />
            ) : (
                <input {...common} type={opts?.widget === 'password' ? 'password' : 'text'} autoComplete="off" onChange={(e) => emit(e.target.value)} style={controlStyle} />
            );
    } else {
        input = null;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <label htmlFor={id} style={{ color: studio.textMuted, fontWeight: 500 }}>
                {label}
                {required ? <RequiredMark /> : null}
            </label>
            {input}
            {description || def ? <Description id={descId!} text={[description, def].filter(Boolean).join(' ')} /> : null}
            {problem ? <Problem id={errId!} text={problem} /> : null}
        </div>
    );
};

// NumberInput keeps the text as typed: text that is not a number yet stays
// on screen with its problem, and the value is not changed until it is one.
const NumberInput: React.FC<{
    id: string;
    node: NumberNode;
    path: string;
    value: unknown;
    onChange: (v: unknown) => void;
    onBlur: () => void;
    required: boolean;
    readOnly: boolean;
    describedBy?: string;
    invalid: boolean;
    style: React.CSSProperties;
    placeholder?: string;
}> = ({ id, node, path, value, onChange, onBlur, required, readOnly, describedBy, invalid, style, placeholder }) => {
    const ctx = useContext(Ctx)!;
    const outside = typeof value === 'number' ? String(value) : '';
    const [text, setText] = useState(outside);
    const [last, setLast] = useState(outside);
    // The problem with the text, if it is not a number yet. It belongs to
    // this field: it follows the field to a new path (an item before it was
    // removed) and goes away with the field.
    const [bad, setBad] = useState<string | null>(null);
    const { setDraft } = ctx;
    React.useEffect(() => {
        if (bad !== null) setDraft(path, bad);
        return () => setDraft(path, null);
    }, [path, bad]); // eslint-disable-line react-hooks/exhaustive-deps
    if (outside !== last) {
        // The page changed the value: show it, in place of any draft.
        setLast(outside);
        if (Number(text) !== value || bad !== null) {
            setText(outside);
            setBad(null);
        }
    }
    return (
        <input
            id={id}
            className="tux-focus"
            type="text"
            inputMode={node.kind === 'integer' ? 'numeric' : 'decimal'}
            autoComplete="off"
            value={text}
            readOnly={readOnly}
            placeholder={placeholder ?? (node.default !== undefined ? String(node.default) : undefined)}
            aria-required={required || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onBlur={onBlur}
            onChange={(e) => {
                const t = e.target.value;
                setText(t);
                const trimmed = t.trim();
                if (trimmed === '') {
                    setBad(null);
                    return onChange(undefined);
                }
                const n = Number(trimmed);
                if (!Number.isFinite(n) || (node.kind === 'integer' && !Number.isInteger(n))) {
                    setBad(node.kind === 'integer' ? 'Enter a whole number.' : 'Enter a number.');
                    return;
                }
                setBad(null);
                onChange(n);
            }}
            style={{ ...style, fontFamily: studio.mono, fontVariantNumeric: 'tabular-nums' }}
        />
    );
};

const RequiredMark: React.FC = () => <span style={{ marginLeft: 6, fontSize: 12, fontWeight: 400, color: studio.textFaint }}>required</span>;

const Description: React.FC<{ id: string; text: string }> = ({ id, text }) => (
    <span id={id} style={{ fontSize: 12, color: studio.textFaint, lineHeight: 1.45, whiteSpace: 'pre-line' }}>
        {text.trim()}
    </span>
);

const Problem: React.FC<{ id: string; text: string }> = ({ id, text }) => (
    <span id={id} style={{ fontSize: 12, color: studio.danger, lineHeight: 1.45 }}>
        {text}
    </span>
);

const control: React.CSSProperties = {
    boxSizing: 'border-box',
    width: '100%',
    height: 32,
    padding: '0 10px',
    border: '1px solid',
    borderRadius: radius(6),
    background: studio.ground,
    color: studio.text,
    font: 'inherit',
    fontSize: 13,
};

const button: React.CSSProperties = {
    height: 28,
    padding: '0 10px',
    border: `1px solid ${studio.line}`,
    borderRadius: radius(6),
    background: 'transparent',
    color: studio.text,
    font: 'inherit',
    fontSize: 13,
    cursor: 'pointer',
};

export default SchemaForm;
