// menuPlacement: where a popup menu goes so it stays on screen.
//
// A menu opened from a button near an edge of the window (a ThemeSwitch in
// a status bar, a chip in a card footer) must not run off the screen, and
// must not be cut by an ancestor's `overflow: hidden` (a status bar's
// segment truncates its text that way). So the menu is drawn `fixed`,
// outside the button's ancestors, at a place worked out here from the
// button's rectangle and the viewport:
//
//   - vertically: on the side asked for (`placement`) when the menu fits
//     there; otherwise on the side with more room. Its height is capped to
//     the room on that side, and the list scrolls inside it.
//   - horizontally: against the button's start or end edge (`align`),
//     then slid back inside the viewport, keeping `margin` from each edge.
//     A viewport narrower than the menu gets a menu as wide as it allows.
//
// Pure: no DOM, so it is tested with plain numbers.

export interface AnchorRect {
    top: number;
    bottom: number;
    left: number;
    right: number;
}

export interface MenuPlacementOptions {
    /** The side asked for. */
    placement: 'below' | 'above';
    /** Which edge of the button the menu lines up with. */
    align: 'start' | 'end';
    /** The menu's width, px. */
    width: number;
    /** The tallest the menu may be, px (its natural height when known). */
    maxHeight: number;
    /** The viewport, px. */
    viewport: { width: number; height: number };
    /** Space between the button and the menu, px. Default 6. */
    gap?: number;
    /** Space kept from each edge of the viewport, px. Default 8. */
    margin?: number;
}

export interface MenuPlace {
    /** The side the menu opened on. */
    side: 'below' | 'above';
    /** Fixed position: `top` when below, `bottom` (from the viewport's bottom) when above. */
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
}

export function placeMenu(anchor: AnchorRect, options: MenuPlacementOptions): MenuPlace {
    const { placement, align, viewport } = options;
    const gap = options.gap ?? 6;
    const margin = options.margin ?? 8;

    const roomBelow = Math.max(0, viewport.height - anchor.bottom - gap - margin);
    const roomAbove = Math.max(0, anchor.top - gap - margin);
    const side = chooseSide(placement, options.maxHeight, roomAbove, roomBelow);
    const room = side === 'above' ? roomAbove : roomBelow;

    const width = Math.max(0, Math.min(options.width, viewport.width - 2 * margin));
    const left = clamp(align === 'end' ? anchor.right - width : anchor.left, margin, viewport.width - margin - width);
    const maxHeight = Math.min(options.maxHeight, room);

    if (side === 'above') return { side, bottom: viewport.height - anchor.top + gap, left, width, maxHeight };
    return { side, top: anchor.bottom + gap, left, width, maxHeight };
}

// chooseSide keeps the side asked for when the menu fits there, and
// otherwise takes the side with more room.
function chooseSide(placement: 'below' | 'above', height: number, roomAbove: number, roomBelow: number): 'below' | 'above' {
    const asked = placement === 'above' ? roomAbove : roomBelow;
    if (asked >= height) return placement;
    const other = placement === 'above' ? roomBelow : roomAbove;
    if (other > asked) return placement === 'above' ? 'below' : 'above';
    return placement;
}

// clamp: lo wins when the range is empty (a viewport narrower than the
// menu), so the menu starts at the margin.
function clamp(value: number, lo: number, hi: number): number {
    return Math.max(lo, Math.min(value, hi));
}
