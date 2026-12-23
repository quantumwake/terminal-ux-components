import React from 'react';
import { useTheme } from '../theme';
import { nativeFieldProps } from './nativeField';
import type { NativeFieldProps } from './nativeField';

// TerminalSelect — a native <select> styled from the theme (consistent with
// TerminalInput). A lightweight, dependency-free alternative to TerminalDropdown
// (which pulls @headlessui/react) for simple option choices in hosts that don't
// ship headlessui. Provider-free: useTheme() falls back to the midnight default.
export interface TerminalSelectOption {
    value: string;
    label?: string;
    /** Shown but not choosable: a choice that is coming, or not allowed here. */
    disabled?: boolean;
    /** Why it is disabled (or any short note), after the label: "label — hint". */
    hint?: string;
}

export interface TerminalSelectProps extends NativeFieldProps {
    value: string;
    options: (TerminalSelectOption | string)[];
    onChange?: (value: string) => void;
    disabled?: boolean;
    size?: 'small' | 'default' | 'large';
    className?: string;
}

export const TerminalSelect: React.FC<TerminalSelectProps> = (props) => {
    const { value, options, onChange, disabled = false, size = 'default', className = '' } = props;
    const theme = useTheme();
    const opts = options.map((o) => {
        if (typeof o === 'string') return { value: o, label: o, disabled: false };
        const label = o.label ?? o.value;
        return { value: o.value, label: o.hint ? `${label} — ${o.hint}` : label, disabled: !!o.disabled };
    });
    // The same height and type as TerminalInput of the same size, so a
    // select and an input side by side (or stacked) line up. The browser
    // indents a select's text by about 4px, so each size takes 4px less
    // side padding than the input: the text starts at the input's edge.
    const sizes: Record<string, string> = {
        small: 'px-2 py-1.5 text-xs',
        default: 'px-3 py-2.5 text-sm',
        large: 'px-4 py-3 text-base',
    };

    return (
        <select
            {...nativeFieldProps(props)}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange?.(e.target.value)}
            className={`
                w-full border ${theme.font}
                bg-midnight-surface
                ${disabled ? theme.input.disabled : theme.input.primary}
                ${sizes[size]}
                outline-none cursor-pointer
                focus:outline-none focus:ring-2 focus:ring-midnight-accent/50
                disabled:opacity-50 disabled:cursor-not-allowed
                ${className}
            `}
        >
            {opts.map((o) => (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                    {o.label}
                </option>
            ))}
        </select>
    );
};

export default TerminalSelect;
