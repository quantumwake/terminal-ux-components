import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '../theme/ThemeProvider';
import { defaultTheme } from '../theme/defaultTheme';
import { studio } from '../theme/studio';
import { TerminalButton } from './TerminalButton';

describe('TerminalButton primary', () => {
    it('fills with the accent and writes in ink, so it follows the theme', () => {
        render(<TerminalButton>Save</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Save' });
        expect(button).toHaveInlineStyle({ background: studio.accent, color: studio.ink, borderColor: studio.accent });
        expect(button.className).not.toContain('bg-midnight-info');
    });

    it('does the same under a provider that kept the library classes', () => {
        render(
            <ThemeProvider theme={defaultTheme}>
                <TerminalButton>Save</TerminalButton>
            </ThemeProvider>,
        );
        expect(screen.getByRole('button', { name: 'Save' })).toHaveInlineStyle({ background: studio.accent });
    });

    it("keeps a host's own primary classes", () => {
        render(
            <ThemeProvider theme={{ button: { ...defaultTheme.button, primary: 'host-primary' } }}>
                <TerminalButton>Save</TerminalButton>
            </ThemeProvider>,
        );
        const button = screen.getByRole('button', { name: 'Save' });
        expect(button.className).toContain('host-primary');
        expect(button.style.background).toBe('');
    });

    it('leaves the other variants and a disabled primary on their classes', () => {
        render(
            <>
                <TerminalButton variant="secondary">Back</TerminalButton>
                <TerminalButton disabled>Off</TerminalButton>
            </>,
        );
        expect(screen.getByRole('button', { name: 'Back' }).style.background).toBe('');
        expect(screen.getByRole('button', { name: 'Off' }).className).toContain('text-midnight-text-disabled');
    });
});
