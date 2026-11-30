import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { studio } from '../theme/studio';
import { StatusDot } from './StatusDot';

describe('StatusDot labelTone', () => {
    it("writes the label in the dot's colour by default, as board 8 does", () => {
        render(<StatusDot color={studio.success} label="Listening" />);
        expect(screen.getByText('Listening')).toHaveInlineStyle({ color: studio.success });
    });

    it("keeps the label in text colour with labelTone='text'", () => {
        render(<StatusDot color={studio.success} label="Active" labelTone="text" />);
        expect(screen.getByText('Active')).toHaveInlineStyle({ color: studio.textMuted });
    });
});
