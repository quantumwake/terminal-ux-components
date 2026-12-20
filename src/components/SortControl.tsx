import React from 'react';
import { TerminalSelect } from './TerminalSelect';
import { TerminalButton } from './TerminalButton';
import type { TerminalTableSort } from './TerminalTable';

// SortControl is a sort for a list that has no column headers: a select
// ("Sort by name") and a direction button ("Ascending" / "Descending").
// TerminalTable shows one above a stacked table (a phone), where the header
// row is hidden; a list of cards (ListRows) uses it as it is.
//
// A new key starts ascending, as a click on a new column header does. The
// direction button turns the current key round.

export interface SortControlOption {
    key: string;
    label: string;
}

export interface SortControlProps {
    options: SortControlOption[];
    value: TerminalTableSort;
    onChange: (sort: TerminalTableSort) => void;
    /** The select's accessible name. Default "Sort by". */
    label?: string;
    className?: string;
}

const hidden: React.CSSProperties = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 };

export const SortControl: React.FC<SortControlProps> = ({ options, value, onChange, label = 'Sort by', className }) => (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <label style={{ flex: '1 1 auto', minWidth: 0 }}>
            <span style={hidden}>{label}</span>
            <TerminalSelect
                size="small"
                value={value.key}
                onChange={(key) => onChange({ key, direction: key === value.key ? value.direction : 'asc' })}
                options={options.map((o) => ({ value: o.key, label: `Sort by ${o.label.toLowerCase()}` }))}
            />
        </label>
        <TerminalButton size="small" variant="ghost" onClick={() => onChange({ key: value.key, direction: value.direction === 'asc' ? 'desc' : 'asc' })}>
            {value.direction === 'asc' ? 'Ascending' : 'Descending'}
        </TerminalButton>
    </div>
);

export default SortControl;
