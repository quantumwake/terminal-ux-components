import React, { ReactNode, useState } from 'react';
import { useTheme, defaultTheme } from '../theme';
import { studio } from '../theme/studio';

export interface TerminalButtonProps {
    variant?: 'primary' | 'secondary' | 'danger' | 'danger-quiet' | 'success' | 'warning' | 'info' | 'ghost';
    size?: 'small' | 'default' | 'large';
    disabled?: boolean;
    onClick?: () => void;
    icon?: ReactNode;
    children?: ReactNode;
    style?: React.CSSProperties | string;
    className?: string;
    title?: string;
    /** Accessible name when the label alone doesn't say what the button does ("add 3 selected"). */
    'aria-label'?: string;
    /**
     * The native button type. Default 'button', so a TerminalButton inside a
     * form never submits it by accident. Give 'submit' for the button that
     * sends the form. Before 0.24.0 there was no default (the browser's
     * 'submit' inside a form). Another value counts as 'button'.
     */
    type?: 'button' | 'submit' | 'reset';
    /** The id of a form the button belongs to when it is outside it (a dialog's accept button for a SchemaForm). */
    form?: string;
}

const BUTTON_TYPES = ['button', 'submit', 'reset'] as const;

// The primary button is the accent with ink text, in every theme (style
// guide, "Colour tokens"): drawn from the studio variables, so it follows
// the chosen theme and reads at >= 4.5:1. A host that sets its own
// theme.button.primary keeps its classes; only the library default is
// replaced.
function primaryLook(hover: boolean): React.CSSProperties {
    return {
        background: studio.accent,
        color: studio.ink,
        borderColor: studio.accent,
        // A lift on hover that works for every accent, light or dark.
        filter: hover ? 'brightness(1.08)' : undefined,
        boxShadow: hover ? `0 0 0 1px ${studio.accent}` : undefined,
    };
}

// The filled danger button: the action of a confirmation. Its words are the
// page colour, which reads on `danger` at >= 4.5:1 in every theme (white does
// not: 3.1:1 in the dark ones). A host that sets its own theme.button.danger
// keeps its classes.
function dangerLook(hover: boolean): React.CSSProperties {
    return {
        background: studio.danger,
        color: studio.ground,
        borderColor: studio.danger,
        filter: hover ? 'brightness(1.08)' : undefined,
        boxShadow: hover ? `0 0 0 1px ${studio.danger}` : undefined,
    };
}

// The quiet danger button: a destructive action that is not what the screen is
// for ("Remove from organization" at the end of a panel). Words in `danger`, no
// fill and no edge at rest. Hover draws the edge and not a `selected` fill:
// danger text does not reach 4.5:1 on `selected` in every theme.
function quietDangerLook(hover: boolean): React.CSSProperties {
    return {
        background: 'transparent',
        color: studio.danger,
        borderColor: hover ? studio.danger : 'transparent',
    };
}

export const TerminalButton: React.FC<TerminalButtonProps> = ({
    variant = 'primary',
    size = 'default',
    disabled = false,
    onClick,
    icon,
    children,
    style = '',
    className = '',
    title,
    'aria-label': ariaLabel,
    type = 'button',
    form,
}) => {
    const theme = useTheme();
    const [hover, setHover] = useState(false);

    const variants: Record<string, string> = {
        primary: theme.button.primary,
        secondary: theme.button.secondary,
        danger: theme.button.danger,
        'danger-quiet': '',
        success: theme.button.success,
        warning: theme.button.warning,
        info: theme.button.info,
        ghost: theme.button.ghost,
    };

    const sizes: Record<string, string> = {
        small: 'px-3 py-1.5 text-xs gap-1.5',
        default: 'px-4 py-2 text-sm gap-2',
        large: 'px-5 py-2.5 text-base gap-2',
    };

    const baseStyle = `
        inline-flex items-center justify-center font-medium
        border
        transition-all duration-200 ease-out
        focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-midnight-base
        disabled:opacity-50 disabled:cursor-not-allowed
    `;
    // The studio primary applies when the host kept the library's primary classes.
    const studioPrimary = variant === 'primary' && !disabled && theme.button.primary === defaultTheme.button.primary;
    const studioDanger = variant === 'danger' && !disabled && theme.button.danger === defaultTheme.button.danger;
    // Disabled, the quiet button stays quiet: the greyed words, and still no fill and no edge.
    const quietOff = { background: 'transparent', borderColor: 'transparent' };
    const look = disabled ? (variant === 'danger-quiet' ? quietOff : undefined)
        : studioPrimary ? primaryLook(hover)
        : studioDanger ? dangerLook(hover)
        : variant === 'danger-quiet' ? quietDangerLook(hover)
        : undefined;
    const variantStyle = disabled ? theme.button.disabled : studioPrimary || studioDanger ? '' : variants[variant];
    const sizeStyle = sizes[size];
    const own = typeof style === 'string' ? undefined : style;

    return (
        <button
            style={look ? { ...look, ...own } : own}
            onMouseEnter={look ? () => setHover(true) : undefined}
            onMouseLeave={look ? () => setHover(false) : undefined}
            type={BUTTON_TYPES.includes(type) ? type : 'button'}
            form={form}
            data-variant={variant}
            onClick={!disabled ? onClick : undefined}
            disabled={disabled}
            className={`${baseStyle} ${variantStyle} ${sizeStyle} ${className}`}
            title={title}
            aria-label={ariaLabel}
        >
            {icon && <span className="flex-shrink-0">{icon}</span>}
            {children}
        </button>
    );
};

export default TerminalButton;
