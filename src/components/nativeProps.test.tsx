// TerminalButton's type, and the native field attributes of TerminalInput
// and TerminalSelect (0.24.0). Each test failed on 0.23.0.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TerminalButton } from './TerminalButton';
import { TerminalInput } from './TerminalInput';
import { TerminalSelect } from './TerminalSelect';
import { axeViolations } from './axe.test-helper';

function inForm(children: React.ReactNode, onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault())) {
    render(
        <form id="f" aria-label="F" onSubmit={onSubmit}>
            {children}
        </form>,
    );
    return onSubmit;
}

describe('TerminalButton type', () => {
    it('is type="button" by default, so a press inside a form does not submit it', () => {
        const onClick = vi.fn();
        const onSubmit = inForm(<TerminalButton onClick={onClick}>Add a row</TerminalButton>);
        const button = screen.getByRole('button', { name: 'Add a row' });
        expect(button).toHaveAttribute('type', 'button');
        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('type="submit" submits the form; reset resets it', () => {
        const onSubmit = inForm(
            <>
                <input aria-label="Name" defaultValue="a" />
                <TerminalButton type="submit">Save</TerminalButton>
                <TerminalButton type="reset" variant="secondary">
                    Clear
                </TerminalButton>
            </>,
        );
        const name = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
        fireEvent.change(name, { target: { value: 'b' } });
        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
        expect(name.value).toBe('a');
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('form= submits a form it is outside (a dialog accept button)', () => {
        const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
        render(
            <>
                <form id="settings" aria-label="Settings" onSubmit={onSubmit} />
                <TerminalButton type="submit" form="settings">
                    Save
                </TerminalButton>
            </>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('refuses a type that is not a button type: it counts as button', () => {
        const onSubmit = inForm(<TerminalButton type={'image' as 'button'}>Go</TerminalButton>);
        fireEvent.click(screen.getByRole('button', { name: 'Go' }));
        expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute('type', 'button');
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('a disabled submit button does not submit', () => {
        const onSubmit = inForm(
            <TerminalButton type="submit" disabled>
                Save
            </TerminalButton>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).not.toHaveBeenCalled();
    });
});

describe('TerminalInput and TerminalSelect: native field attributes', () => {
    it('TerminalInput passes id, name, aria-* and required to the input, so a label and the help name it', async () => {
        const { container } = render(
            <>
                <label htmlFor="key">Key</label>
                <TerminalInput id="key" name="key" value="" onChange={() => {}} aria-describedby="key-help key-error" aria-invalid required />
                <span id="key-help">The join key.</span>
                <span id="key-error">Enter a value.</span>
            </>,
        );
        const input = screen.getByLabelText('Key');
        expect(input.tagName).toBe('INPUT');
        expect(input).toHaveAttribute('name', 'key');
        expect(input).toBeRequired();
        expect(input).toBeInvalid();
        expect(input).toHaveAccessibleDescription('The join key. Enter a value.');
        expect(await axeViolations(container)).toEqual([]);
    });

    it('TerminalInput takes aria-label and aria-labelledby, and leaves aria-invalid out when false', () => {
        render(
            <>
                <span id="lbl">Table name</span>
                <TerminalInput aria-labelledby="lbl" aria-invalid={false} />
                <TerminalInput aria-label="Search" />
            </>,
        );
        const named = screen.getByRole('textbox', { name: 'Table name' });
        expect(named).not.toHaveAttribute('aria-invalid');
        expect(named).not.toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Search' })).toBeInTheDocument();
    });

    it('TerminalSelect passes id, name, aria-* and required to the select', async () => {
        const onChange = vi.fn();
        const { container } = render(
            <>
                <label htmlFor="mode">Read as</label>
                <TerminalSelect id="mode" name="mode" value="csv" options={['csv', 'json']} onChange={onChange} aria-describedby="mode-help" aria-invalid="true" required />
                <span id="mode-help">How to read the file.</span>
                <TerminalSelect aria-label="Theme" value="a" options={['a']} />
                <span id="sl">Size</span>
                <TerminalSelect aria-labelledby="sl" value="a" options={['a']} aria-invalid="false" />
            </>,
        );
        const select = screen.getByLabelText('Read as');
        expect(select.tagName).toBe('SELECT');
        expect(select).toHaveAttribute('name', 'mode');
        expect(select).toBeRequired();
        expect(select).toBeInvalid();
        expect(select).toHaveAccessibleDescription('How to read the file.');
        fireEvent.change(select, { target: { value: 'json' } });
        expect(onChange).toHaveBeenCalledWith('json');
        expect(screen.getByRole('combobox', { name: 'Theme' })).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: 'Size' })).not.toHaveAttribute('aria-invalid');
        expect(await axeViolations(container)).toEqual([]);
    });
});
