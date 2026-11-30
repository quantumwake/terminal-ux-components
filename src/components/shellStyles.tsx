import React from 'react';

// The few rules the shell components cannot write inline: hover, focus
// rings, and layouts that follow their own width (container queries), so a
// shell inside a window or a narrow preview adapts as it would on a phone.
// Every colour is a --studio-* variable with the Oxide fallback, as in
// theme/studio.ts.
export const SHELL_CSS = `
.tux-focus:focus-visible{outline:2px solid var(--studio-accent,#e8743b);outline-offset:-2px}
.tux-item:hover:not([aria-current="page"]):not(:disabled){background:var(--studio-row-selected,#221d19);color:var(--studio-text,#ece6df)}
.tux-icon-btn:hover:not(:disabled){background:var(--studio-selected,#2b2520);color:var(--studio-text,#ece6df)}
.tux-scroll{scrollbar-width:thin;scrollbar-color:var(--studio-dashed,#3a342e) transparent}
.tux-status{container-type:inline-size;container-name:tuxstatus}
@container tuxstatus (max-width:560px){.tux-status-optional{display:none!important}}
.tux-grid-box{container-type:inline-size;container-name:tuxgrid}
.tux-grid > .tux-span{grid-column:span var(--tux-span,12)}
.tux-grid > .tux-row-span{grid-row:span var(--tux-row-span,1)}
@container tuxgrid (max-width:720px){.tux-grid > .tux-span{grid-column:1 / -1}.tux-grid > .tux-row-span{grid-row:auto}}
.tux-panel-head{container-type:inline-size;container-name:tuxpanelhead}
@container tuxpanelhead (max-width:480px){.tux-panel-row{flex-direction:column;align-items:stretch!important;gap:8px!important}.tux-panel-actions{justify-content:flex-start}}
.tux-tile:hover{background:var(--studio-card,#1a1714)!important}
.tux-action-card:hover:not(:disabled){background:var(--tux-card-hover)!important;box-shadow:inset 0 0 0 1px var(--studio-accent,#e8743b)}
.tux-action-arrow{display:inline-block;transition:transform .12s ease-out}
.tux-action-card:hover:not(:disabled) .tux-action-arrow{transform:translateX(3px)}
@media (prefers-reduced-motion:reduce){.tux-action-arrow{transition:none}}
.tux-topnav{scrollbar-width:none}
.tux-topnav::-webkit-scrollbar{display:none}
@keyframes tux-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){.tux-pulse{animation:none!important}}
`;

/**
 * ShellStyles writes SHELL_CSS. Every shell component renders it; React 19
 * hoists and keeps one copy (href + precedence), older React keeps one per
 * component, which is harmless.
 */
export const ShellStyles: React.FC = () =>
    React.createElement('style', { href: 'tux-shell', precedence: 'default' } as Record<string, unknown>, SHELL_CSS);

export default ShellStyles;
