import React, { ReactNode, useId } from 'react';
import { useTheme } from '../theme';

export interface TerminalToggleProps {
    checked?: boolean;
    onChange?: (checked: boolean) => void;
    disabled?: boolean;
    size?: 'small' | 'default' | 'large';
    variant?: 'primary' | 'secondary' | 'danger' | 'success';
    /** The setting's name, at the left. A click on it flips the switch. */
    label?: ReactNode;
    /**
     * One line of help under the label, in the label's column. The switch
     * stays level with the label's first line, so a stack of toggles keeps
     * every switch in one vertical line.
     */
    description?: ReactNode;
    className?: string;
    /** The switch's accessible name when there is no visible label. */
    'aria-label'?: string;
}

const SIZES: Record<string, { switch: string; toggle: string; translate: string; level: string }> = {
    // `level` puts the switch's centre on the 20px first line of the label
    // when a description makes the row align to the top.
    small: { switch: 'w-8 h-4', toggle: 'w-3 h-3', translate: 'translate-x-4', level: 'mt-0.5' },
    default: { switch: 'w-10 h-5', toggle: 'w-4 h-4', translate: 'translate-x-5', level: '' },
    large: { switch: 'w-12 h-6', toggle: 'w-5 h-5', translate: 'translate-x-6', level: '-mt-0.5' },
};

// TerminalToggle is a settings row: the label (and its description under
// it) take the row's width at the left; the switch sits at the right edge.
// Rows stacked in one column therefore line their switches up vertically.
export const TerminalToggle: React.FC<TerminalToggleProps> = ({
    checked = false,
    onChange,
    disabled = false,
    size = 'default',
    variant = 'primary',
    label,
    description,
    className = '',
    'aria-label': ariaLabel,
}) => {
    useTheme();
    const id = useId();
    const labelId = `${id}-label`;
    const descriptionId = `${id}-description`;
    const currentSize = SIZES[size] || SIZES.default;
    const hasText = !!label || !!description;

    const flip = () => {
        if (!disabled) onChange?.(!checked);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        flip();
    };

    return (
        <div className={`flex w-full gap-3 ${description ? 'items-start' : 'items-center'} ${!hasText ? 'justify-end' : ''} ${className}`}>
            {hasText && (
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    {label && (
                        <span
                            id={labelId}
                            onClick={flip}
                            className={`text-sm leading-5 text-midnight-text-body select-none ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                            {label}
                        </span>
                    )}
                    {description && (
                        <span id={descriptionId} className="text-xs leading-relaxed text-midnight-text-muted">
                            {description}
                        </span>
                    )}
                </div>
            )}
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label ? undefined : ariaLabel}
                aria-labelledby={label ? labelId : undefined}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={0}
                disabled={disabled}
                onClick={flip}
                onKeyDown={handleKeyDown}
                className={`
                    relative inline-flex items-center flex-shrink-0
                    rounded-full transition-all duration-200
                    border
                    focus:outline-none focus:ring-2 focus:ring-midnight-accent/50 focus:ring-offset-2 focus:ring-offset-midnight-base
                    ${currentSize.switch}
                    ${description ? currentSize.level : ''}
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                    ${checked
                        ? 'bg-midnight-accent border-midnight-accent shadow-[0_0_8px_rgba(139,92,246,0.4)]'
                        : 'bg-midnight-raised border-midnight-border hover:border-midnight-accent/50'
                    }
                `}
            >
                <span
                    className={`
                        inline-block rounded-full bg-white shadow-sm
                        transform transition-transform duration-200 ease-out
                        ${currentSize.toggle}
                        ${checked ? currentSize.translate : 'translate-x-0.5'}
                    `}
                />
            </button>
        </div>
    );
};

export default TerminalToggle;
