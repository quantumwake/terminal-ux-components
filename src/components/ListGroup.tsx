import React from 'react';
import { studio, radius } from '../theme/studio';
import { ListRow, ListRows, Chevron, type ListRowProps } from './ListRow';

// ListGroup is a ListRow with the items that belong to it listed under it:
// a person and the agent seats it sponsors, a project and its tasks.
//
// The row and its group are two separate disclosures:
//   - A click on the row's body does what the row does (opens its details,
//     with `expanded` and `details`, as any ListRow).
//   - The count button at the row's right end ("3 sponsored") shows or
//     hides the group. It carries aria-expanded, and aria-controls while
//     the group shows.
// So a sponsor's own details and its sponsored seats never fight for one
// click.
//
// The group sits under the row, indented, on a `line` rule at its left: the
// rule says "these belong to the row above". Its rows are ordinary ListRows
// (or ListGroups, for a deeper tree) in a ListRows with its own accessible
// name. A group with a count of 0 shows no button and no group.
//
// The caller owns `open` and toggles it in `onToggle`, as with `expanded`.
// groupTree and flattenTree (groupTree.ts) build the tree from parent keys.

export interface GroupToggleProps {
    count: number;
    open: boolean;
    onToggle: () => void;
    /** The word after the count: "sponsored", "tasks". Default: none. */
    noun?: string;
    /** The button's accessible name, when "3 sponsored" is not enough ("3 seats sponsored by alice"). */
    ariaLabel?: string;
    /** The id of what the button shows, for aria-controls while it shows. */
    controls?: string;
}

// GroupToggle is the count button. TerminalTable's `rowGroup` draws the same one.
// Below 640px of window width the noun is hidden ("14", not "14 sponsored"),
// so the row's title keeps its room; give `ariaLabel` so the name stays whole.
// A click on it never reaches the row under it (stopPropagation), so it never
// opens the row's details.
export const GroupToggle: React.FC<GroupToggleProps> = ({ count, open, onToggle, noun, ariaLabel, controls }) => (
    <button
        type="button"
        className="tux-focus tux-group-toggle"
        aria-expanded={open}
        aria-controls={open && controls ? controls : undefined}
        aria-label={ariaLabel}
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            flex: 'none',
            padding: '3px 9px 3px 6px',
            borderRadius: radius(999),
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: open ? studio.accent : studio.line,
            background: open ? studio.selected : studio.panel,
            color: studio.textMuted,
            font: 'inherit',
            fontFamily: studio.font,
            fontSize: 12,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
        }}
    >
        <Chevron open={open} />
        <span>{count}{noun ? <span className="tux-group-noun"> {noun}</span> : null}</span>
    </button>
);

export interface ListGroupProps {
    /** The row itself: any ListRow props. Its `trailing` follows the count button. */
    row: ListRowProps;
    /** How many items the group holds. 0: no button, no group. */
    count: number;
    open: boolean;
    onToggle: () => void;
    /** The word after the count on the button. */
    noun?: string;
    /** The button's accessible name. */
    toggleLabel?: string;
    /** The group list's accessible name ("Sponsored by alice"). */
    label?: string;
    /** The group's rows. Drawn only while open. */
    children?: React.ReactNode;
    /** Space between the group's rows. Default 8. */
    gap?: number;
}

export const ListGroup: React.FC<ListGroupProps> = ({ row, count, open, onToggle, noun, toggleLabel, label, children, gap = 8 }) => {
    const groupId = React.useId();
    const shows = open && count > 0;
    const toggle = count > 0
        ? <GroupToggle count={count} open={shows} onToggle={onToggle} noun={noun} ariaLabel={toggleLabel} controls={groupId} />
        : null;
    const trailing = toggle || row.trailing
        ? <>{toggle}{row.trailing}</>
        : undefined;
    return (
        <div className="tux-list-group" data-open={shows ? 'true' : 'false'} style={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>
            <ListRow {...row} trailing={trailing} />
            {shows ? (
                <div
                    id={groupId}
                    className="tux-list-group-items"
                    style={{ marginLeft: 18, paddingLeft: 12, borderLeft: `2px solid ${studio.line}`, minWidth: 0 }}
                >
                    <ListRows label={label} gap={gap}>{children}</ListRows>
                </div>
            ) : null}
        </div>
    );
};

export default ListGroup;
