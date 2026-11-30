// The chosen theme: which one, where it is saved, and applying it.
//
// useThemeChoiceState is the one implementation; ThemeProvider's `choice`
// runs it once for the app and shares it through context, and ThemeSwitch
// runs its own copy only when it is used without that provider.

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { DEFAULT_LIGHT_THEME_ID, DEFAULT_THEME_ID, SYSTEM_THEME_ID, THEMES, findTheme } from './themes';
import type { ThemeDefinition } from './themes';

/** Where the choice is saved when the host names no key of its own. */
export const DEFAULT_THEME_STORAGE_KEY = 'tux.theme';

export interface ThemeChoiceOptions {
    /** The themes offered. Default THEMES. */
    themes?: readonly ThemeDefinition[];
    /** Controlled choice: the host owns it and updates it from onChange. */
    themeId?: string;
    /** First choice when nothing is saved. Default graphite. */
    defaultThemeId?: string;
    /** Called with every choice made (to save it to an account, say). */
    onChange?: (id: string) => void;
    /** localStorage key; null saves nothing. Default 'tux.theme'. */
    storageKey?: string | null;
    /** Offer 'system', which follows the OS's light/dark preference. Default false. */
    allowSystem?: boolean;
    /** 'root' sets data-theme on <html>; 'none' leaves applying it to the host. Default 'root'. */
    target?: 'root' | 'none';
}

export interface ThemeChoice {
    /** What was chosen: a theme id, or 'system'. */
    themeId: string;
    /** The theme drawn now: 'system' resolved against the OS preference. */
    resolved: ThemeDefinition;
    themes: readonly ThemeDefinition[];
    allowSystem: boolean;
    setThemeId: (id: string) => void;
}

export const ThemeChoiceContext = createContext<ThemeChoice | null>(null);

/** useThemeChoice is the app's theme choice, or null outside a choice-enabled ThemeProvider. */
export const useThemeChoice = (): ThemeChoice | null => useContext(ThemeChoiceContext);

// The effect hook that runs before paint in a browser and quietly on a server.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** readStoredTheme is the saved choice, or '' when there is none or storage is closed (a private window). */
export function readStoredTheme(key: string | null | undefined): string {
    if (!key) return '';
    try {
        return window.localStorage.getItem(key) || '';
    } catch {
        return '';
    }
}

/** writeStoredTheme saves a choice; a closed storage is not an error, the choice still applies. */
export function writeStoredTheme(key: string | null | undefined, id: string): void {
    if (!key) return;
    try {
        window.localStorage.setItem(key, id);
    } catch {
        /* private window: the choice applies but is not saved */
    }
}

function prefersLight(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-color-scheme: light)').matches;
}

/** usePrefersLight follows the OS's light/dark preference. */
function usePrefersLight(enabled: boolean): boolean {
    const [light, setLight] = useState(() => enabled && prefersLight());
    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
        const query = window.matchMedia('(prefers-color-scheme: light)');
        const update = () => setLight(query.matches);
        update();
        query.addEventListener?.('change', update);
        return () => query.removeEventListener?.('change', update);
    }, [enabled]);
    return light;
}

/**
 * validChoice is the id itself when it names an offered theme (or 'system'
 * when allowed), else the fallback. An unknown saved value, from an older
 * build or another app, never leaves the page unthemed.
 */
export function validChoice(id: string | undefined, themes: readonly ThemeDefinition[], allowSystem: boolean, fallback: string): string {
    if (id && allowSystem && id === SYSTEM_THEME_ID) return id;
    if (id && findTheme(id, themes)) return id;
    return fallback;
}

/** useThemeChoiceState holds, saves and applies the theme choice. */
export function useThemeChoiceState(options: ThemeChoiceOptions = {}): ThemeChoice {
    const themes = options.themes ?? THEMES;
    const allowSystem = options.allowSystem ?? false;
    const storageKey = options.storageKey === undefined ? DEFAULT_THEME_STORAGE_KEY : options.storageKey;
    const fallback = validChoice(options.defaultThemeId, themes, allowSystem, findTheme(DEFAULT_THEME_ID, themes) ? DEFAULT_THEME_ID : themes[0].id);

    const [own, setOwn] = useState(() => validChoice(readStoredTheme(storageKey), themes, allowSystem, fallback));
    const themeId = options.themeId !== undefined ? validChoice(options.themeId, themes, allowSystem, fallback) : own;
    const light = usePrefersLight(allowSystem && themeId === SYSTEM_THEME_ID);

    const resolved = useMemo(() => {
        if (themeId !== SYSTEM_THEME_ID) return findTheme(themeId, themes) ?? themes[0];
        const pick = light ? DEFAULT_LIGHT_THEME_ID : DEFAULT_THEME_ID;
        return findTheme(pick, themes) ?? themes[0];
    }, [themeId, themes, light]);

    const { onChange } = options;
    const setThemeId = useCallback(
        (id: string) => {
            const next = validChoice(id, themes, allowSystem, fallback);
            writeStoredTheme(storageKey, next);
            setOwn(next);
            onChange?.(next);
        },
        [themes, allowSystem, fallback, storageKey, onChange],
    );

    const target = options.target ?? 'root';
    useIsoLayoutEffect(() => {
        if (target !== 'root' || typeof document === 'undefined') return;
        // 'system' is set as itself: the stylesheet resolves it in CSS, so a
        // change of OS preference repaints even before React hears of it.
        document.documentElement.setAttribute('data-theme', themeId);
        document.documentElement.style.colorScheme = resolved.scheme;
    }, [target, themeId, resolved.scheme]);

    return useMemo(() => ({ themeId, resolved, themes, allowSystem, setThemeId }), [themeId, resolved, themes, allowSystem, setThemeId]);
}
