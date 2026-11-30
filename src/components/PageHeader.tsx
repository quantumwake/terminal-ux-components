import React from 'react';
import { studio } from '../theme/studio';
import { ShellStyles } from './shellStyles';

// PageHeader is the top of a page: its title, a sentence on what the page
// is for, and the page's actions at the right. It is the statefs.ai App v2
// page head ("People and roles", board 2): a 22/600 title over 13px
// `textFaint`, actions on the title's baseline. Under 560px of its own width
// the actions drop under the text (a container query, so a page inside a
// window does the same).
//
// A ContentPanel's title is a region's name; a PageHeader is the page's.

export interface PageHeaderProps {
    title: React.ReactNode;
    /** One sentence under the title. */
    description?: React.ReactNode;
    /** A small uppercase line over the title: a section, a count. */
    eyebrow?: React.ReactNode;
    /** Buttons at the right end (or under the text when narrow). */
    actions?: React.ReactNode;
    /** Heading level of the title. Default 1. */
    level?: 1 | 2 | 3;
    /** Padding round the header. Default '20px 24px 8px'. */
    padding?: number | string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, eyebrow, actions, level = 1, padding = '20px 24px 8px' }) => {
    const Heading = `h${level}` as 'h1' | 'h2' | 'h3';
    return (
        <header className="tux-page-head" style={{ padding, fontFamily: studio.font, color: studio.text, boxSizing: 'border-box', minWidth: 0 }}>
            <ShellStyles />
            <div className="tux-page-row" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, minWidth: 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                    {eyebrow ? <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet }}>{eyebrow}</span> : null}
                    <Heading style={{ margin: 0, fontSize: 22, fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{title}</Heading>
                    {description ? <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: studio.textFaint, maxWidth: '80ch' }}>{description}</p> : null}
                </div>
                {actions ? (
                    <div className="tux-page-actions" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flex: 'none' }}>
                        {actions}
                    </div>
                ) : null}
            </div>
        </header>
    );
};

export default PageHeader;
