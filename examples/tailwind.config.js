// The Tailwind setup a host app needs for the Terminal* components, used
// as-is by the examples gallery. Copy it into your app and change `content`
// to point at the package's build:
//
//   content: ['./src/**/*.{js,ts,jsx,tsx}', './node_modules/@quantumwake/terminal-ux-components/dist/**/*.js']
//
// midnight-* are mapped to the --m-* variables that <ThemeProvider choice>
// (or <ThemeStyles />) writes for the chosen theme, so these components
// follow the theme switch. color-mix() keeps Tailwind's opacity modifiers
// (bg-midnight-accent/50) working: a bare 'var(--m-accent)' would make
// Tailwind 3 drop every /NN class it is used with.

const themed = (name) => `color-mix(in srgb, var(--m-${name}) calc(<alpha-value> * 100%), transparent)`;

const THEMED = [
    'base', 'surface', 'elevated', 'raised', 'input',
    'border', 'border-subtle', 'border-glow',
    'text-primary', 'text-secondary', 'text-body', 'text-muted', 'text-subdued', 'text-disabled', 'text-hint', 'text-label',
    'accent', 'accent-bright', 'accent-glow',
];

/** @type {import('tailwindcss').Config} */
export default {
    content: {
        relative: true,
        files: ['../src/**/*.{ts,tsx}', './*/story.tsx', './gallery/**/*.{ts,tsx}', './*.html'],
    },
    theme: {
        extend: {
            fontFamily: {
                'ibm-plex': ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
                mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
            },
            colors: {
                midnight: {
                    ...Object.fromEntries(THEMED.map((k) => [k, themed(k)])),
                    // State colours are the same in every theme; they are not --m-* variables.
                    danger: '#ef4444',
                    'danger-bright': '#f87171',
                    warning: '#f59e0b',
                    'warning-bright': '#fbbf24',
                    success: '#10b981',
                    'success-bright': '#34d399',
                    info: '#3b82f6',
                    'info-bright': '#60a5fa',
                },
            },
            boxShadow: {
                'midnight-glow': '0 0 20px rgba(96, 165, 250, 0.2)',
                'midnight-glow-sm': '0 0 10px rgba(96, 165, 250, 0.15)',
            },
        },
    },
};
