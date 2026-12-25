/**
 * The attributes that tie a field to its label, its help and its problem,
 * passed to the native element as they are (0.24.0). A label element names
 * the field by `htmlFor={id}`; `aria-describedby` names the help and the
 * problem; `aria-invalid` is set while the value has a problem.
 */
export interface NativeFieldProps {
    id?: string;
    name?: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean | 'true' | 'false';
    'aria-label'?: string;
    'aria-labelledby'?: string;
    required?: boolean;
}

/** nativeFieldProps picks the NativeFieldProps out of a props object; aria-invalid false is left out. */
export function nativeFieldProps(p: NativeFieldProps): NativeFieldProps {
    const invalid = p['aria-invalid'] === true || p['aria-invalid'] === 'true';
    return {
        id: p.id,
        name: p.name,
        'aria-describedby': p['aria-describedby'] || undefined,
        'aria-invalid': invalid ? true : undefined,
        'aria-label': p['aria-label'],
        'aria-labelledby': p['aria-labelledby'],
        required: p.required || undefined,
    };
}
