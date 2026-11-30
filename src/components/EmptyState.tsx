import React from 'react';
import { studio, radius } from '../theme/studio';

// EmptyState is what a list or a region shows when it has nothing: what
// would be here, and the one thing to do about it. A dashed `dashed`
// outline (nothing is here yet; v2 board 4's "Add a channel"), a title in
// `text`, a sentence in `textFaint`, and an action under them.
//
// Not for loading (say "loading…" where the rows will be) and not for an
// error (that is a Notice or the table's `error`).

export interface EmptyStateProps {
    title: React.ReactNode;
    description?: React.ReactNode;
    /** A 20px icon over the title. */
    icon?: React.ReactNode;
    /** A button (or two) under the text. */
    action?: React.ReactNode;
    /** Draw without the dashed outline (inside something already framed). */
    plain?: boolean;
    /** Padding inside. Default '28px 20px'. */
    padding?: number | string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, icon, action, plain = false, padding = '28px 20px' }) => (
    <div
        role="status"
        style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            padding,
            textAlign: 'center',
            border: plain ? undefined : `1px dashed ${studio.dashed}`,
            borderRadius: radius(10),
            fontFamily: studio.font,
            color: studio.text,
            boxSizing: 'border-box',
        }}
    >
        {icon ? <span aria-hidden="true" style={{ display: 'inline-flex', color: studio.textFaint, marginBottom: 2 }}>{icon}</span> : null}
        <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
        {description ? <span style={{ fontSize: 13, lineHeight: 1.5, color: studio.textFaint, maxWidth: '56ch' }}>{description}</span> : null}
        {action ? <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8 }}>{action}</span> : null}
    </div>
);

export default EmptyState;
