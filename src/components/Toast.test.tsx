import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ToastProvider, useToast } from './Toast';
import type { ToastApi } from './Toast';
import { axeViolations } from './axe.test-helper';

afterEach(() => vi.useRealTimers());

// Grab gives a test the queue from inside the provider.
function setup(props: Partial<React.ComponentProps<typeof ToastProvider>> = {}) {
    const ref: { api?: ToastApi } = {};
    const Grab = () => {
        ref.api = useToast();
        return <button type="button">page</button>;
    };
    const utils = render(
        <ToastProvider {...props}>
            <Grab />
        </ToastProvider>,
    );
    return { ...utils, api: () => ref.api! };
}

const stack = () => screen.getByRole('region', { name: 'Notifications' });

describe('ToastProvider', () => {
    it('has both live regions before the first toast, so the first one is announced', () => {
        setup();
        expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
        expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
        expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    });

    it('announces info and success politely, warning and danger assertively, with the word for the tone', () => {
        const { api } = setup();
        act(() => {
            api().show({ tone: 'success', title: 'Saved', description: 'Version 4' });
            api().show({ tone: 'danger', title: 'The run failed' });
        });
        expect(screen.getByRole('status')).toHaveTextContent('Done: Saved. Version 4');
        expect(screen.getByRole('alert')).toHaveTextContent('Error: The run failed');
        expect(screen.getByRole('status')).not.toHaveTextContent('The run failed');
        // On screen: a dot and a word, never colour alone.
        const items = within(stack()).getAllByRole('listitem');
        expect(items).toHaveLength(2);
        expect(items[0]).toHaveTextContent('Done');
        expect(items[1]).toHaveTextContent('Error');
    });

    it('closes by itself after its duration, and the time stops while the pointer is over the stack', () => {
        vi.useFakeTimers();
        const { api } = setup({ duration: 1000 });
        act(() => {
            api().show({ title: 'Copied' });
        });
        act(() => vi.advanceTimersByTime(600));
        fireEvent.mouseEnter(stack());
        act(() => vi.advanceTimersByTime(5000));
        expect(within(stack()).getByText('Copied')).toBeInTheDocument();
        fireEvent.mouseLeave(stack());
        act(() => vi.advanceTimersByTime(300));
        expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(200));
        expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    });

    it('keeps a danger toast and a toast with an action until they are closed', () => {
        vi.useFakeTimers();
        const { api } = setup({ duration: 1000 });
        act(() => {
            api().show({ tone: 'danger', title: 'Sign in again' });
            api().show({ title: 'Deleted', action: { label: 'Undo', onClick: () => {} } });
        });
        act(() => vi.advanceTimersByTime(60_000));
        expect(within(stack()).getAllByRole('listitem')).toHaveLength(2);
    });

    it('runs the action, then closes the toast', () => {
        const undo = vi.fn();
        const { api } = setup();
        act(() => {
            api().show({ title: 'Deleted', action: { label: 'Undo', onClick: undo } });
        });
        fireEvent.click(within(stack()).getByRole('button', { name: 'Undo' }));
        expect(undo).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    });

    it('replaces a toast with the same id, and drops the oldest past max', () => {
        const { api } = setup({ max: 2 });
        act(() => {
            api().show({ id: 'save', title: 'Saving' });
            api().show({ id: 'save', title: 'Saved' });
        });
        expect(within(stack()).getAllByRole('listitem')).toHaveLength(1);
        expect(within(stack()).getByText('Saved')).toBeInTheDocument();
        act(() => {
            api().show({ title: 'B' });
            api().show({ title: 'C' });
        });
        const items = within(stack()).getAllByRole('listitem');
        expect(items.map((i) => within(i).getByText(/^(Saved|B|C)$/).textContent)).toEqual(['B', 'C']);
    });

    it('keyboard: F8 moves focus to the newest toast, Escape closes it and focus stays in the stack', () => {
        const { api } = setup();
        act(() => {
            api().show({ title: 'First' });
            api().show({ title: 'Second' });
        });
        fireEvent.keyDown(document, { key: 'F8' });
        const items = within(stack()).getAllByRole('listitem');
        expect(document.activeElement).toBe(items[1]);
        fireEvent.keyDown(items[1], { key: 'Escape' });
        expect(within(stack()).getAllByRole('listitem')).toHaveLength(1);
        expect(document.activeElement).toBe(within(stack()).getByRole('listitem'));
        fireEvent.click(within(stack()).getByRole('button', { name: 'Dismiss' }));
        expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    });

    it('has no axe violations with toasts on screen', async () => {
        const { api } = setup();
        act(() => {
            api().show({ tone: 'warning', title: 'Quota at 90%', action: { label: 'Open usage', onClick: () => {} } });
            api().show({ tone: 'neutral', title: 'Copied' });
        });
        expect(await axeViolations(document.body)).toEqual([]);
    });

    it('refuses: useToast outside a provider, and an unknown tone', () => {
        const Lost = () => {
            useToast();
            return null;
        };
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(() => render(<Lost />)).toThrow(/no ToastProvider/);
        spy.mockRestore();
        const { api } = setup();
        expect(() => api().show({ tone: 'fatal' as never, title: 'x' })).toThrow(/unknown tone/);
    });
});
