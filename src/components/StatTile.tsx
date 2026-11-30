import React from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// StatTile is one number on a dashboard: a small uppercase label, the value
// in 24/600 mono, and an optional change and note under it. It is a cell of
// a PanelGrid (`span`, default 3: four to a row) on the panel step of the
// ladder, like ContentPanel.
//
// The change is an arrow and a word, so it never rests on colour: the arrow
// takes the tone's colour, the text stays in a text colour. Whether up is
// good is the caller's call (`tone`), since more errors is up and bad.
//
// With onClick the whole tile is one button, named by its label and value,
// for a tile that opens the page behind the number.

export interface StatTileDelta {
    /** The change as written: '+6%', '−3', '+1.2k'. */
    value: string;
    direction?: 'up' | 'down' | 'flat';
    /** Default: neutral. success for a good change, danger for a bad one. */
    tone?: 'neutral' | 'success' | 'warning' | 'danger';
    /** After the change: 'on the hour', 'vs last week'. */
    period?: string;
}

export interface StatTileProps {
    label: string;
    value: React.ReactNode;
    /** After the value, smaller: a unit or a total ('/ 3', 'GiB'). */
    unit?: React.ReactNode;
    delta?: StatTileDelta;
    /** A line under the value: a StatusDot, a caption. */
    note?: React.ReactNode;
    onClick?: () => void;
    /** Columns of a PanelGrid to span. Default 3. */
    span?: number;
    /** Hover text, and the full description when the label is short. */
    title?: string;
    style?: React.CSSProperties;
}

const ARROW: Record<NonNullable<StatTileDelta['direction']>, string> = { up: '▲', down: '▼', flat: '▬' };

const TONE: Record<NonNullable<StatTileDelta['tone']>, string> = {
    neutral: studio.textQuiet,
    success: studio.success,
    warning: studio.warning,
    danger: studio.danger,
};

export const StatTile: React.FC<StatTileProps> = ({ label, value, unit, delta, note, onClick, span = 3, title, style }) => {
    const body = (
        <>
            <span style={{ display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6, minWidth: 0 }}>
                <span data-stat-value="" style={{ fontFamily: studio.mono, fontSize: 24, fontWeight: 600, lineHeight: 1.15, color: studio.text, whiteSpace: 'nowrap' }}>
                    {value}
                </span>
                {unit !== undefined ? <span style={{ fontFamily: studio.mono, fontSize: 13, color: studio.textFaint }}>{unit}</span> : null}
            </span>
            {delta ? <Delta delta={delta} /> : null}
            {note !== undefined ? <span style={{ display: 'block', marginTop: 6, fontSize: 12, color: studio.textFaint }}>{note}</span> : null}
        </>
    );
    const box: React.CSSProperties = {
        '--tux-span': String(Math.max(1, Math.min(12, span))),
        display: 'block',
        minWidth: 0,
        padding: '10px 14px 12px',
        background: studio.panel,
        borderRadius: radius(8),
        color: studio.text,
        fontFamily: studio.font,
        boxSizing: 'border-box',
        textAlign: 'left',
        ...style,
    } as React.CSSProperties;
    if (!onClick) {
        return (
            <div className="tux-span" title={title} style={box}>
                {body}
            </div>
        );
    }
    return (
        <>
        <ShellStyles />
        <button
            type="button"
            className="tux-span tux-tile tux-focus"
            title={title}
            onClick={onClick}
            aria-label={typeof value === 'string' || typeof value === 'number' ? `${label}: ${value}` : undefined}
            style={{ ...box, width: '100%', border: 0, font: 'inherit', cursor: 'pointer' }}
        >
            {body}
        </button>
        </>
    );
};

const Delta: React.FC<{ delta: StatTileDelta }> = ({ delta }) => {
    const direction = delta.direction ?? 'flat';
    return (
        <span data-stat-delta="" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, color: studio.textMuted }}>
            <span aria-hidden="true" style={{ fontSize: 9, color: TONE[delta.tone ?? 'neutral'] }}>
                {ARROW[direction]}
            </span>
            <span style={{ fontFamily: studio.mono }}>{delta.value}</span>
            {delta.period ? <span style={{ color: studio.textFaint }}>{delta.period}</span> : null}
            <span style={visuallyHidden}>{direction === 'up' ? '(up)' : direction === 'down' ? '(down)' : '(no change)'}</span>
        </span>
    );
};

const visuallyHidden: React.CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

export default StatTile;
