import React from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// ListRow is one item in a list of things to open: an organization, a
// namespace, a person, an invitation. It is the statefs.ai App v2 row
// (board 4's people and agents, the home's agents): a `card` step on the
// panel or ground it sits on, so each row reads as its own item; a leading
// badge or icon; a title (mono for a handle or id) with a line under it;
// a note at the right end; and optional controls after it.
//
// Stack rows with an 8px gap (ListRows does), not a border between them:
// the step up the background ladder is the separation (style guide,
// "Tables and lists").
//
// Clickable (onClick), the row's body is one button: hover steps up to
// `selected`, and `active` (the row open in an inspector) holds that step
// with a 3px accent bar and aria-current. `trailing` sits outside the
// button, so a row can carry its own buttons without nesting them.
//
// Expandable (`expanded` set, true or false): the row is a disclosure (the
// WAI-ARIA disclosure pattern). A chevron leads it and turns when open;
// the body button carries aria-expanded, and aria-controls while the
// details show; Enter or Space toggles it (a native button). The caller
// owns the state and toggles it in onClick, so several rows can be open.
// Open, the row and its `details` read as one block one step DOWN the
// ladder (`panel` for a card row, `ground` for a panel row): a quieter
// ground, so the rows and cards placed in the details (their default
// `card`) stand one step up from it as raised items. The details sit under
// the row, inside the same frame. Hover marks the row's head only, never
// the details. `active` does not apply.
//
// `id` names the row's element, so a deep link (`#<id>`) can reach it: the
// page reads the link, sets `expanded`, and the browser scrolls to the row.

export interface ListRowProps {
    /** A badge (PersonBadge, AgentBadge) or a 16px icon. */
    leading?: React.ReactNode;
    title: React.ReactNode;
    /** The title is a handle or an id: IBM Plex Mono. */
    titleMono?: boolean;
    /** The line under the title, in `textFaint`. */
    subtitle?: React.ReactNode;
    /** At the right end, before `trailing`: a role, a date, a count. */
    meta?: React.ReactNode;
    /** Controls after the row's body (outside its button). */
    trailing?: React.ReactNode;
    /** Makes the body one button. */
    onClick?: (event: React.MouseEvent) => void;
    /** The row open elsewhere (an inspector): `selected`, an accent bar, aria-current. */
    active?: boolean;
    disabled?: boolean;
    /** The surface: 'card' (default, on a panel or the ground) or 'panel' (on a card). */
    tone?: 'card' | 'panel';
    /** Comfortable (default) or dense padding. */
    dense?: boolean;
    /**
     * A `line` hairline round the row (default true), so a row on the
     * ground or on a panel of nearly the same step still reads as its own
     * item (App v2's project list). Off for rows on a contrasting surface.
     */
    outlined?: boolean;
    /** The button's accessible name, when the visible text is not enough. */
    ariaLabel?: string;
    /** A tooltip on the row. */
    tooltip?: string;
    /** The row element's id: the target of a deep link (`#<id>`). */
    id?: string;
    /**
     * Makes the row a disclosure: false shows it closed, true open with
     * `details` under it. Leave it undefined for an ordinary row. Not with
     * `active`.
     */
    expanded?: boolean;
    /** What an open row shows under it, inside the same block. */
    details?: React.ReactNode;
}

// A value React would draw: not empty, and not a boolean left by
// `cond && <X/>`.
const shows = (v: React.ReactNode) => v !== undefined && v !== null && v !== '' && v !== false && v !== true;

// Chevron points right when closed and down when open. TerminalTable's
// expandable rows draw the same one.
// Its colour is textFaint: the one visible sign that the row opens, so it
// keeps 3:1 or more on card, panel and selected in every theme (WCAG 1.4.11).
export const Chevron: React.FC<{ open: boolean }> = ({ open }) => (
    <svg className="tux-chevron" data-open={open ? 'true' : 'false'} width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"
        style={{ flex: 'none', color: studio.textFaint, transform: open ? 'rotate(90deg)' : 'none' }}>
        <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const ListRow: React.FC<ListRowProps> = ({
    leading,
    title,
    titleMono = false,
    subtitle,
    meta,
    trailing,
    onClick,
    active = false,
    disabled = false,
    tone = 'card',
    dense = false,
    outlined = true,
    ariaLabel,
    tooltip,
    id,
    expanded,
    details,
}) => {
    if (expanded !== undefined) {
        return (
            <ExpandableRow
                {...{ leading, title, titleMono, subtitle, meta, trailing, onClick, disabled, tone, dense, outlined, ariaLabel, tooltip, id, details }}
                open={expanded}
            />
        );
    }

    const pad = dense ? '8px 10px' : '10px 14px';
    const frame: React.CSSProperties = {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        minWidth: 0,
        boxSizing: 'border-box',
        borderRadius: radius(8),
        background: active ? studio.selected : tone === 'panel' ? studio.panel : studio.card,
        boxShadow: [active ? `inset 3px 0 0 ${studio.accent}` : '', outlined ? `inset 0 0 0 1px ${studio.line}` : ''].filter(Boolean).join(', ') || undefined,
        fontFamily: studio.font,
        color: studio.text,
    };
    const body = (
        <>
            {leading ? <span aria-hidden="true" style={{ display: 'inline-flex', flex: 'none', color: active ? studio.accent : studio.textFaint }}>{leading}</span> : null}
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: '1 1 auto' }}>
                <span style={{ fontFamily: titleMono ? studio.mono : studio.font, fontSize: titleMono ? 13 : 14, fontWeight: titleMono ? 400 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
                {subtitle !== undefined && subtitle !== null && subtitle !== '' ? (
                    <span style={{ fontSize: 12, color: studio.textFaint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subtitle}</span>
                ) : null}
            </span>
            {meta !== undefined && meta !== null && meta !== '' ? <span style={{ flex: 'none', fontSize: 12, color: studio.textMuted, whiteSpace: 'nowrap' }}>{meta}</span> : null}
        </>
    );
    if (!onClick) {
        return (
            <div id={id} className="tux-list-row" title={tooltip} style={{ ...frame, padding: pad }}>
                <ShellStyles />
                {body}
                {trailing ? <span style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>{trailing}</span> : null}
            </div>
        );
    }
    if (!trailing) {
        return (
            <button
                id={id}
                type="button"
                className="tux-list-row tux-list-row-click tux-focus"
                aria-current={active ? 'true' : undefined}
                aria-label={ariaLabel}
                title={tooltip}
                disabled={disabled}
                onClick={onClick}
                style={{ ...frame, width: '100%', padding: pad, border: 0, font: 'inherit', textAlign: 'left', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1 }}
            >
                <ShellStyles />
                {body}
            </button>
        );
    }
    // With controls: the body is the button, the controls sit beside it.
    return (
        <div id={id} className="tux-list-row tux-list-row-click" aria-current={active ? 'true' : undefined} style={{ ...frame, gap: 0, paddingRight: dense ? 8 : 12 }}>
            <ShellStyles />
            <button
                type="button"
                className="tux-focus"
                aria-label={ariaLabel}
                title={tooltip}
                disabled={disabled}
                onClick={onClick}
                style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 auto', minWidth: 0, padding: pad, border: 0, borderRadius: radius(8), background: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1 }}
            >
                {body}
            </button>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>{trailing}</span>
        </div>
    );
};

type ExpandableRowProps = Omit<ListRowProps, 'expanded' | 'active'> & { open: boolean };

// ExpandableRow is a ListRow with `expanded` set: a chevron, a disclosure
// button, and the details under it in the same block. useId lives here,
// so an ordinary row calls no hook.
const ExpandableRow: React.FC<ExpandableRowProps> = ({
    leading, title, titleMono = false, subtitle, meta, trailing, onClick, disabled = false, tone = 'card', dense = false,
    outlined = true, ariaLabel, tooltip, id, details, open,
}) => {
    const detailsId = React.useId();
    const pad = dense ? '8px 10px' : '10px 14px';
    const showDetails = open && shows(details);
    const closedStep = tone === 'panel' ? studio.panel : studio.card;
    // One step down from the closed row, so what the details hold is raised.
    const openStep = tone === 'panel' ? studio.ground : studio.panel;
    return (
        <div
            id={id}
            className={`tux-list-row tux-xrow${open ? ' tux-xrow-open' : ''}`}
            data-expanded={open ? 'true' : 'false'}
            style={{
                minWidth: 0,
                boxSizing: 'border-box',
                borderRadius: radius(8),
                background: open ? openStep : closedStep,
                boxShadow: outlined ? `inset 0 0 0 1px ${studio.line}` : undefined,
                fontFamily: studio.font,
                color: studio.text,
                scrollMarginTop: 16,
            }}
        >
            <ShellStyles />
            <div className={disabled ? undefined : 'tux-xrow-head'} style={{ display: 'flex', alignItems: 'center', gap: 0, minWidth: 0, paddingRight: trailing ? (dense ? 8 : 12) : 0 }}>
                <button
                    type="button"
                    className="tux-focus"
                    aria-expanded={open}
                    aria-controls={showDetails ? detailsId : undefined}
                    aria-label={ariaLabel}
                    title={tooltip}
                    disabled={disabled}
                    onClick={onClick}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 auto', minWidth: 0, padding: pad, border: 0, borderRadius: radius(8), background: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1 }}
                >
                    <Chevron open={open} />
                    {leading ? <span aria-hidden="true" style={{ display: 'inline-flex', flex: 'none', color: open ? studio.accent : studio.textFaint }}>{leading}</span> : null}
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: '1 1 auto' }}>
                        <span style={{ fontFamily: titleMono ? studio.mono : studio.font, fontSize: titleMono ? 13 : 14, fontWeight: titleMono ? 400 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
                        {shows(subtitle) ? (
                            <span
                                className={open ? 'tux-xrow-sub-open' : undefined}
                                style={{ fontSize: 12, color: studio.textFaint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: open ? 'normal' : 'nowrap' }}
                            >
                                {subtitle}
                            </span>
                        ) : null}
                    </span>
                    {shows(meta) ? <span style={{ flex: 'none', fontSize: 12, color: studio.textMuted, whiteSpace: 'nowrap' }}>{meta}</span> : null}
                </button>
                {trailing ? <span style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>{trailing}</span> : null}
            </div>
            {showDetails ? (
                <div id={detailsId} style={{ padding: dense ? '4px 10px 10px' : '4px 14px 14px', minWidth: 0, fontSize: 14 }}>
                    {details}
                </div>
            ) : null}
        </div>
    );
};

export interface ListRowsProps {
    children?: React.ReactNode;
    /** Space between rows. Default 8. */
    gap?: number;
    /** Padding round the list. Default 0. */
    padding?: number | string;
    /** Accessible name of the list. */
    label?: string;
}

/** ListRows stacks ListRows with the gap the style guide sets (8px). */
export const ListRows: React.FC<ListRowsProps> = ({ children, gap = 8, padding = 0, label }) => (
    <div role={label ? 'list' : undefined} aria-label={label} style={{ display: 'flex', flexDirection: 'column', gap, padding, minWidth: 0 }}>
        {label ? React.Children.map(children, (child) => (child ? <div role="listitem" style={{ minWidth: 0 }}>{child}</div> : null)) : children}
    </div>
);

export default ListRow;
