import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { defaultTheme } from './defaultTheme';
import { ThemeChoiceContext, useThemeChoiceState } from './themeChoice';
import type { ThemeChoiceOptions } from './themeChoice';
import { themeStylesheet } from './themes';
import type { ThemeDefinition } from './themes';

// Theme is intentionally loosely typed: it mirrors the consuming app's rich
// theme object (bg, text, border, hover, icon, font, button.*, input,
// default.text.*, hoverMenu.*, effects.*, ...). The package owns the plumbing
// (context + hook) and ships a complete MIDNIGHT default; the host app supplies
// a concrete theme to override it.
export type Theme = Record<string, any>;

// The context default is the full midnight theme — NOT {} — so a component
// rendered without a <ThemeProvider> still resolves every `theme.*` path it
// reads (no crashes) and looks like midnight. See docs/THEME_AND_COMPONENT_AUDIT.md.
const ThemeContext = createContext<Theme>(defaultTheme);

export interface ThemeProviderProps {
    /** The Tailwind class theme the midnight components read. Default: midnight. */
    theme?: Theme;
    /**
     * Turns on the named themes (docs/STYLE-GUIDE.md): the provider holds the
     * choice, saves it, sets data-theme on <html> and writes the themes'
     * CSS variables. `true` takes every default. Omitted, the provider
     * behaves exactly as before: no attribute, no stylesheet.
     */
    choice?: boolean | ThemeChoiceOptions;
    /** With `choice`, whether to write the themes' stylesheet. Default true; false when the host ships the CSS itself. */
    themeStyles?: boolean;
    children: ReactNode;
}

/**
 * ThemeStyles writes the CSS variables for every theme, keyed by
 * [data-theme="<id>"]. ThemeProvider renders it when `choice` is on; render
 * it yourself to theme a page without the provider (or a static preview).
 */
export const ThemeStyles: React.FC<{ themes?: readonly ThemeDefinition[] }> = ({ themes }) => {
    const css = useMemo(() => themeStylesheet({ themes }), [themes]);
    return <style data-tux-themes="" dangerouslySetInnerHTML={{ __html: css }} />;
};

// ChoiceLayer exists only when `choice` is on, so a provider without it runs
// none of the choice hooks and touches nothing outside its subtree.
const ChoiceLayer: React.FC<{ options: ThemeChoiceOptions; styles: boolean; children: ReactNode }> = ({ options, styles, children }) => {
    const choice = useThemeChoiceState(options);
    return (
        <ThemeChoiceContext.Provider value={choice}>
            {styles ? <ThemeStyles themes={choice.themes} /> : null}
            {children}
        </ThemeChoiceContext.Provider>
    );
};

/**
 * ThemeProvider makes a theme object available to all terminal-ux components
 * via useTheme(). Wrap your app once:
 *
 *   <ThemeProvider theme={useStore(s => s.getCurrentTheme())}>...</ThemeProvider>
 *
 * The provided theme is shallow-merged over the midnight default, so a host that
 * omits a top-level key still falls back to midnight for it.
 *
 * Add `choice` for the named themes and a ThemeSwitch anywhere below:
 *
 *   <ThemeProvider choice={{ storageKey: 'myapp.theme' }}>...</ThemeProvider>
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({ theme, choice, themeStyles = true, children }) => {
    const value = <ThemeContext.Provider value={{ ...defaultTheme, ...(theme || {}) }}>{children}</ThemeContext.Provider>;
    if (!choice) return value;
    const options = choice === true ? {} : choice;
    return (
        <ChoiceLayer options={options} styles={themeStyles}>
            {value}
        </ChoiceLayer>
    );
};

/**
 * useTheme returns the active theme — the nearest ThemeProvider's value, or the
 * midnight default when there is no provider.
 */
export const useTheme = (): Theme => useContext(ThemeContext);
