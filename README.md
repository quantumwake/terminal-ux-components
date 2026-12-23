<div align="center">

<img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/logo.svg" alt="" width="88" height="88" />

# terminal-ux-components

**Terminal-style React components and a themeable console shell.**<br />
Tables, forms, menus, dialogs, split panes, floating windows and ten themes, for dense tools people keep open all day.

[![npm version](https://img.shields.io/npm/v/@quantumwake/terminal-ux-components?style=flat&logo=npm&color=e8743b)](https://www.npmjs.com/package/@quantumwake/terminal-ux-components)
[![npm downloads](https://img.shields.io/npm/dm/@quantumwake/terminal-ux-components?style=flat)](https://www.npmjs.com/package/@quantumwake/terminal-ux-components)
[![CI](https://img.shields.io/github/actions/workflow/status/quantumwake/terminal-ux-components/ci.yml?branch=main&style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/quantumwake/terminal-ux-components/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/quantumwake/terminal-ux-components/badges/coverage.json&style=flat)](https://github.com/quantumwake/terminal-ux-components/actions/workflows/ci.yml)
[![types](https://img.shields.io/npm/types/@quantumwake/terminal-ux-components?style=flat&logo=typescript&logoColor=white)](https://github.com/quantumwake/terminal-ux-components/blob/main/src/index.ts)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@quantumwake/terminal-ux-components?style=flat)](https://bundlephobia.com/package/@quantumwake/terminal-ux-components)
[![react peer](https://img.shields.io/npm/dependency-version/@quantumwake/terminal-ux-components/peer/react?style=flat&logo=react&logoColor=white)](#install)
[![license: MIT](https://img.shields.io/npm/l/@quantumwake/terminal-ux-components?style=flat)](https://github.com/quantumwake/terminal-ux-components/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/quantumwake/terminal-ux-components?logo=github&style=flat)](https://github.com/quantumwake/terminal-ux-components)
[![live examples](https://img.shields.io/badge/examples-live-e8743b?style=flat&logo=githubpages&logoColor=white)](https://quantumwake.github.io/terminal-ux-components/)

### [**Live examples →**](https://quantumwake.github.io/terminal-ux-components/) &nbsp;·&nbsp; [Components](#component-catalog) &nbsp;·&nbsp; [Setup](#styling-setup) &nbsp;·&nbsp; [Recipes](#recipes) &nbsp;·&nbsp; [For AI agents](#for-ai-coding-agents)

<img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/hero.png" alt="A console built with terminal-ux-components: top menu, side menu, stat tiles, a selectable and sortable table with paging, a settings form and a status bar, in the Graphite theme" width="100%" />

</div>

## Why

- **A whole console, not just widgets.** `AppShell` gives you the top bar, a
  collapsible side menu (a drawer on phones), the content area and a status
  bar. Fill it with `PageHeader`, `PanelGrid`, `ContentPanel`, `StatTile`,
  tables and floating `Window`s.
- **Ten themes, switched at run time.** Graphite, Oxide, Paper, Linen,
  Slate, Dusk, Tide, BBS, Phosphor and Red October (plus "follow the
  system"). Every component draws from CSS variables, so `ThemeSwitch`
  repaints everything at once, and every theme is tested against contrast
  floors.
- **Built for data.** A table with controlled server paging, selection
  that survives paging, sorting, keyboard navigation and a stacked layout
  on narrow screens; a transfer list for picking from thousands of rows;
  resizable split panes; meters; a show-once secret.
- **Accessible.** Keyboard first (one tab stop per table, arrow keys,
  Escape closes what opened last), visible focus rings, and states drawn as
  a dot *and* a word, never colour alone.
- **Typed.** Written in TypeScript; ESM and CJS builds with declarations;
  `sideEffects: false`.

## Contents

- [Install](#install)
- [Styling setup](#styling-setup)
- [Quick start](#quick-start)
- [Live examples](#live-examples)
- [Screenshots](#screenshots)
- [Component catalog](#component-catalog)
- [Recipes](#recipes)
- [For AI coding agents](#for-ai-coding-agents)
- [Development](#development) · [Contributing](#contributing) · [License](#license)

## Install

```bash
npm install @quantumwake/terminal-ux-components \
  react react-dom lucide-react @headlessui/react @heroicons/react
```

| Peer | Version | Needed for |
|---|---|---|
| `react`, `react-dom` | `>=17` declared; **18 or newer in practice** | Everything. Several components call `useId` (React 18), and `@headlessui/react` 2 needs React 18. Developed and tested on React 19. |
| `lucide-react` | `>=0.4` | Icons in checkboxes, tag fields, menus, tab views, dialogs and more. |
| `@headlessui/react` | `>=2` | `TerminalDialog`, `TerminalDialogConfirmation`, `TerminalDropdown`, `TerminalDataTable2`. |
| `@heroicons/react` | `>=2` | `TerminalDropdown`, `TerminalDialogConfirmation`. |
| `@codemirror/*` (state, view, commands, language, lint, search, lang-json, legacy-modes), `@lezer/highlight` | see `package.json` | Only the `/code-editor` entry (`CodeEditor`). Optional: the main entry never imports them. |

> **Install all three of `lucide-react`, `@headlessui/react` and
> `@heroicons/react`**, even though `package.json` marks them optional. The
> package ships as one bundle whose entry imports them at the top, so a
> bundler cannot resolve the package if any of them is missing, even when
> you only use components that do not need them.

The package is client-side React: in the Next.js App Router, import it from
files marked `'use client'`.

**The code editor** is a second entry,
`@quantumwake/terminal-ux-components/code-editor`, so a page that does not
edit code does not load CodeMirror. The CodeMirror packages are optional
peer dependencies: an app that does not use the code editor does not
install them. An app that uses `/code-editor` installs them itself:

```bash
npm install @codemirror/state @codemirror/view @codemirror/commands @codemirror/language @codemirror/lint @codemirror/search @codemirror/lang-json @codemirror/legacy-modes @lezer/highlight
```

As peers they are the app's own copies, so the app, this package and
`terminal-ux-dashboard-components` share one `@codemirror/state` (two
copies break CodeMirror's extension checks).

## Styling setup

There are two families of components, styled two different ways. Most
setup problems come from mixing them up.

| Family | Examples | Styled with | The host must provide |
|---|---|---|---|
| **Studio**: shell, layout, data and agent components | `AppShell`, `TopMenu`, `SideMenu`, `StatusBar`, `ContentPanel`, `PanelGrid`, `StatTile`, `PageHeader`, `ListRow`, `Window`, `ThemeSwitch`, `CommandSearch`, `ActionCard`, `EmptyState`, … | Inline styles reading `--studio-*` CSS variables (with built-in fallbacks) | `<ThemeProvider choice>` for themes. No Tailwind. |
| **Terminal\***: form controls, menus, dialogs, the classic table | `TerminalButton`, `TerminalInput`, `TerminalSelect`, `TerminalToggle`, `TerminalCheckbox`, `TerminalDialog`, `TerminalTable` (default look), `TerminalTabView`, … | Tailwind utility classes named `midnight-*` | Tailwind, configured as below, scanning the package's `dist`. |

A few Terminal\* components also have a `look="studio"` that needs no
Tailwind: `TerminalTable`, `TerminalPagedList`, `TerminalTabViewSection`
and `TerminalSplit`.

### 1. Themes (every app)

```tsx
import { ThemeProvider } from '@quantumwake/terminal-ux-components';

<ThemeProvider choice={{ storageKey: 'myapp.theme' }}>
  <App />
</ThemeProvider>
```

With `choice`, the provider writes every theme's CSS variables in a
`<style>` tag (`[data-theme="<id>"] { color-scheme: …; --studio-*: …; --m-*: … }`),
sets `data-theme` on `<html>`, and saves the choice to `localStorage` under
`storageKey` (default `tux.theme`; `null` saves nothing; storage errors are
caught). Without `choice` nothing is written and the Studio components draw
their fallback palette (Oxide).

Theme ids: `graphite` (default), `dark` (Oxide), `light` (Paper), `linen`,
`slate`, `dusk`, `tide`, `bbs`, `phosphor`, `october`, plus `system` when
`allowSystem` is set. The token tables are in the
[style guide](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/STYLE-GUIDE.md#themes).

No provider? Render `<ThemeStyles />` (or put the string from
`themeStylesheet()` into your CSS at build time) and set `data-theme` on
`<html>` yourself.

### 2. Tailwind (only for the Terminal\* components)

**Tailwind 3.** Add the package's build to `content` (otherwise Tailwind
never sees the class names and the components render unstyled), and map
the `midnight-*` colours to the `--m-*` variables the themes set:

```js
// tailwind.config.js
const themed = (name) => `color-mix(in srgb, var(--m-${name}) calc(<alpha-value> * 100%), transparent)`;
const THEMED = ['base', 'surface', 'elevated', 'raised', 'input', 'border', 'border-subtle', 'border-glow',
  'text-primary', 'text-secondary', 'text-body', 'text-muted', 'text-subdued', 'text-disabled', 'text-hint',
  'text-label', 'accent', 'accent-bright', 'accent-glow'];

export default {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './node_modules/@quantumwake/terminal-ux-components/dist/**/*.js',
  ],
  theme: {
    extend: {
      fontFamily: { 'ibm-plex': ['"IBM Plex Sans"', 'system-ui', 'sans-serif'], mono: ['"IBM Plex Mono"', 'monospace'] },
      colors: {
        midnight: {
          ...Object.fromEntries(THEMED.map((k) => [k, themed(k)])),
          // State colours are literal: the same in every theme.
          danger: '#ef4444', 'danger-bright': '#f87171',
          warning: '#f59e0b', 'warning-bright': '#fbbf24',
          success: '#10b981', 'success-bright': '#34d399',
          info: '#3b82f6', 'info-bright': '#60a5fa',
        },
      },
      boxShadow: {
        'midnight-glow': '0 0 20px rgba(96, 165, 250, 0.2)',
        'midnight-glow-sm': '0 0 10px rgba(96, 165, 250, 0.15)',
      },
    },
  },
};
```

Why `color-mix` and not a plain `'var(--m-accent)'`: the components use
opacity modifiers such as `bg-midnight-accent/50` and
`focus:ring-midnight-accent/50`. Tailwind 3 cannot add alpha to a bare
`var()` colour and silently emits nothing for those classes; `color-mix`
keeps them working (Chrome 111, Safari 16.2, Firefox 113 and newer). This
exact config drives the
[examples gallery](https://github.com/quantumwake/terminal-ux-components/blob/main/examples/tailwind.config.js).

**Tailwind 4.** Point `@source` at the package and declare the same
colours as theme variables; v4's opacity modifiers work with `var()`
directly:

```css
@import "tailwindcss";
@source "../node_modules/@quantumwake/terminal-ux-components/dist";

@theme inline {
  --color-midnight-base: var(--m-base);
  --color-midnight-surface: var(--m-surface);
  /* …one line for every name in THEMED above… */
  --color-midnight-danger: #ef4444;
  /* …and the other state colours… */
  --shadow-midnight-glow: 0 0 20px rgba(96, 165, 250, 0.2);
  --shadow-midnight-glow-sm: 0 0 10px rgba(96, 165, 250, 0.15);
  --font-ibm-plex: "IBM Plex Sans", system-ui, sans-serif;
}
```

### 3. Fonts

The components name **IBM Plex Sans** (interface text) and **IBM Plex Mono**
(ids, numbers, code), falling back to system fonts. Load them however you
like (Google Fonts, or `@fontsource/ibm-plex-sans` and
`@fontsource/ibm-plex-mono`), and set the page in Sans:

```css
body { font-family: 'IBM Plex Sans', system-ui, sans-serif; font-size: 14px; }
```

### 4. Your own Tailwind theme object (optional)

The Terminal\* components read their Tailwind class strings from
`useTheme()`, a built-in "midnight" theme object. Pass
`<ThemeProvider theme={myTheme}>` to replace parts of it; it is
shallow-merged over the default, so a missing top-level key falls back to
midnight. `theme` and `choice` can be used together.

## Quick start

A complete page: shell, theme switch, header, a stat and a table. Every
component here except `TerminalButton` renders without Tailwind.

```tsx
import { useState } from 'react';
import {
  ThemeProvider, AppShell, TopMenu, SideMenu, StatusBar, ThemeSwitch,
  PageHeader, PanelGrid, ContentPanel, StatTile, TerminalTable, TerminalButton,
} from '@quantumwake/terminal-ux-components';

type Node = { id: string; name: string; region: string; load: number };

const NODES: Node[] = [
  { id: 'n1', name: 'node-a', region: 'eu-west', load: 0.42 },
  { id: 'n2', name: 'node-b', region: 'us-east', load: 0.77 },
  { id: 'n3', name: 'node-c', region: 'ap-south', load: 0.18 },
];

export function App() {
  const [page, setPage] = useState('nodes');
  return (
    <ThemeProvider choice={{ storageKey: 'myapp.theme' }}>
      <AppShell
        height="100vh"
        top={<TopMenu brand={{ mark: 'Q', name: 'Console' }} trailing={<ThemeSwitch />} />}
        side={
          <SideMenu
            groups={[{ id: 'main', items: [
              { id: 'nodes', label: 'Nodes' },
              { id: 'settings', label: 'Settings' },
            ] }]}
            current={page}
            onSelect={setPage}
          />
        }
        status={<StatusBar connection={{ state: 'connected' }} version="v1.0.0" />}
      >
        <PageHeader
          title="Nodes"
          description="Every node in the cluster."
          actions={<TerminalButton variant="primary">Add node</TerminalButton>}
        />
        <PanelGrid padding="0 24px 24px">
          <StatTile label="Nodes" value={String(NODES.length)} />
          <ContentPanel span={12} title="All nodes" padding={0}>
            <TerminalTable<Node>
              look="studio"
              framed={false}
              columns={[
                { key: 'name', label: 'Name', mono: true },
                { key: 'region', label: 'Region' },
                { key: 'load', label: 'Load', align: 'right', render: (n) => `${Math.round(n.load * 100)}%` },
              ]}
              rows={NODES}
              rowKey={(n) => n.id}
            />
          </ContentPanel>
        </PanelGrid>
      </AppShell>
    </ThemeProvider>
  );
}
```

## Live examples

**[quantumwake.github.io/terminal-ux-components](https://quantumwake.github.io/terminal-ux-components/)**
runs every story in [`examples/`](https://github.com/quantumwake/terminal-ux-components/tree/main/examples)
live: pick one from the side menu, switch theme from the top bar, flip to
**Code** for its source (imports shown as you would write them in your
app), copy it, or open the example alone in its own tab. Links to one
example work (`#/showcase`, `#/forms/code`).

<img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/gallery.png" alt="The examples gallery: a side menu of examples, the transfer list example running in the preview, with Preview and Code tabs" width="100%" />

Run it locally:

```bash
npm ci
npm run examples          # Vite dev server, http://localhost:5173
npm run examples:build    # static site in examples/dist
npm run examples:preview  # serve that build
```

A new `examples/<name>/story.tsx` (default-exporting a React element or
component) appears in the gallery on its own; give it a title and a
sentence in [`examples/gallery/manifest.ts`](https://github.com/quantumwake/terminal-ux-components/blob/main/examples/gallery/manifest.ts).

## Screenshots

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/themes.png" alt="All ten themes side by side" /> **Ten themes**, each tile a `ThemeScope` | <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/console-light.png" alt="The console in the light Paper theme" /> **The console in Paper** (light) |
| <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/forms.png" alt="Form controls: inputs, selects, toggles, checkboxes, slider, meters, buttons, a secret and a file upload" /> **Form controls** | <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/dialog.png" alt="A delete confirmation dialog over the console in the Dusk theme" /> **Dialog** (Dusk) |
| <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/transfer-list.png" alt="The transfer list: a paged table of people on the left, the chosen people on the right" /> **`TerminalTransferList`** | <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/workbench.png" alt="Three split panes: sources, a tabbed log table, and an inspector" /> **`TerminalSplit` workbench** |
| <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/windows.png" alt="The shell with floating windows, a dashboard and a storage chart in the Tide theme" /> **Floating `Window`s** (Tide) | <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-components/main/docs/screenshots/phone.png" alt="The console on a phone: stat tiles stacked, table rows stacked" width="200" /> **On a phone**: the shell and table adapt to their own width |

## Component catalog

Everything is a named export of `@quantumwake/terminal-ux-components`.
Props are fully typed; deep notes are in
[docs/COMPONENTS.md](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/COMPONENTS.md)
and the shell components' props are summarised in the
[style guide](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/STYLE-GUIDE.md#components).
**TW** marks components that need the [Tailwind setup](#2-tailwind-only-for-the-terminal-components).

### Theme

| Export | Purpose |
|---|---|
| `ThemeProvider` | Provides the Tailwind theme object (`theme`) and, with `choice`, the named themes: writes the CSS, sets `data-theme`, saves the choice. |
| `ThemeSwitch` | The appearance menu: the current swatch (or label) and a menu of every theme; applies and saves on pick. |
| `ThemeScope` | Draws its children in one theme, whatever the page's (previews, a light pane on a dark page). |
| `ThemeStyles` | The `<style>` with every theme's variables, for use without the provider. |
| `useThemeChoice` | `{ themeId, resolved, themes, allowSystem, setThemeId }`, or `null` outside `<ThemeProvider choice>`. |
| `useTheme` | The Tailwind theme object the Terminal\* components read. |
| `THEMES`, `findTheme`, `DEFAULT_THEME_ID`, `DEFAULT_LIGHT_THEME_ID`, `SYSTEM_THEME_ID`, `DEFAULT_THEME_STORAGE_KEY` | The theme definitions and ids. |
| `studio`, `radius` | Tokens for your own inline styles: `studio.panel` is `var(--studio-panel, …)`; `radius(8)` follows `--studio-radius`. |
| `themeStylesheet`, `themeVars`, `midnightVars`, `studioThemeVars`, `studioDark`, `varName`, `defaultTheme` | Lower-level theme helpers (build-time CSS, variable names, the default palettes). |
| `useThemeChoiceState`, `readStoredTheme`, `writeStoredTheme`, `validChoice` | The theme-choice state, for hosts wiring their own provider. |

### Shell and layout

| Export | Purpose |
|---|---|
| `AppShell` (+ `useAppShell`) | The console frame: `top`, `side`, `status` and content; the side menu collapses to a rail and becomes a drawer below 760px of shell width. |
| `TopMenu` | Top bar: brand, organization switcher, sections, a trailing slot, a person chip. |
| `OrganizationSwitcher` | The organization chip and its menu (what `TopMenu` draws), alone; `pending` while a switch runs, `filterAt` for a find field. |
| `ToastProvider` (+ `useToast`) | A toast queue: a dot and a word per tone, polite or assertive live region, a time that stops under the pointer or focus, F8 to reach it. |
| `SideMenu` | Left navigation: groups, icons, badges, descriptions, collapsible groups. |
| `CommandSearch` (+ `matchesQuery`) | Search field for the side menu: filters local items, queries async sources, arrow keys and Enter. |
| `StatusBar` | Bottom line: connection state, organization, user, custom segments, theme, version. |
| `PageHeader` | A page's title, one sentence and its actions. |
| `PanelGrid` / `ContentPanel` | A 12-column responsive grid / a titled region with actions, toolbar and footer. |
| `StatTile` | One number on a dashboard, with unit, change and note. |
| `ActionCard` | A card that is one button: a choice, or something to open. |
| `ListRow` / `ListRows` | One item in a list of things to open / the stacked list. |
| `ListGroup` | A `ListRow` with the items that belong to it listed under it, behind a count button. `groupTree` / `flattenTree` build the tree from parent keys. |
| `EmptyState` | What would be here, and the one action. |
| `Window` / `WindowManager` (+ `useWindowManager`) | Floating, movable, resizable, minimisable tool windows over the content. |
| `clampRect`, `fitRect`, `openingRect`, `resizeRect`, `placeMenu` | Geometry helpers behind windows and menus. |
| `TerminalSplit` | Any number of resizable panes with keyboard-accessible dividers and collapsible panes. |
| `TerminalSidebar` **TW** | A resizable, collapsible aside (tab content beside main content). |
| `TerminalTabView` **TW** | A work area of closeable tabs, strip at the top or bottom. |
| `TerminalTabBar` / `TerminalTabButton` **TW** | A vertical icon tab bar / one tab button. |
| `TerminalContainer`, `TerminalSection`, `TerminalHeader`, `TerminalFooter` **TW** | Themed container, titled section, header and footer bars with left/right slots. |
| `AppHeader`, `SegmentedNav`, `Panel` | The large product header, segmented tabs, a titled board card. |
| `useFullscreen` | The Fullscreen API as a hook, for the page or one element. |
| `TerminalErrorBoundary` | Keeps a render error inside one region, with a reset. |

### Forms and inputs

| Export | Purpose |
|---|---|
| `TerminalButton` **TW** | Button: `primary`, `secondary`, `ghost`, `success`, `info`, `warning`, `danger`, `danger-quiet`; three sizes; an icon. |
| `TerminalInput` **TW** | Text input with variants, sizes and a leading icon. |
| `TerminalLabel` **TW** | Field label with `required` and a description. |
| `TerminalSelect` **TW** | Native `<select>`; options may be disabled, with a hint. |
| `TerminalDropdown` **TW** | Headless UI listbox. |
| `TerminalAutocomplete` **TW** | Type-ahead over local items or an async search. |
| `TerminalTagField` **TW** | Tags picked from a list, optionally custom. |
| `TerminalCheckbox` **TW** | Checkbox with tri-state and shift-click range support. |
| `TerminalToggle` **TW** | A settings row: label, description, the switch at the right edge. |
| `TerminalSlider` **TW** | Range slider with an editable value box and a unit. |
| `TerminalFileUpload` / `TerminalFileInput` **TW** | Drop zone / plain file picker. |
| `TerminalSecretReveal` **TW** | A show-once secret with copy and done. |
| `TerminalInfoButton` **TW** | An info icon with a tooltip. |
| `TerminalMeter` **TW** | A ratio as a bar, with threshold and caption. |
| `TerminalCursor` **TW** | A blinking terminal cursor. |
| `SchemaForm` (+ `compileSchema`, `validateSchemaValue`, `schemaInitialValue`, `toPointer`, `SchemaError`) | A form from a JSON Schema (the subset the Alethic API uses); problems at a JSON Pointer, from the schema or the server; refuses a schema it cannot show. |
| `CodeEditor` (from `/code-editor`, + `isCodeLanguage`, `placeProblem`, `jsonPointerRange`) | CodeMirror 6 in the theme's colours: CEL, Lua, JSON, plain text; read only; problems by offset, line and column, or JSON Pointer, listed under the text. |

### Data and tables

| Export | Purpose |
|---|---|
| `TerminalTable` | Inline table: controlled paging, selection, sorting, keyboard, loading and error. `look="studio"` needs no Tailwind; the default look is **TW**. |
| `TerminalTransferList` **TW** | Two-pane "available → chosen" picker over a paged table. |
| `TerminalPagedList` (+ `usePagedList`) | Server-paged list behind a search box, with "more" and a cap notice. |
| `TerminalDataTable2` **TW** | Modal result browser for `{ header, columns, data, count }` tables. |
| `TerminalTabViewSection` | Collapsible titled section; `look="studio"` needs no Tailwind. |
| `SelectableRowTable` | Grid-template table with one selected row. |
| `KeyValueList` | Label/value lines. |
| `FilterChips` | Filter pills with counts. |
| `ListPicker` | A search box over a card per item. |
| `StatusDot` | A state as a dot and a word. |
| `TextDiff` (+ `diffLines`, `splitLines`) | Two versions of a text, unified or side by side; a sign and a word per changed line; unchanged runs fold. |
| `FileTree` (+ `pathsToTreeItems`, `compareFiles`) | Files and folders as a WAI-ARIA tree on `groupTree`: arrows, Home, End, type-ahead, `*`. |

### Menus and dialogs

| Export | Purpose |
|---|---|
| `TerminalDialog` **TW** | Modal dialog (Headless UI): title, close, width as classes or a CSS length. |
| `TerminalDialogConfirmation` **TW** | A ready-made question: `acceptLabel` names the action, `acceptVariant="danger"` marks a removal. |
| `TerminalContextMenu` **TW** | A positioned menu with sub-items (controlled `isOpen` / `setIsOpen`, plus `menuRef`). |
| `TerminalHoverMenu` **TW** | A row of icon actions with sub-menus. |

### Agents, work and messaging

Purpose-built pieces for agent and collaboration consoles, all
Tailwind-free: `AgentBadge`, `PersonBadge`, `AgentStateDot`,
`AgentStateLabel`, `AgentStateStyles` (+ `AGENT_STATES`, `AGENT_STATE_CSS`,
`isAgentState`, `knownState`, `shownText`), `MachineCard`, `MemberRow`,
`PresenceList`, `Inspector`, `WorkInspector`, `WorkCard`, `SwimLanes`,
`MilestoneStrip`, `WorkflowList`, `GateList` (+ `gateKinds`), `Callout`,
`ChannelRail`, `ChannelRow`, `RailList`, `ThreadRow`, `PostItem`
(+ `postKinds`, `postKindColor`), `Composer` (+ `composerKinds`), `Notice`,
`ActionBox`, `initialsOf`. Each has a story in the
[gallery](https://quantumwake.github.io/terminal-ux-components/).

## Recipes

### A server-paged table with selection and sorting

```tsx
const [page, setPage] = useState(0);
const [pageSize, setPageSize] = useState(25);
const [sort, setSort] = useState<TerminalTableSort>({ key: 'name', direction: 'asc' });
const [selected, setSelected] = useState<Set<string>>(new Set());
const [data, setData] = useState<{ rows: Row[]; total: number }>({ rows: [], total: 0 });
const [loading, setLoading] = useState(false);

useEffect(() => {
  setLoading(true);
  fetchRows({ page, pageSize, sort }).then(setData).finally(() => setLoading(false));
}, [page, pageSize, sort]);

<TerminalTable<Row>
  look="studio"
  columns={[
    { key: 'name', label: 'Name', sortable: true },
    { key: 'size', label: 'Size', align: 'right', mono: true, sortable: true },
  ]}
  rows={data.rows}
  rowKey={(r) => r.id}
  loading={loading}
  page={page} pageSize={pageSize} total={data.total}
  onPageChange={setPage}
  pageSizeOptions={[25, 50, 100]} onPageSizeChange={setPageSize}
  sort={sort} onSortChange={setSort}
  selectedKeys={selected} onSelectionChange={setSelected}
/>
```

`page` is 0-based. Keep the same `selected` Set across pages and the
selection survives paging. Unknown total? Pass `hasMore` instead of
`total`. More in [docs/COMPONENTS.md](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/COMPONENTS.md#terminaltable).

### Confirm before a destructive action

```tsx
const [open, setOpen] = useState(false);

<TerminalButton variant="danger" disabled={!keys.length} onClick={() => setOpen(true)}>
  Delete {keys.length}
</TerminalButton>
<TerminalDialog isOpen={open} onClose={() => setOpen(false)} title={`Delete ${keys.length} rows?`} width="28rem">
  <p>This cannot be undone.</p>
  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
    <TerminalButton variant="secondary" onClick={() => setOpen(false)}>Cancel</TerminalButton>
    <TerminalButton variant="danger" onClick={() => deleteRows(keys).then(() => setOpen(false))}>Delete</TerminalButton>
  </div>
</TerminalDialog>
```

For a question before a change, with the action on the button and "Cancel" beside it:
`<TerminalDialogConfirmation isOpen={open} onClose={…} title="Remove the member" content="…" acceptLabel="Remove" acceptVariant="danger" onAccept={…} />`.

### A settings form

```tsx
<form style={{ display: 'grid', gap: 14 }}>
  <div>
    <TerminalLabel htmlFor="name" required>Name</TerminalLabel>
    <TerminalInput id="name" name="name" required value={name} onChange={(e) => setName(e.target.value)} />
  </div>
  <div>
    <TerminalLabel htmlFor="tier">Tier</TerminalLabel>
    <TerminalSelect id="tier" name="tier" value={tier} onChange={setTier} options={[
      { value: 'disk', label: 'Disk' },
      { value: 'archive', label: 'Archive', disabled: true, hint: 'coming soon' },
    ]} />
  </div>
  <TerminalToggle label="Replicate" description="Keep three copies." checked={replicate} onChange={setReplicate} />
  <TerminalButton type="submit">Save</TerminalButton>
</form>
```

`TerminalInput.onChange` gets the DOM event; `TerminalSelect.onChange` and
`TerminalToggle.onChange` get the value. `TerminalInput` and
`TerminalSelect` pass `id`, `name`, `required`, `aria-label`,
`aria-labelledby`, `aria-describedby` and `aria-invalid` to the native
element. A `TerminalButton` is `type="button"` unless you give
`type="submit"` (since 0.24.0).

### Resizable split panes

```tsx
const [sizes, setSizes] = useState([0.25, 0.75]);
const [sideOpen, setSideOpen] = useState(true);

<div style={{ height: '100vh', display: 'grid' }}>
  <TerminalSplit look="studio" sizes={sizes} onSizesChange={setSizes} collapsed={[!sideOpen, false]} minSize={200}>
    <nav style={{ flex: 1, minWidth: 0, overflow: 'auto' }}>…</nav>
    <main style={{ flex: 1, minWidth: 0, overflow: 'auto' }}>…</main>
  </TerminalSplit>
</div>
```

The split has no size of its own (a `display: grid` parent stretches it),
and each pane is a flex container (give its child `flex: 1`). A collapsed
pane stays mounted.

### Theme switching, saved to the user's account

```tsx
<ThemeProvider choice={{ storageKey: 'myapp.theme', allowSystem: true, defaultThemeId: user.theme, onChange: saveToAccount }}>
  <Settings />
</ThemeProvider>

function Settings() {
  const choice = useThemeChoice();          // null outside <ThemeProvider choice>
  return (
    <>
      <ThemeSwitch variant="label" />
      <p>Now drawing {choice?.resolved.label}</p>
      <TerminalButton onClick={() => choice?.setThemeId('linen')}>Use Linen</TerminalButton>
      {THEMES.map((t) => <ThemeScope key={t.id} themeId={t.id} style={{ padding: 12 }}>{t.label}</ThemeScope>)}
    </>
  );
}
```

Pass `themeId` (with `onChange`) instead of `defaultThemeId` to control the
choice entirely from your own state.

### Pick many rows from a large list

```tsx
<TerminalTransferList<Row>
  filterBar={<TerminalInput size="small" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" />}
  table={{ columns: [{ key: 'name', label: 'Name' }], rows, rowKey: (r) => r.id, page, pageSize: 25, total, onPageChange: setPage }}
  toItem={(r) => ({ label: r.name, meta: `${r.size} MiB` })}
  selectedKeys={selected} onSelectedKeysChange={setSelected}
  chosen={chosen} onChosenChange={setChosen}
/>
```

Add `onAddAllMatching` (sync or async) for an "add all matching" button.

### A floating tool window

```tsx
<WindowManager>
  <main>…page content…</main>
  {logOpen && (
    <Window id="log" title="Event tail" defaultRect={{ x: 24, y: 24, width: 520, height: '40%' }} onClose={() => setLogOpen(false)}>
      <pre>…</pre>
    </Window>
  )}
</WindowManager>
```

Windows move by the title bar, resize from any edge, minimise to a dock,
maximise, and close on Escape. Put the `WindowManager` inside `AppShell`'s
content so windows float over the page, not the menus.

## For AI coding agents

Terse rules for generating correct code with this package.

- **Import** every component, hook, type and token from the package root:
  `import { TerminalTable, studio } from '@quantumwake/terminal-ux-components'`.
  The one subpath is `@quantumwake/terminal-ux-components/code-editor`
  (`CodeEditor` and its helpers); it needs the CodeMirror optional peers
  installed (`@codemirror/*`, `@lezer/highlight`, see Install). There are no default exports. Types:
  `import type { TerminalTableColumn } from '@quantumwake/terminal-ux-components'`.
- **Peers**: install `react` and `react-dom` (18+), `lucide-react`,
  `@headlessui/react`, `@heroicons/react`; the bundle entry imports all of
  them. Client-only: in the Next.js App Router, use from `'use client'`
  files.
- **Provider**: wrap the app once in
  `<ThemeProvider choice={{ storageKey: '<app>.theme' }}>`. `ThemeSwitch`
  and `useThemeChoice()` need `choice`; `ThemeScope` needs the theme
  stylesheet on the page. Components render without a provider, in
  fallback colours.
- **Two styling systems**: components not prefixed `Terminal` (shell,
  layout, data, agent) use inline styles and `--studio-*` variables; do not
  add Tailwind classes to restyle them, use their props. `Terminal*`
  components need the host's Tailwind with `midnight-*` mapped to `--m-*`
  and the package's `dist` in `content`
  ([setup](#2-tailwind-only-for-the-terminal-components)). In new screens
  prefer `look="studio"` on `TerminalTable`, `TerminalPagedList`,
  `TerminalTabViewSection` and `TerminalSplit`.
- **Colours in your own markup**: tokens, never hex:
  `style={{ background: studio.panel, color: studio.textMuted, borderRadius: radius(8) }}`.
- **Controlled props** (the component never changes them; update them from
  the callback):
  - `TerminalTable`: `page` + `onPageChange` (0-based), `pageSize` +
    `onPageSizeChange`, `selectedKeys` + `onSelectionChange` (a
    `Set<string>`), `sort` + `onSortChange`. Omit a pair to turn that
    feature off.
  - `TerminalTransferList`: `selectedKeys` + `onSelectedKeysChange`,
    `chosen` + `onChosenChange`; `table.rowKey` must return a `string`.
  - `TerminalDialog`: `isOpen` + `onClose` (required).
  - `TerminalSplit`: `sizes` + `onSizesChange` (fractions summing to 1),
    or uncontrolled `defaultSizes`.
  - `SideMenu` `current` + `onSelect`; `TopMenu` `current` + `onNavigate`;
    `TerminalTabView` `activeTab` + `onTabSelect`; `AppShell`
    `sideCollapsed` + `onSideCollapsedChange` (or `defaultSideCollapsed`);
    `Window` `rect` + `onRectChange` (or `defaultRect`);
    `TerminalTabViewSection` `collapsed` + `onToggle` (or
    `defaultCollapsed`).
  - `SchemaForm`: `value` + `onChange(value)`; `onSubmit(value)` only
    when the value has no problem. `CodeEditor`: `value` + `onChange(text)`.
    `FileTree`: `selected` + `onSelect(id, item)`, `expanded` +
    `onExpandedChange` (or `defaultExpanded`). `TextDiff`: `view` +
    `onViewChange`.
- **Buttons in forms**: `TerminalButton` is `type="button"` by default;
  give `type="submit"` to the button that sends the form (`form={id}` from
  outside it).
- **Callback shapes**: `TerminalInput.onChange(event)`;
  `TerminalSelect.onChange(value)`; `TerminalToggle.onChange(checked)`;
  `TerminalCheckbox.onChange({ target: { checked } })`;
  `TerminalSlider.onChange(number)`; `TerminalTagField.onTagsChange(tags)`.
- **Pitfalls**: `TerminalSplit` has no intrinsic size and its panes are
  flex containers; `TerminalTabViewSection.items` is a `Record`, not an
  array; `TerminalDialogConfirmation`'s buttons say Discard / Confirm until
  you give `acceptLabel`; `useToast()` throws outside a `ToastProvider`;
  `CodeEditor` throws a `RangeError` for a language it does not know (check
  with `isCodeLanguage`); `StatTile`, `ContentPanel` and `ActionCard` take `span` (of 12)
  and belong inside `PanelGrid`; `AppShell` needs a height
  (`height="100vh"` at the page root).
- **API docs**: the types in `dist/index.d.ts` are the source of truth.
  [docs/COMPONENTS.md](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/COMPONENTS.md)
  (shipped in the package) covers the table, transfer list, split,
  sections, meter, fullscreen and dialogs;
  [docs/STYLE-GUIDE.md](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/STYLE-GUIDE.md)
  (also shipped) covers tokens, themes, layout and the shell components'
  props; [`examples/*/story.tsx`](https://github.com/quantumwake/terminal-ux-components/tree/main/examples)
  is working code for every component.

## Development

```bash
npm ci
npm run build             # tsup → dist/ (ESM + CJS + .d.ts)
npm run dev               # tsup --watch
npm run lint              # tsc --noEmit
npm test                  # vitest run
npm run coverage          # vitest run --coverage (text + coverage/coverage-summary.json)
npm run examples          # the examples gallery (Vite dev server)
npm run examples:build    # the gallery as a static site, examples/dist
```

Screenshots of a story in every theme (Playwright driving a local Chrome;
`CHROME_PATH` overrides the macOS default):

```bash
node scripts/story-shots.mjs --story examples/showcase/story.tsx --out /tmp/shots --tailwind
node scripts/story-shots.mjs --story examples/showcase/story.tsx --out /tmp/shots --tailwind \
  --themes graphite,light --widths 1440x840 --click 'button:has-text("Delete")' --suffix dialog
```

The screenshots in `docs/screenshots/` are made this way. CI runs lint,
tests, the build and `npm pack --dry-run` on every push and pull request;
on `main` it also publishes the coverage badge and deploys the gallery to
GitHub Pages. Releases go to npm from a GitHub Release (`make version`).

## Contributing

Issues and pull requests are welcome at
[github.com/quantumwake/terminal-ux-components](https://github.com/quantumwake/terminal-ux-components).
The [style guide](https://github.com/quantumwake/terminal-ux-components/blob/main/docs/STYLE-GUIDE.md)
is the design contract: colours are tokens with a value in every theme,
corners go through `radius()`, states are a dot and a word, and a missing
capability is a new prop here rather than an override in an app. Add a
story under `examples/` for anything visual and a test beside the
component; `npm run lint && npm test && npm run build` must pass.

## License

[MIT](https://github.com/quantumwake/terminal-ux-components/blob/main/LICENSE) © QuantumWake
