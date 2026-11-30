import React from 'react';
import { studio } from '../theme/studio';

// ThemeScope draws its children in one theme, whatever the page's: a
// preview in the Appearance settings, a side-by-side of every theme, a
// window that keeps a light terminal on a dark page. It sets data-theme on
// its own box, so the themes' stylesheet (ThemeStyles, or a ThemeProvider
// with `choice`) must be on the page.

export interface ThemeScopeProps {
    themeId: string;
    children?: React.ReactNode;
    /** Paint the theme's ground and text on the box. Default true. */
    paint?: boolean;
    className?: string;
    style?: React.CSSProperties;
}

export const ThemeScope: React.FC<ThemeScopeProps> = ({ themeId, children, paint = true, className, style }) => (
    <div data-theme={themeId} className={className} style={paint ? { background: studio.ground, color: studio.text, fontFamily: studio.font, ...style } : style}>
        {children}
    </div>
);

export default ThemeScope;
