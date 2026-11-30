import React from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// StatusBar is the shell's bottom line: where the app is connected, whose
// organization and session it is, the theme, and the build. Dense, mono for
// values, one line always.
//
// Segments are separated by space and a hairline rule, not boxes. The known
// ones have their own props; anything else goes in `segments`, at the start
// or the end. On a narrow bar (its own width under 560px) the segments
// marked optional drop out, so connection, user and the theme control stay:
// the theme is a control, and a phone has no other place to change it.
//
// It is TerminalFooter's Studio form: TerminalFooter remains for the
// midnight/Tailwind apps, with a left and a right node.

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

export type ConnectionState = 'connected' | 'connecting' | 'disconnected' | 'error';

export interface StatusSegment {
    id: string;
    /** A small caption before the value ("org", "region"). */
    label?: string;
    value: React.ReactNode;
    /** Colours the value's dot; text stays in text colours. */
    tone?: StatusTone;
    icon?: React.ReactNode;
    /** Tooltip, and the detail a narrow bar hides. */
    title?: string;
    /** Makes the segment a button (opening a menu, a details dialog). */
    onClick?: () => void;
    /** Which end it sits at. Default 'start'. */
    align?: 'start' | 'end';
    /** Dropped when the bar is narrow. Default false. */
    optional?: boolean;
}

export interface StatusBarProps {
    /** The connection to the backend: drawn first, with a dot in its state's colour. */
    connection?: { state: ConnectionState; label?: string; title?: string; onClick?: () => void };
    /** The tenant or organization in use. */
    org?: React.ReactNode;
    /** Who is signed in. */
    user?: React.ReactNode;
    /** A theme control, usually <ThemeSwitch variant="label" placement="above" />. */
    theme?: React.ReactNode;
    /** The build, drawn last ("v0.16.0"). */
    version?: string;
    /** Further segments. */
    segments?: StatusSegment[];
    /** Accessible name. Default 'Status'. */
    label?: string;
}

const TONE: Record<StatusTone, string> = {
    neutral: studio.textQuiet,
    success: studio.success,
    warning: studio.warning,
    danger: studio.danger,
    info: studio.info,
    accent: studio.accent,
};

const CONNECTION: Record<ConnectionState, { tone: StatusTone; word: string }> = {
    connected: { tone: 'success', word: 'Connected' },
    connecting: { tone: 'warning', word: 'Connecting' },
    disconnected: { tone: 'neutral', word: 'Disconnected' },
    error: { tone: 'danger', word: 'Connection lost' },
};

// orderedSegments puts the known segments where every console has them:
// connection, org, user first; theme and version last.
function orderedSegments(props: StatusBarProps): StatusSegment[] {
    const out: StatusSegment[] = [];
    const { connection, org, user, theme, version, segments = [] } = props;
    if (connection) {
        const look = CONNECTION[connection.state];
        out.push({ id: 'connection', value: connection.label ?? look.word, tone: look.tone, title: connection.title, onClick: connection.onClick });
    }
    if (org !== undefined && org !== null) out.push({ id: 'org', label: 'org', value: org, optional: true });
    if (user !== undefined && user !== null) out.push({ id: 'user', label: 'user', value: user });
    out.push(...segments.filter((s) => (s.align ?? 'start') === 'start'));
    out.push(...segments.filter((s) => s.align === 'end'));
    if (theme !== undefined && theme !== null) out.push({ id: 'theme', value: theme, align: 'end' });
    if (version) out.push({ id: 'version', value: version, align: 'end', optional: true });
    return out;
}

export const StatusBar: React.FC<StatusBarProps> = (props) => {
    const all = orderedSegments(props);
    const start = all.filter((s) => (s.align ?? 'start') === 'start');
    const end = all.filter((s) => s.align === 'end');
    return (
        <div
            role="contentinfo"
            aria-label={props.label ?? 'Status'}
            className="tux-status"
            style={{ background: studio.header, color: studio.textFaint, fontFamily: studio.font, fontSize: 12, boxSizing: 'border-box' }}
        >
            <ShellStyles />
            <div style={{ display: 'flex', alignItems: 'center', height: 28, padding: '0 8px', gap: 0, minWidth: 0, whiteSpace: 'nowrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', minWidth: 0, overflow: 'hidden' }}>
                    {start.map((s, i) => (
                        <Segment key={s.id} segment={s} rule={i > 0} />
                    ))}
                </div>
                <div style={{ flex: '1 1 0' }} />
                <div style={{ display: 'flex', alignItems: 'center', flex: 'none' }}>
                    {end.map((s, i) => (
                        <Segment key={s.id} segment={s} rule={i > 0} />
                    ))}
                </div>
            </div>
        </div>
    );
};

const Segment: React.FC<{ segment: StatusSegment; rule: boolean }> = ({ segment, rule }) => {
    const { label, value, tone, icon, title, onClick, optional, id } = segment;
    const pulsing = id === 'connection' && tone === 'warning';
    const inner = (
        <>
            {tone ? (
                <span
                    aria-hidden="true"
                    className={pulsing ? 'tux-pulse' : undefined}
                    style={{ width: 7, height: 7, borderRadius: radius('50%'), background: TONE[tone], flex: 'none', animation: pulsing ? 'tux-pulse 1.2s ease-in-out infinite' : undefined }}
                />
            ) : null}
            {icon ? <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span> : null}
            {label ? <span style={{ color: studio.textQuiet }}>{label}</span> : null}
            <span style={{ color: studio.textMuted, fontFamily: typeof value === 'string' ? studio.mono : undefined, overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{value}</span>
        </>
    );
    const box: React.CSSProperties = {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 22,
        padding: '0 8px',
        minWidth: 0,
        // The connection keeps its word whole; the user and the rest
        // truncate first on a narrow bar.
        flexShrink: id === 'connection' ? 0 : 1,
        // The hairline between segments: the one rule the bar draws.
        boxShadow: rule ? `inset 1px 0 0 ${studio.rule}` : undefined,
    };
    const className = optional ? 'tux-status-optional' : undefined;
    if (!onClick) {
        return (
            <span className={className} title={title} data-segment={id} style={box}>
                {inner}
            </span>
        );
    }
    return (
        <button
            type="button"
            className={`tux-icon-btn tux-focus${className ? ` ${className}` : ''}`}
            title={title}
            data-segment={id}
            onClick={onClick}
            style={{ ...box, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer', borderRadius: radius(4) }}
        >
            {inner}
        </button>
    );
};

export default StatusBar;
