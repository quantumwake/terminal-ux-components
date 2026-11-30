import React from 'react';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// ContentPanel is a region of a page: a title row with actions, a body that
// scrolls inside itself when the panel has a height, and an optional footer.
// It sits one step up the background ladder from what it is on (panel on
// ground; `tone="card"` for a panel inside a panel), so no border is needed
// to see it. `outlined` adds the hairline for the rare place the ladder is
// too close (a panel over an image or a chart).
//
// Panel remains the Studio board card (board 4) with its fixed title and
// action; ContentPanel is the general page region, and the cell PanelGrid
// lays out.
//
// PanelGrid is a twelve-column grid for dashboards. A panel spans columns
// with `span`; on a grid narrower than 720px every panel takes the full
// width, so a dashboard reads as one column on a phone.

export interface ContentPanelProps {
    title?: React.ReactNode;
    /** A line under the title. */
    subtitle?: React.ReactNode;
    /** Right of the title: icon buttons, a menu, a small button. */
    actions?: React.ReactNode;
    /** A row under the title: filters, a search field, tabs. */
    toolbar?: React.ReactNode;
    footer?: React.ReactNode;
    children?: React.ReactNode;
    /** The ladder step: 'panel' on the ground (default), 'card' inside a panel. */
    tone?: 'panel' | 'card';
    /** Draw a hairline border as well as the step. Default false. */
    outlined?: boolean;
    /** Body padding. Default 14. 0 for a table or a chart that runs edge to edge. */
    padding?: number | string;
    /** Columns of a PanelGrid to span (1-12). Default 12. */
    span?: number;
    /** Rows of a PanelGrid to span. Default 1. */
    rowSpan?: number;
    /** A fixed height; the body scrolls inside it. */
    height?: number | string;
    /** The heading level of the title. Default 2. */
    level?: 2 | 3 | 4;
    className?: string;
    style?: React.CSSProperties;
}

export const ContentPanel: React.FC<ContentPanelProps> = ({
    title,
    subtitle,
    actions,
    toolbar,
    footer,
    children,
    tone = 'panel',
    outlined = false,
    padding = 14,
    span = 12,
    rowSpan = 1,
    height,
    level = 2,
    className,
    style,
}) => {
    const id = React.useId();
    const Heading = `h${level}` as 'h2';
    const hasHead = title !== undefined || actions !== undefined;
    const classes = ['tux-span', rowSpan > 1 ? 'tux-row-span' : '', className ?? ''].filter(Boolean).join(' ');
    return (
        <section
            aria-labelledby={title !== undefined ? id : undefined}
            className={classes}
            style={
                {
                    '--tux-span': String(Math.max(1, Math.min(12, span))),
                    '--tux-row-span': String(Math.max(1, rowSpan)),
                    display: 'flex',
                    flexDirection: 'column',
                    minWidth: 0,
                    minHeight: 0,
                    height,
                    background: tone === 'card' ? studio.card : studio.panel,
                    border: outlined ? `1px solid ${studio.line}` : undefined,
                    borderRadius: radius(8),
                    color: studio.text,
                    fontFamily: studio.font,
                    overflow: 'hidden',
                    boxSizing: 'border-box',
                    ...style,
                } as React.CSSProperties
            }
        >
            <ShellStyles />
            {hasHead ? (
                // The head is its own width container: under 480px of panel
                // width the actions drop below the title (SHELL_CSS), so a
                // long title is never squeezed to nothing by its buttons.
                <div className="tux-panel-head" style={{ flex: 'none' }}>
                <div className="tux-panel-row" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px 0 14px', minHeight: 36, boxSizing: 'border-box' }}>
                    <div className="tux-panel-title" style={{ flex: '1 1 auto', minWidth: 0 }}>
                        {title !== undefined ? (
                            <Heading id={id} style={{ margin: 0, fontSize: 13, fontWeight: 600, color: studio.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {title}
                            </Heading>
                        ) : null}
                        {subtitle !== undefined ? <div style={{ fontSize: 12, color: studio.textFaint, marginTop: 2 }}>{subtitle}</div> : null}
                    </div>
                    {actions !== undefined ? <div className="tux-panel-actions" style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 'none', flexWrap: 'wrap' }}>{actions}</div> : null}
                </div>
                </div>
            ) : null}
            {toolbar !== undefined ? <div style={{ padding: '10px 14px 0', flex: 'none' }}>{toolbar}</div> : null}
            <div className="tux-scroll" style={{ flex: '1 1 auto', minHeight: 0, overflow: height !== undefined ? 'auto' : 'visible', padding }}>
                {children}
            </div>
            {footer !== undefined ? (
                <div style={{ flex: 'none', padding: '8px 14px', fontSize: 12, color: studio.textFaint, boxShadow: `inset 0 1px 0 ${studio.rule}` }}>{footer}</div>
            ) : null}
        </section>
    );
};

export interface PanelGridProps {
    children?: React.ReactNode;
    /** Space between panels, px. Default 12. */
    gap?: number;
    /** Padding round the grid, px. Default 12. */
    padding?: number | string;
    /** Height of one grid row when panels set rowSpan; default rows fit their content. */
    rowHeight?: number;
    className?: string;
    style?: React.CSSProperties;
}

export const PanelGrid: React.FC<PanelGridProps> = ({ children, gap = 12, padding = 12, rowHeight, className, style }) => (
    <div className="tux-grid-box" style={{ padding, boxSizing: 'border-box' }}>
        <ShellStyles />
        <div
            className={['tux-grid', className ?? ''].filter(Boolean).join(' ')}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridAutoRows: rowHeight ? `${rowHeight}px` : undefined, gap, ...style }}
        >
            {children}
        </div>
    </div>
);

export default ContentPanel;
