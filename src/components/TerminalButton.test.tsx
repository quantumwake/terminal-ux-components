import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

describe('TerminalButton danger', () => {
    it('fills with danger and writes in the page colour, so the words read in every theme', () => {
        render(<TerminalButton variant="danger">Remove</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Remove' });
        expect(button).toHaveInlineStyle({ background: studio.danger, color: studio.ground, borderColor: studio.danger });
        expect(button.className).not.toContain('text-white');
    });

    it('disabled, it has the disabled look and no danger fill', () => {
        render(<TerminalButton variant="danger" disabled>Remove</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Remove' });
        expect(button.className).toContain('text-midnight-text-disabled');
        expect(button.style.background).toBe('');
        expect(button.style.color).toBe('');
    });

    it("keeps a host's own danger classes, and the disabled look", () => {
        render(
            <ThemeProvider theme={{ button: { ...defaultTheme.button, danger: 'host-danger' } }}>
                <TerminalButton variant="danger">Remove</TerminalButton>
                <TerminalButton variant="danger" disabled>Off</TerminalButton>
            </ThemeProvider>,
        );
        const button = screen.getByRole('button', { name: 'Remove' });
        expect(button.className).toContain('host-danger');
        expect(button.style.background).toBe('');
        expect(screen.getByRole('button', { name: 'Off' }).style.background).toBe('');
    });
});

describe('TerminalButton danger-quiet', () => {
    it('writes in danger with no fill and no edge; hover draws the edge only', () => {
        render(<TerminalButton variant="danger-quiet">Remove</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Remove' });
        expect(button).toHaveInlineStyle({ background: 'transparent', color: studio.danger, borderColor: 'transparent' });
        fireEvent.mouseEnter(button);
        expect(button).toHaveInlineStyle({ background: 'transparent', borderColor: studio.danger });
        fireEvent.mouseLeave(button);
        expect(button).toHaveInlineStyle({ borderColor: 'transparent' });
    });

    it('disabled, it takes the disabled look and no danger colour', () => {
        render(<TerminalButton variant="danger-quiet" disabled>Remove</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Remove' });
        expect(button.className).toContain('text-midnight-text-disabled');
        expect(button.style.color).toBe('');
    });

    it('disabled, it still has no fill and no edge, also under the pointer', () => {
        render(<TerminalButton variant="danger-quiet" disabled>Remove</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Remove' });
        fireEvent.mouseEnter(button);
        expect(button).toHaveInlineStyle({ background: 'transparent', borderColor: 'transparent' });
    });
});
