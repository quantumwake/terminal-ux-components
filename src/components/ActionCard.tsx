import React from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// ActionCard is a card that is itself the thing you press: "Create an
// organization", "Join with an invitation", one organization in a list of
// yours. The whole card is one <button> (Enter and Space press it, the
// focus ring is drawn round the card); there is no button inside it.
//
// It is a cell of a PanelGrid (`span`, default 6: two to a row, one below
// 720px of grid width). The grid stretches every card of a row to the
// tallest, and inside a card the parts keep their places, so a row of cards
// lines up whatever each one says:
//
//   ┌──────────────────────────────┐
//   │ [icon]                 meta  │   icon at the start, meta (a role, a
//   │ Title                        │   count) at the end of the first line
//   │ Description, wrapping over   │
//   │ as many lines as it needs.   │
//   │                              │   (the space grows here)
//   │ Action →                     │   the action, pinned to the bottom
//   └──────────────────────────────┘
//
// It sits on the ladder like ContentPanel: `tone="panel"` on the ground,
// `tone="card"` inside a panel; hover steps it up once more and rings it in
// the accent.

export interface ActionCardProps {
    title: React.ReactNode;
    /** Under the title: what pressing it does, in a sentence or two. */
    description?: React.ReactNode;
    /** At the start of the first line: an icon, about 18px. */
    icon?: React.ReactNode;
    /** At the end of the first line: a role, a count. Not a control. */
    meta?: React.ReactNode;
    /** Pinned to the bottom, in the accent: the verb ("Create", "Open"). An arrow follows it. */
    action?: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    /** The ladder step: 'panel' on the ground (default), 'card' inside a panel. */
    tone?: 'panel' | 'card';
    /** Columns of a PanelGrid to span (1-12). Default 6. */
    span?: number;
    /** The button's accessible name, when the title alone does not say it. */
    ariaLabel?: string;
    /** Hover text. */
    tooltip?: string;
    style?: React.CSSProperties;
}

export const ActionCard: React.FC<ActionCardProps> = ({ title, description, icon, meta, action, onClick, disabled = false, tone = 'panel', span = 6, ariaLabel, tooltip, style }) => {
    const ground = tone === 'card' ? studio.card : studio.panel;
    const hover = tone === 'card' ? studio.selected : studio.card;
    return (
        <>
            <ShellStyles />
            <button
                type="button"
                className="tux-span tux-action-card tux-focus"
                data-tone={tone}
                disabled={disabled}
                aria-label={ariaLabel}
                title={tooltip}
                onClick={onClick}
                style={
                    {
                        '--tux-span': String(Math.max(1, Math.min(12, span))),
                        '--tux-card-hover': hover,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        gap: 6,
                        minWidth: 0,
                        width: '100%',
                        height: '100%',
                        padding: '14px 16px 12px',
                        border: 0,
                        borderRadius: radius(8),
                        background: ground,
                        color: studio.text,
                        font: 'inherit',
                        fontFamily: studio.font,
                        textAlign: 'left',
                        whiteSpace: 'normal',
                        cursor: disabled ? 'default' : 'pointer',
                        opacity: disabled ? 0.55 : 1,
                        boxSizing: 'border-box',
                        ...style,
                    } as React.CSSProperties
                }
            >
                {icon !== undefined || meta !== undefined ? (
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 20, color: studio.textMuted }}>
                        <span aria-hidden="true" style={{ display: 'inline-flex', color: studio.accent }}>
                            {icon}
                        </span>
                        {meta !== undefined ? <span style={{ fontSize: 12, color: studio.textMuted, minWidth: 0 }}>{meta}</span> : null}
                    </span>
                ) : null}
                <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35, color: studio.text, overflowWrap: 'anywhere' }}>{title}</span>
                {description !== undefined ? <span style={{ fontSize: 12, lineHeight: 1.5, color: studio.textMuted }}>{description}</span> : null}
                {action !== undefined ? (
                    <span data-action="" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 8, fontSize: 12, fontWeight: 600, color: disabled ? studio.textFaint : studio.accent }}>
                        {action}
                        <span aria-hidden="true" className="tux-action-arrow">
                            →
                        </span>
                    </span>
                ) : null}
            </button>
        </>
    );
};

export default ActionCard;
