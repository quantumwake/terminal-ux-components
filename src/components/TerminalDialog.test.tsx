import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TerminalDialog, isCssLength } from './TerminalDialog';

const panel = () => screen.getByRole('dialog').querySelector('[id^="headlessui-dialog-panel"]') as HTMLElement;

describe('TerminalDialog width', () => {
    it('applies a CSS length inline, capped at the viewport', () => {
        render(<TerminalDialog isOpen onClose={() => {}} title="Rename" width="30rem">body</TerminalDialog>);
        expect(panel()).toHaveStyle({ width: '30rem', maxWidth: '100%' });
        expect(panel().className).not.toContain('30rem');
    });

    it('keeps Tailwind classes as classes', () => {
        render(<TerminalDialog isOpen onClose={() => {}} title="Rename" width="w-full max-w-2xl">body</TerminalDialog>);
        expect(panel().className).toContain('max-w-2xl');
        expect(panel().style.width).toBe('');
    });

    it('writes the default both ways, so it holds without the host generating the classes', () => {
        render(<TerminalDialog isOpen onClose={() => {}} title="Rename">body</TerminalDialog>);
        expect(panel().className).toContain('max-w-md');
        expect(panel()).toHaveStyle({ width: '100%', maxWidth: '28rem' });
    });

    it('tells lengths from classes', () => {
        for (const w of ['30rem', '640px', '60vw', '80%', 'min(90vw, 40rem)']) expect(isCssLength(w), w).toBe(true);
        for (const w of ['w-full max-w-md', 'max-w-[30rem]', 'w-96']) expect(isCssLength(w), w).toBe(false);
    });
});

describe('TerminalDialog close', () => {
    it('has a close button with a name for screen readers', () => {
        const onClose = vi.fn();
        render(<TerminalDialog isOpen onClose={onClose} title="Rename">body</TerminalDialog>);
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
