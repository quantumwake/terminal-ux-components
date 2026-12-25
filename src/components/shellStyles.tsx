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
.tux-table-box{container-type:inline-size;container-name:tuxtable}
.tux-stack-sort{display:none}
@container tuxtable (max-width:600px){
.tux-stack-sort{display:block}
.tux-stack thead{display:none}
.tux-stack,.tux-stack tbody,.tux-stack tr,.tux-stack td{display:block;width:auto!important}
.tux-stack tr{padding:12px 14px}
.tux-stack td{padding:2px 0!important;max-width:none!important;overflow:visible!important;text-align:left!important;white-space:normal!important}
.tux-stack td:first-child{padding-bottom:8px!important}
.tux-stack td[data-label]:not(:first-child){display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px}
.tux-stack td[data-label]:not(:first-child)::before{content:attr(data-label);flex:none;color:var(--studio-text-faint,#a39a90);font-family:"IBM Plex Sans",sans-serif;font-size:12px}
.tux-stack td[data-label=""]{justify-content:flex-end}
.tux-stack tr.tux-xdetails{padding-top:0}
.tux-stack tr.tux-xdetails td{padding:0!important}
.tux-stack .tux-xwrap{width:auto!important;position:static!important}
.tux-stack td > .tux-xcell{justify-content:flex-start!important}
.tux-stack tr[data-depth]{padding-left:calc(14px + var(--tux-depth,0) * 16px);background-image:linear-gradient(var(--studio-line,#3a342e),var(--studio-line,#3a342e))!important;background-size:2px calc(100% - 24px)!important;background-repeat:no-repeat!important;background-position:calc(var(--tux-depth,0) * 16px) 12px!important}
.tux-stack .tux-gcell{padding-left:0!important}
.tux-stack .tux-gcell-rule{display:none}
}
@media (max-width:640px){.tux-group-noun{display:none}}
.tux-tree-row:hover:not([aria-selected="true"]){background:var(--studio-row-selected,#221d19);color:var(--studio-text,#ece6df)}
.tux-row-click{cursor:pointer}
.tux-row-click:hover{background:var(--studio-row-selected,#221d19)}
.tux-list-row{transition:background-color .12s ease-out,box-shadow .12s ease-out}
.tux-list-row-click:hover:not(:disabled){background:var(--studio-selected,#2b2520)!important;box-shadow:inset 0 0 0 1px var(--studio-dashed,#3a342e)!important}
.tux-list-row-click[aria-current="true"]:hover{box-shadow:inset 3px 0 0 var(--studio-accent,#e8743b),inset 0 0 0 1px var(--studio-dashed,#3a342e)!important}
@media (prefers-reduced-motion:reduce){.tux-list-row{transition:none}}
.tux-chevron{transition:transform .15s ease-out}
@media (prefers-reduced-motion:reduce){.tux-chevron{transition:none}}
.tux-xrow:has(> .tux-xrow-head:hover){box-shadow:inset 0 0 0 1px var(--studio-dashed,#3a342e)!important}
.tux-xrow:not(.tux-xrow-open):has(> .tux-xrow-head:hover){background:var(--studio-selected,#2b2520)!important}
.tux-xrow-sub-open{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3}
.tux-page-head{container-type:inline-size;container-name:tuxpagehead}
@container tuxpagehead (max-width:560px){.tux-page-row{flex-direction:column;align-items:stretch!important}.tux-page-actions{justify-content:flex-start!important}}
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
