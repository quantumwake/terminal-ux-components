import React from 'react';

// The shell's own glyphs, as inline SVG so the shell needs no icon package.
// Stroke icons on a 24px grid, 2px stroke, round caps: the same grammar as
// lucide, so a host's lucide icons sit beside these without a seam
// (docs/STYLE-GUIDE.md, "Iconography").

const PATHS: Record<string, string> = {
    menu: 'M4 6h16M4 12h16M4 18h16',
    chevronLeft: 'M15 18l-6-6 6-6',
    chevronRight: 'M9 18l6-6-6-6',
    chevronDown: 'M6 9l6 6 6-6',
    minimize: 'M5 12h14',
    maximize: 'M5 5h14v14H5z',
    restore: 'M8 8h11v11H8zM5 16V5h11',
    close: 'M6 6l12 12M18 6L6 18',
    check: 'M5 12l5 5 9-10',
    folder: 'M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z',
    file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
};

export type ShellIconName = keyof typeof PATHS;

export const ShellIcon: React.FC<{ name: ShellIconName; size?: number; strokeWidth?: number }> = ({ name, size = 16, strokeWidth = 2 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d={PATHS[name]} />
    </svg>
);

export default ShellIcon;
