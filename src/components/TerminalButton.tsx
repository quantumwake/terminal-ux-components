import React, { ReactNode, useState } from 'react';
import { useTheme, defaultTheme } from '../theme';
import { studio } from '../theme/studio';

export interface TerminalButtonProps {
    variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info' | 'ghost';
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
}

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
}) => {
    const theme = useTheme();
    const [hover, setHover] = useState(false);

    const variants: Record<string, string> = {
        primary: theme.button.primary,
        secondary: theme.button.secondary,
        danger: theme.button.danger,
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
    const variantStyle = disabled ? theme.button.disabled : studioPrimary ? '' : variants[variant];
    const sizeStyle = sizes[size];
    const own = typeof style === 'string' ? undefined : style;

    return (
        <button
            style={studioPrimary ? { ...primaryLook(hover), ...own } : own}
            onMouseEnter={studioPrimary ? () => setHover(true) : undefined}
            onMouseLeave={studioPrimary ? () => setHover(false) : undefined}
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
