import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { studio } from '../theme/studio';
import { CodeSnippets } from './CodeSnippets';

const SNIPPETS = [
    { id: 'cli', label: 'statefs CLI', code: 'statefs login --api-key --directory https://d.example', note: 'Paste the key when asked.' },
    { id: 'python', label: 'Python', code: 'from statefs_client import Client' },
    { id: 'go', label: 'Go', code: 'c := client.New(dir, "", nil)' },
];

const writeText = vi.fn();

afterEach(() => {
    writeText.mockReset();
    vi.useRealTimers();
});

function withClipboard(impl: (s: string) => Promise<void>) {
    writeText.mockImplementation(impl);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

describe('CodeSnippets', () => {
    it('opens the first tab: its code in the terminal well and its note', () => {
        render(<CodeSnippets snippets={SNIPPETS} label="Connect" />);
        expect(screen.getByRole('tablist', { name: 'Connect' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'statefs CLI' })).toHaveAttribute('aria-selected', 'true');
        const well = screen.getByLabelText('statefs CLI code');
        expect(well).toHaveTextContent('statefs login --api-key --directory https://d.example');
        expect(well).toHaveInlineStyle({ background: studio.terminal, fontFamily: studio.mono });
        expect(screen.getByText('Paste the key when asked.')).toBeInTheDocument();
    });

    it('switches tabs by click and reports the pick', () => {
        const onChange = vi.fn();
        render(<CodeSnippets snippets={SNIPPETS} onChange={onChange} />);
        fireEvent.click(screen.getByRole('tab', { name: 'Python' }));
        expect(onChange).toHaveBeenCalledWith('python');
        expect(screen.getByRole('tab', { name: 'Python' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('tabpanel')).toHaveTextContent('from statefs_client import Client');
        expect(screen.queryByText('Paste the key when asked.')).toBeNull();
    });

    it('moves along the strip with the arrow keys, wrapping at the ends', () => {
        render(<CodeSnippets snippets={SNIPPETS} />);
        const strip = screen.getByRole('tablist');
        fireEvent.keyDown(strip, { key: 'ArrowLeft' });
        expect(screen.getByRole('tab', { name: 'Go' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('tab', { name: 'Go' })).toHaveFocus();
        fireEvent.keyDown(strip, { key: 'ArrowRight' });
        expect(screen.getByRole('tab', { name: 'statefs CLI' })).toHaveAttribute('aria-selected', 'true');
        fireEvent.keyDown(strip, { key: 'End' });
        expect(screen.getByRole('tab', { name: 'Go' })).toHaveAttribute('aria-selected', 'true');
    });

    it('follows a controlled value, and an unknown one falls back to the first tab', () => {
        const { rerender } = render(<CodeSnippets snippets={SNIPPETS} value="go" />);
        expect(screen.getByRole('tabpanel')).toHaveTextContent('client.New');
        rerender(<CodeSnippets snippets={SNIPPETS} value="ruby" />);
        expect(screen.getByRole('tab', { name: 'statefs CLI' })).toHaveAttribute('aria-selected', 'true');
    });

    it('copies the tab in view, exactly, and says so for a moment', async () => {
        vi.useFakeTimers();
        withClipboard(() => Promise.resolve());
        render(<CodeSnippets snippets={SNIPPETS} value="go" />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Copy Go' }));
        });
        expect(writeText).toHaveBeenCalledWith('c := client.New(dir, "", nil)');
        expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
        act(() => {
            vi.advanceTimersByTime(1600);
        });
        expect(screen.getByRole('button', { name: 'Copy Go' })).toBeInTheDocument();
    });

    it('selects the code when the clipboard refuses', async () => {
        withClipboard(() => Promise.reject(new Error('insecure context')));
        render(<CodeSnippets snippets={SNIPPETS} />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Copy statefs CLI' }));
        });
        expect(window.getSelection()?.toString()).toContain('statefs login --api-key');
        expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull();
    });

    it('draws one snippet without a tab strip, and nothing for none', () => {
        const { container, rerender } = render(<CodeSnippets snippets={[SNIPPETS[1]]} />);
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.getByLabelText('Python code')).toBeInTheDocument();
        rerender(<CodeSnippets snippets={[]} />);
        expect(container).toBeEmptyDOMElement();
    });
});
