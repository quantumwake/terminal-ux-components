# Style guide

One look for every console we ship: the user console and website, the
operator console, the agent studio, and the messaging UI. They share this
library's tokens, themes and shell components, so a screen built in one
app looks like it belongs in the others, and a theme chosen in one is the
same theme in all of them.

**The rule:** when an app needs a UI capability this library does not
have, it is added here (a new prop, a new component, a version), never
hand-rolled in the app.

A worked example. An operator console needs a dashboard with a side menu,
a status bar showing the connection, and a log tail that floats over the
page. With this library that is:

```tsx
<ThemeProvider choice={{ storageKey: 'console.theme' }}>
  <AppShell
    height="100vh"
    top={<TopMenu brand={{ mark: 'Q', name: 'Console' }} trailing={<ThemeSwitch />} />}
    side={<SideMenu groups={groups} current={page} onSelect={setPage} />}
    status={<StatusBar connection={{ state: 'connected' }} user="ada" version="v1.4.0" />}
  >
    <WindowManager>
      <PanelGrid>
        <ContentPanel span={8} title="Nodes">…</ContentPanel>
        <ContentPanel span={4} title="Storage by tier">…</ContentPanel>
      </PanelGrid>
      <Window id="log" title="Event tail" onClose={closeLog}>…</Window>
    </WindowManager>
  </AppShell>
</ThemeProvider>
```

The user picks Dusk from the theme switch; `data-theme="dusk"` lands on
`<html>`, every `--studio-*` and `--m-*` variable changes, and every
component (new and old) repaints. Nothing in the app names a colour.

## How it fits together

C0, in one picture: apps draw with the library's components; the
components draw with CSS variables; a theme is a set of values for those
variables.

```mermaid
flowchart LR
  App["An app's screens"] --> Comp["Library components"]
  Comp --> Vars["CSS variables --studio-* and --m-*"]
  Theme["Chosen theme"] --> Vars
```

C1, the context: each app depends on the published package, and the user's
choice lives in their browser (and, if the app wants, their account).

```mermaid
flowchart LR
  User(("Person")) -->|picks a theme| App["Any console"]
  App -->|npm| Lib["@quantumwake/terminal-ux-components"]
  App -->|saves choice| Store[("localStorage, or the app's account API")]
```

C2, containers inside the library:

```mermaid
flowchart TB
  subgraph Library
    Tokens["theme/studio.ts: tokens and fallbacks"]
    Themes["theme/themes.ts: THEMES, themeStylesheet"]
    Choice["theme/themeChoice.ts and ThemeProvider choice"]
    Shell["AppShell, TopMenu, SideMenu, StatusBar, ContentPanel, PanelGrid, Window, ThemeSwitch"]
    Older["Terminal* components: Tailwind midnight classes"]
  end
  Themes --> Tokens
  Choice --> Themes
  Shell --> Tokens
  Shell --> Choice
  Older -->|host Tailwind maps midnight-* to --m-*| Themes
```

C3, the theme choice at run time:

```mermaid
sequenceDiagram
  participant P as Person
  participant S as ThemeSwitch
  participant C as ThemeProvider choice
  participant D as document
  P->>S: picks "Linen"
  S->>C: setThemeId('linen')
  C->>C: localStorage.setItem(key, 'linen') (try/catch)
  C->>D: html[data-theme=linen], color-scheme: light
  D-->>P: every var(--studio-*) / var(--m-*) resolves to Linen
  S->>S: onChange('linen') — the host may also save it to the account
```

C4, the code: `src/theme/themes.ts` (the values), `src/theme/themeChoice.ts`
(the state), `src/theme/ThemeProvider.tsx` (the wiring), and one file per
component in `src/components/`.

## Principles

1. **A terminal, a workbench.** These are tools people keep open all day.
   Dense, quiet, monospace for anything a machine said (ids, sizes,
   timestamps, logs), sans for anything a person reads. No decoration that
   does not carry information.
2. **Boundaries come from the background ladder, not from borders.** Each
   region sits one step up from what it is on: `ground` → `panel` → `card`
   (→ `selected` for what is picked). A hairline (`line`, `rule`) is for a
   list's row separators and for something floating; never a box round
   every box.
3. **Mutations happen in dialogs.** A page shows state. Creating, editing,
   deleting or anything that needs a decision opens a dialog
   (`TerminalDialog`, `TerminalDialogConfirmation`) with the consequence
   written out. Windows (`Window`) are for tools beside the work (a log
   tail, an inspector), not for decisions; they are not modal.
4. **Keyboard first.** Every control is reachable by Tab and has a visible
   focus ring (`tux-focus`: 2px accent). Lists move with the arrow keys,
   Home and End. Escape closes whatever opened last (menu, drawer, window,
   dialog). Nothing works only on hover.
5. **Colour is never the only signal.** A state is a dot *and* a word. A
   chart series is a colour *and* a label. Text keeps text colours; a
   coloured mark beside it carries identity.
6. **One token, every theme.** Components name roles (`studio.panel`,
   `studio.danger`), never hex. A colour a component needs and the tokens
   lack is a new token here, with a value in every theme.

## Themes

Ten themes. The ids are the ones apps already store, so a saved choice
carries over; Graphite is what an app draws when nothing is saved.

| id | Label | Scheme | Character | Where its palette comes from |
|---|---|---|---|---|
| `graphite` | Graphite | dark | The softer dark; **the default** | Studio's Graphite, verbatim |
| `dark` | Oxide | dark | The original warm dark | The library's own fallbacks |
| `light` | Paper | light | Daylight | Studio's light palette, verbatim |
| `linen` | Linen | light | Cream paper, ink blue | Classic's Linen (see note) |
| `slate` | Slate | dark | Clean professional, steel accent | Classic, derived |
| `dusk` | Dusk | dark | Indigo and violet | Classic, derived |
| `tide` | Tide | dark | Deep sea, aqua | Classic, derived |
| `bbs` | BBS | dark | Amber on black | Classic, derived |
| `phosphor` | Phosphor | dark | Green glass terminal | Classic, derived |
| `october` | Red October | dark | Cold red on black | Classic, derived |

Plus `system`, offered when `allowSystem` is set: it follows the device,
Graphite in dark and Paper in light, and is resolved in CSS alone
(`@media (prefers-color-scheme: light)`), so it is right before any script
runs.

**Adopting without a visual change.** Graphite, Oxide and Paper are the
Studio palettes as drawn today, value for value, and the `--m-*` palettes
of every theme are Classic's values. Linen is the one deliberate
difference: Studio drew Linen with Paper's colours as a stopgap; the
library's Linen is its own cream-and-ink palette, matching Classic. An app
that wants the old Studio Linen can pass its own `themes` list.

**Deriving a Studio palette from a Classic one** (Slate, Dusk, Tide, BBS,
Phosphor, Red October). The values in `themes.ts` were computed once by
this rule and written out:

- `ground` = base; `header` = 70% base→surface; `panel` = surface;
  `card` = 60% surface→elevated; `selected`/`segment` = 60% elevated→raised;
  `line` = border; `dashed` = border-subtle
- `text` = text-primary; `textBody` = text-secondary; `textMuted` =
  text-body; `textFaint` = text-muted, lightened until 4.5:1 on `card`;
  `textQuiet` = text-subdued, lightened until 3.6:1; `textDim` = text-disabled
- Then (0.24.0) `textQuiet` and `textFaint` are moved in HSL lightness
  (hue and saturation kept; lighter in a dark theme, darker in a light
  one) by the smallest step (0.1%) that gives 4.5:1 on every surface that
  carries text: `ground`, `header`, `panel`, `card`, `selected`,
  `segment`, `rowSelected`, `inspector`, `track`, `paneFocus`,
  `activeSurface` and `waitingSurface`. Where they differ, `textFaint` is
  then moved on until it is at least 1.1 times `textQuiet`'s contrast on
  `card`, so the ladder stays visible: `text` > `textMuted` > `textFaint`
  ≥ `textQuiet` > `textDim`. `codeComment` follows `textFaint`.
- `accent` = accent; `link` = accent-bright; `notice` = accent-glow;
  `ink` = base; `accentLine` = 40% base→accent
- `splitter` = border-subtle, lightened until 3:1 on `selected`

**Code and diff colours** (0.24.0, every theme). Each code colour starts
from a seed and is moved toward white (dark themes) or black (light
themes) in 2% steps until it is at least 4.5:1 on `ground`, `panel` and
`card`:

- `codeKeyword` from `link`; `codeString` from `series[2]` (aqua);
  `codeNumber` from `series[3]` (yellow); `codeName` (functions,
  properties) from `series[0]` (blue); `codeComment` = `textFaint`
- `diffAdded` = `card` mixed with `success`, `diffRemoved` = `card` mixed
  with `danger`: the largest share up to 20% (14% in light themes) at which
  `text` is at least 7:1, `textFaint` 4.5:1, and the state colour (the +
  and − marks) 3:1 on the result

They are optional in `StudioPalette`, so a palette written before 0.24.0
still compiles; such a palette draws Oxide's values for them.

`src/theme/themes.test.ts` holds every theme to the floors below, so a
new or edited theme that misses one fails the build.

### Applying themes

- **With the provider** (recommended): `<ThemeProvider choice>` writes the
  stylesheet, sets `data-theme` on `<html>`, and saves the choice under
  `storageKey` (default `tux.theme`; an app passes its existing key so
  saved choices carry over). Storage is wrapped in try/catch: in a private
  window the theme still applies, it just is not saved.
- **Without it**: render `<ThemeStyles />` (or put `themeStylesheet()`
  into your CSS at build time) and set `data-theme` yourself.
- **A subtree in another theme**: `<ThemeScope themeId="light">` (a
  preview, a light terminal on a dark page).
- **Tailwind hosts** (the older `Terminal*` components): map the
  `midnight-*` colours to the variables, as the agent studio portal already does —
  `base: 'var(--m-base)'`, `surface: 'var(--m-surface)'`, … — and those
  components follow the theme too. A host whose Tailwind colours are
  literal hex (the operator console today) is unaffected by any of this
  until it opts in.

### Colour tokens

Every token is a CSS variable `--studio-<kebab-name>`, and `studio.<name>`
in code is `var(--studio-<name>, <Oxide value>)`, so a page with no theme
set draws Oxide exactly as before. The core tokens, per theme:

| Token | CSS variable | Graphite (`graphite`) | Oxide (`dark`) | Paper (`light`) | Linen (`linen`) | Slate (`slate`) | Dusk (`dusk`) | Tide (`tide`) | BBS (`bbs`) | Phosphor (`phosphor`) | Red October (`october`) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ground | `--studio-ground` | `#1e1f22` | `#0f0e0d` | `#e7edf3` | `#f1ebdf` | `#0e1116` | `#100e1a` | `#071214` | `#0c0a06` | `#050805` | `#12080a` |
| header | `--studio-header` | `#232428` | `#141210` | `#f4f7fa` | `#f8f4ec` | `#14181e` | `#151222` | `#0b181b` | `#120f0a` | `#0a0f0a` | `#190c10` |
| panel | `--studio-panel` | `#25262a` | `#151311` | `#f4f7fa` | `#f8f4ec` | `#161b22` | `#171425` | `#0c1b1e` | `#14110c` | `#0c120c` | `#1c0e12` |
| card | `--studio-card` | `#2b2c31` | `#1a1714` | `#ffffff` | `#fffdf8` | `#1a2029` | `#1c182c` | `#0f2024` | `#19150e` | `#101710` | `#221216` |
| selected | `--studio-selected` | `#3b3c42` | `#2b2520` | `#dfe6ee` | `#e9e0cf` | `#212834` | `#242039` | `#152a2f` | `#211c12` | `#161f16` | `#2d161c` |
| line | `--studio-line` | `#3c3d44` | `#2a2622` | `#c5ced8` | `#d6cab5` | `#2c3542` | `#2d2745` | `#1a363b` | `#3a2e14` | `#1e3a22` | `#4a2228` |
| text | `--studio-text` | `#f1ece6` | `#ece6df` | `#1c232c` | `#1f2433` | `#f2f5f8` | `#f3f0ff` | `#e8fbfb` | `#ffe7a3` | `#d8ffd0` | `#f6eee8` |
| textMuted | `--studio-text-muted` | `#d3ccc4` | `#c9c0b6` | `#3f4853` | `#3b4152` | `#c5ced8` | `#c4bce0` | `#a9cfd0` | `#c9a85c` | `#8fbf86` | `#cbb8b0` |
| textFaint | `--studio-text-faint` | `#b8b1a9` | `#a39a90` | `#56606b` | `#575c6b` | `#8b97a6` | `#9c93bd` | `#7fa9ab` | `#a88743` | `#6a9a62` | `#a3857d` |
| textQuiet | `--studio-text-quiet` | `#aba59d` | `#938b82` | `#56606b` | `#575c6b` | `#838f9d` | `#8c86a7` | `#699597` | `#9a814b` | `#648f5d` | `#997e78` |
| accent | `--studio-accent` | `#e8743b` | `#e8743b` | `#b3470f` | `#2b4f9e` | `#7aa2c7` | `#b18cff` | `#2fd6c3` | `#ffb000` | `#3dcc6e` | `#e23b3b` |
| link | `--studio-link` | `#f2a679` | `#f0a070` | `#a8410c` | `#2b4f9e` | `#b7d0e6` | `#d2b8ff` | `#7ff0e2` | `#ffc44d` | `#7dff9a` | `#ff8a7a` |
| ink | `--studio-ink` | `#160d07` | `#160d07` | `#ffffff` | `#ffffff` | `#0e1116` | `#100e1a` | `#071214` | `#0c0a06` | `#050805` | `#12080a` |
| danger | `--studio-danger` | `#f0675f` | `#e5534b` | `#c0362c` | `#c0362c` | `#f0675f` | `#f0675f` | `#f0675f` | `#f0675f` | `#f0675f` | `#f0675f` |
| warning | `--studio-warning` | `#e5a83b` | `#e5a83b` | `#a15c00` | `#a15c00` | `#e5a83b` | `#e5a83b` | `#e5a83b` | `#e5a83b` | `#e5a83b` | `#e5a83b` |
| success | `--studio-success` | `#4cc38a` | `#4cc38a` | `#2e7a3a` | `#2e7a3a` | `#4cc38a` | `#4cc38a` | `#4cc38a` | `#4cc38a` | `#4cc38a` | `#4cc38a` |
| info | `--studio-info` | `#7cb2df` | `#6ea8d9` | `#2563a8` | `#2563a8` | `#7cb2df` | `#7cb2df` | `#7cb2df` | `#7cb2df` | `#7cb2df` | `#7cb2df` |
| scheme | `color-scheme` | dark | dark | light | light | dark | dark | dark | dark | dark | dark |

The full set (also `codeKeyword`, `codeString`, `codeNumber`, `codeName`,
`codeComment`, `diffAdded`, `diffRemoved`, `segment`, `textBody`, `textDim`, `accentLine`,
`personInk`, `notice`, `inspector`, `terminal`, `dashed`, `track`,
`waitingSurface`, `rowSelected`, `rule`, `threadRule`, `activeSurface`,
`splitter`, `waiting`, `chip`, `paneFocus`, `grip`, `job.*`, `series[0..7]`)
is in `src/theme/themes.ts`. The `--m-*` variables (`--m-base`,
`--m-surface`, `--m-elevated`, `--m-raised`, `--m-input`, `--m-border`,
`--m-border-subtle`, `--m-border-glow`, `--m-text-primary` …
`--m-text-label`, `--m-accent`, `--m-accent-bright`, `--m-accent-glow`)
are set by the same rule.

What each role is for:

| Role | Use |
|---|---|
| `ground` | The page; the content region of the shell |
| `header` | Top bar, status bar, window title bars |
| `panel` | Side menu, ContentPanel, windows, dialogs |
| `card` | Something inside a panel; menus and popovers |
| `selected` | The picked item (menu item, segment, window control hover) |
| `rowSelected` | A picked or hovered table row |
| `line` / `rule` | Hairline of something floating / a list's row separator |
| `text` | Titles and values |
| `textMuted` | Body text, menu items at rest |
| `textFaint` | Secondary text, captions, inactive tabs |
| `textQuiet` | Column headers, group labels, status-bar labels, field captions (4.5:1 floor: it is 11-12 px text; not for sentences) |
| `accent` | The one thing marked: active item bar, primary button, focus ring, active window |
| `link` | Links in text |
| `ink` | Text on an `accent` fill |

### Contrast floors

Tested for every theme on `ground`, `panel` and `card`:

- `text` ≥ 7:1; `textMuted` and `textFaint` ≥ 4.5:1 (body text)
- `textMuted`, `textFaint` and `textQuiet` ≥ 4.5:1 on every surface that
  carries text (`ground`, `header`, `panel`, `card`, `selected`, `segment`,
  `rowSelected`, `inspector`, `track`, `paneFocus`, `activeSurface`,
  `waitingSurface`). Until 0.24.0 the guide gave `textQuiet` a 3:1 floor
  on `panel` only; that was wrong, as the library draws 11-12 px text in
  it (group labels, status-bar labels, field captions).
- `textDim` has no text floor: it is for marks (an inactive chevron), not
  for words. No part draws text in it (`ThreadRow.contrast.test.tsx`
  checks the sources); the thread position in `ThreadRow` is `textQuiet`
  since 0.24.0.
- `chip` is not a surface for quiet or faint text: `textQuiet` and
  `textFaint` go as low as 3.71:1 on it (BBS). Text on a chip is `text`
  or `textMuted` (at least 6.1:1).
- `accent` and every state colour ≥ 3:1 (marks, dots, focus rings)
- `ink` on `accent` ≥ 4.5:1; `splitter` on `selected` ≥ 3:1

## Typography

Two families: **IBM Plex Sans** (`studio.font`) for interface text, **IBM
Plex Mono** (`studio.mono`) for machine text (ids, numbers, sizes,
timestamps, code, logs, the brand mark). Hosts load them (Google Fonts or
`@fontsource`); the stacks fall back to the system sans and mono.

| Step | Size / weight | Use |
|---|---|---|
| Display | 24 / 600 mono | A StatTile's number |
| Page title | 22 / 600 | A page's title (`PageHeader`); 28–32 for a centred welcome |
| Title | 15 / 600 | The product name (17 in the large top bar), a dialog's title |
| Heading | 13 / 600 | A panel's title |
| Body | 13 / 400 | Menu items, table cells, most text |
| Small | 12 / 400 | Captions, the status bar, window titles (600) |
| Label | 11 / 600, uppercase, 0.06em tracking | Group labels, column headers |

Line height 1.4 for UI, 1.5–1.6 for prose and logs. Numbers in tables are
mono so columns line up.

**Host setup.** The `Terminal*` components take their family from the
host's Tailwind (`font-ibm-plex`) and the page's body. A console is Sans:

```js
// tailwind.config.js
fontFamily: { sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'], 'ibm-plex': ['IBM Plex Sans', 'sans-serif'], mono: ['IBM Plex Mono', 'monospace'] }
```

```css
body { font-family: 'IBM Plex Sans', system-ui, sans-serif; font-size: 14px; }
```

and uses `font-mono` (or `studio.mono`) only for machine text. A body set
in Plex Mono makes every label, button and sentence monospace: the
"terminal" look the App v2 screens replaced.

## Spacing

A 4px grid. The steps in use: **2** (between menu items), **4**, **6**,
**8** (inside controls, between icon and label), **10**, **12** (panel
grid gap, side padding of bars), **14** (panel padding), **16**, **24**.
Controls are 28–32px tall; menu items 32; the top bar 52 (44 compact);
the status bar 28; window title bars 32. Dense by default: a console shows
data, not air.

## Radius

Every corner goes through `radius(n)`: `calc(var(--studio-radius, 1) * n)`.
A host sets `--studio-radius: 0` for straight edges everywhere (the agent
studio does) and leaves it unset for rounded ones. `radius.test.ts` fails
on a raw `borderRadius` in a Studio component.

| n | Use |
|---|---|
| 2–4 | Legend keys, small chips, window controls |
| 6 | Buttons, menu items, inputs |
| 8 | Panels, menus, windows |
| 12–14 | Board cards, dialogs |
| `50%` | Dots and avatars |

## Tables and lists

What a person scans: members, namespaces, invitations, keys. Each item has
to read as its own thing at a glance, so rows get room and a step of
depth, never only a hairline in a dense mono grid.

- **A table** (columns to compare: role, kind, counts, dates) is
  `TerminalTable look="studio"`: a framed `panel`, a header band on `card`
  in 12px `textFaint` (sentence case, not uppercase), 14px Sans rows at
  12 × 16px padding with a `rule` between them. Hover steps a clickable row
  to `rowSelected`; the row open in an inspector (`activeKey`) sits on
  `selected` with a 3px accent bar and `aria-current`. Ids, sizes and
  counts are `mono` columns (tabular figures). A person's cell is their
  name over their email (mono, `textFaint`), with a `PersonBadge`.
- **A list** (things to open, one line each: organizations, namespaces,
  sessions) is `ListRow`s stacked 8px apart (`ListRows`): each row a `card`
  step on what it sits on, a leading badge or icon, a title (mono for a
  handle), a `textFaint` line under it, a note at the right. Server-paged,
  `TerminalPagedList look="studio"` lays the rows out the same way.
- **Nothing to show** is an `EmptyState`: what would be here and the one
  action, in a dashed outline. "No rows" in italics is not an empty state.
- `dense` (8 × 12px) is for a table inside a window or an inspector, not
  for a page.

The terminal look (the default for `TerminalTable` and
`TerminalPagedList`) stays for the hosts that have it; a new screen uses
the studio look.

## Page structure

A page opens with a `PageHeader`: its title (22/600), one sentence on what
the page is for (`textFaint`), and the page's actions at the right (the
primary one filled, the rest secondary); narrow, the actions drop under
the text. The content follows on the `ground`, 24px from the edges: a
table, a list, or a PanelGrid of ContentPanels and StatTiles. Labels and
buttons are sentence case ("Invite a person", not "invite a person").

## Elevation

Flat by default; the ladder does the work. Shadows only for things that
float over other content:

| Level | Shadow | Use |
|---|---|---|
| 0 | none | Everything in the page flow |
| 1 | hairline `line` | An outlined ContentPanel, where the ladder step is too close (over a chart or an image) |
| 2 | `0 8px 24px rgba(0,0,0,.35)` + hairline | Menus, popovers, dock chips, inactive windows |
| 3 | `0 16px 40px rgba(0,0,0,.45)` + hairline | The active window, the side-menu drawer, dialogs |

z-order: content 0, windows 10+ (one step per window, raised on touch),
top bar 20, drawer scrim 25, drawer 30, menus 40, dialogs 50, toasts 60.

## Iconography

- Stroke icons on a 24px grid, 2px stroke, round caps and joins — lucide's
  grammar. Hosts use `lucide-react`; the shell's own glyphs
  (`shellIcons.tsx`) are drawn the same way so the two sit together.
- 16px in menus and bars, 14–15px in panel actions, 12–13px in window
  title bars and status segments.
- An icon alone is a button only with an `aria-label` and a `title`.
  Icons are `aria-hidden`; the text beside them, or the label, carries
  the meaning.
- Icons take `currentColor`. The active item's icon takes `accent`.

## States

| State | Token | Draw it as |
|---|---|---|
| Healthy / done | `success` | dot + "Active", "Connected" |
| Needs attention | `warning` | dot + "Draining", "Connecting" (pulses while it lasts) |
| Failed / destructive | `danger` | dot + "Unreachable"; destructive buttons |
| Informational | `info` | dot + "One draining", "Indexing" |
| Waiting on a person | `waiting` | AgentState's waiting look |
| Neutral / off | `textQuiet` | dot + "Disconnected" |

Always a dot (or icon) and a word. State colours are reserved: never a
chart series, never decoration. Disabled is 50% opacity and no pointer.

## Data visualisation

- **Categorical series**: `studio.series[0..7]` (`--studio-series-1..8`),
  in that fixed order, never cycled: blue, orange, aqua, yellow, magenta,
  green, violet, red. Dark themes use one stepping, light themes another
  (validated for colour-vision deficiency on both grounds). A ninth series
  folds into "Other".
- **Colour follows the entity, not its rank**: filtering a series out
  must not repaint the others.
- **Scatter, bubble and maps** (every pair visible at once): at most three
  series; beyond that, facet.
- **Light themes**: aqua, yellow, magenta and orange are under 3:1 on
  light grounds, so a light-theme chart writes its values out (direct
  labels or a table view).
- **Sequential** (magnitude): one hue, light → dark. **Diverging**: two
  hues and a neutral grey middle. Never a rainbow.
- **Marks**: thin; a 2px gap of the surface between stacked segments; a
  legend whenever there are two or more series; text in text colours,
  never in the series colour.
- **One y-axis.** Two measures of different scale are two charts.
- Status colours are not series colours, and series colours are not
  states.

## Layout regions

```
+-----------------------------------------------------------+
| TopMenu: [menu] [mark] Name  [lead]  Sections…   [trailing]|  header
+------------+----------------------------------------------+
| SideMenu   | Content (ground)                             |
| (panel)    |   PanelGrid of ContentPanels (panel)         |
|  group     |   WindowManager: floating Windows (panel)    |
|   item     |                                              |
|  [<<]      |                                              |
+------------+----------------------------------------------+
| StatusBar: ● Connected | org | user | …      theme | v1.2.3|  header
+-----------------------------------------------------------+
```

- **Top bar**: brand, a lead slot (organization chip, switcher), the
  app's sections as links with `aria-current="page"`, and a trailing slot
  (theme switch, person, a primary action). Narrow: the name hides behind
  the mark and the sections scroll sideways; the bar never wraps.
- **Side menu**: groups with uppercase labels, icons, an active item
  marked by `selected` and a 2px accent bar. Collapses to an icon rail
  (labels become tooltips and accessible names). Below 760px of shell
  width it is a drawer over the content, closed by Escape, the scrim, or a
  choice.
- **Content**: `ground`. Pages are a PanelGrid (12 columns; every panel
  full width below 720px of grid width) of StatTiles and ContentPanels. A
  ContentPanel narrower than 480px puts its actions under its title.
- **Windows**: float in a WindowManager over the content, opened against
  either edge of it (`defaultAnchor`), sized in px or as a share; clamped so a
  title bar is always reachable; minimized to a dock at the bottom-left;
  maximized to fill the content; keyboard Escape / Alt+Arrow /
  Alt+Shift+Arrow.
- **Status bar**: connection first (a dot in its state colour and a
  word), then organization and user; theme and version at the end.
  Segments marked optional drop out below 560px of bar width.

The shell adapts to its own width (ResizeObserver, container queries),
not the window's, so a shell inside a window or a preview behaves as on a
phone when it is that narrow.

## Components

| Component | Props (summary) |
|---|---|
| `AppShell` | `top`, `side`, `status`, `children`; `sideCollapsed` / `defaultSideCollapsed` / `onSideCollapsedChange`; `sideWidth` (232), `sideCollapsedWidth` (56), `narrowAt` (760), `height` ('100%'), `contentLabel`, `contentPadding`. `useAppShell()` → `{ sideCollapsed, setSideCollapsed, narrow, drawerOpen, setDrawerOpen, toggleSide, hasSide }` |
| `TopMenu` | `brand { mark, name, href }`, `organization`, `organizations` (names or `{ id, label, hint }`), `onOrganization(id)`, `organizationAction { label, onClick }`, `lead`, `items [{ id, label, icon, href, disabled }]`, `current`, `onNavigate(id, event)`, `trailing`, `person { name, role, initials, onClick, title }`, `menuButton`, `compact`, `size` ('compact'\|'default'\|'large'), `label` |
| `CommandSearch` | `items [{ id, label, hint, icon, group, keywords, href, onSelect }]` (filtered here), `sources [{ id, label, search(query, signal), minQuery }]` (async, each its own section), `onSelect(item)`, `placeholder`, `label`, `debounceMs` (150), `maxPerSection` (8), `shortcut` ('/'), `emptyText`. A combobox: arrows move, Enter chooses, Escape closes then clears. Made for `SideMenu`'s `header` |
| `SideMenu` | `groups [{ id, label, items [{ id, label, icon, href, badge, description, disabled }], collapsible, defaultCollapsed }]`, `current`, `onSelect(id, item, event)`, `collapsed`, `header`, `footer`, `collapseToggle`, `label` |
| `StatusBar` | `connection { state: connected\|connecting\|disconnected\|error, label, title, onClick }`, `org`, `user`, `theme`, `version`, `segments [{ id, label, value, tone, icon, title, onClick, align, optional }]`, `label` |
| `ContentPanel` | `title`, `subtitle`, `actions`, `toolbar`, `footer`, `tone` ('panel'\|'card'), `outlined`, `padding` (14), `span` (1–12), `rowSpan`, `height`, `level` (2–4). Under 480px of panel width the actions move below the title and subtitle |
| `StatTile` | `label`, `value` (24/600 mono), `unit`, `delta { value, direction: up\|down\|flat, tone: neutral\|success\|warning\|danger, period }`, `note`, `onClick` (the tile becomes one button), `span` (3), `title` |
| `PanelGrid` | `gap` (12), `padding` (12), `rowHeight` |
| `ActionCard` | `title`, `description`, `icon`, `meta` (end of the first line: a role, a count; not a control), `action` (the verb, pinned to the bottom with an arrow), `onClick`, `disabled`, `tone` ('panel'\|'card'), `span` (6), `ariaLabel`, `tooltip`. The whole card is one button; a row of them lines up (same height, the action on one baseline). For choices and lists of things to open, never with a button inside |
| `WindowManager` | `dock` (true), `baseZ` (10). `useWindowManager()` → `{ order, active, focus, minimize, restore }` |
| `Window` | `id`, `title`, `titleText`, `icon`, `actions`, `defaultRect` (x, y in px; width, height in px or a share like '40%' of the content) / `rect` + `onRectChange`, `defaultAnchor` ('start'\|'end': x counts from the content's left or right edge), `minWidth` (240), `minHeight` (140), `movable`, `resizable`, `minimizable`, `maximizable`, `defaultMaximized`, `onMaximizedChange`, `onClose`, `closeOnEscape` (true), `padding` |
| `ThemeSwitch` | `variant` ('swatch'\|'label'), `placement` ('below'\|'above'; flips when only the other side has room), `align` ('start'\|'end'), `onChange(id)`, `menuFooter`, `label`, `options` (when used without the provider). The menu is drawn fixed on `<body>` and kept inside the viewport (`placeMenu`), scrolling when the window is short |
| `ThemeScope` | `themeId`, `paint` (true) |
| `ThemeProvider` | existing `theme`, plus `choice` (true or `{ themes, themeId, defaultThemeId, onChange, storageKey, allowSystem, target }`) and `themeStyles` |
| `PageHeader` | `title`, `description`, `eyebrow`, `actions`, `level` (1), `padding` ('20px 24px 8px'). Actions drop under the text below 560px of its own width |
| `ListRow` | `leading`, `title`, `titleMono`, `subtitle`, `meta`, `trailing` (controls, outside the row's button), `onClick` (the body becomes one button), `active` (aria-current, `selected` + accent bar), `disabled`, `tone` ('card'\|'panel'), `dense`, `ariaLabel`, `tooltip`, `id` (the row element's id, for a deep link), `expanded` (makes the row a disclosure; see below), `details` (what an open row shows under it). `ListRows`: `gap` (8), `padding`, `label` (makes it a list) |
| `SortControl` | `options` ({ key, label }[]), `value` ({ key, direction }), `onChange`, `label` (the select's accessible name, "Sort by"), `className` |
| `ListGroup` | `row` (ListRow props), `count`, `open`, `onToggle`, `noun` (the word after the count), `toggleLabel` (the count button's accessible name), `label` (the group list's accessible name), `gap` (8), `children` (the group's rows). `GroupToggle`: `count`, `open`, `onToggle`, `noun`, `ariaLabel`, `controls` |
| `EmptyState` | `title`, `description`, `icon`, `action`, `plain` (no outline), `padding` |
| `TerminalTable` | (existing props) plus `look` ('terminal'\|'studio'), `framed` (true), `activeKey`; a column's `mono`. `dense` defaults to true for the terminal look, false for the studio look. `renderDetails` and `expandedKeys` make rows open in place (see below); `rowId` names each `<tr>` for a deep link |
| `OrganizationSwitcher` | `current`, `organizations` (names or `{ id, label, hint }`), `onChoose(id)`, `action { label, onClick }`, `pending`, `filterAt`, `size` ('default'\|'large'), `narrow`, `label` ('Organization') |
| `ToastProvider` | `max` (4), `duration` (5000 ms), `placement` ('bottom-end'\|'bottom-start'\|'top-end'\|'top-start'), `label` ('Notifications'), `hotkey` ('F8'; null for none), `zIndex` (60). `useToast()` → `{ show({ id, tone, title, description, action, duration, toneLabel }), dismiss(id), clear(), toasts }` |
| `SchemaForm` | `schema`, `value`, `onChange(value)`, `onSubmit(value)`, `errors` ([{ path, message \| error }]), `errorBase`, `fields` (by JSON Pointer, `*` for a list index: `{ label, description, placeholder, widget: input\|textarea\|password\|hidden, render }`), `readOnly`, `id`, `label`, `submitLabel`, `showErrors`, `onSchemaError` |
| `CodeEditor` (`/code-editor`) | `value`, `onChange(text)`, `language` ('cel'\|'lua'\|'json'\|'text'), `label`, `readOnly`, `problems` ([{ message, severity, from, to, line, column, endLine, endColumn, path, source }]), `showProblems` (true), `lineNumbers` (true), `wrap`, `height`, `minHeight` ('120px'), `maxHeight` ('480px'), `placeholder`, `tabSize` (2; 4 for Lua), `autoFocus`, `onBlur`, `describedBy`, `extensions` |
| `TextDiff` | `before`, `after`, `view` ('unified'\|'split'), `onViewChange` (draws the switch), `beforeLabel`, `afterLabel`, `context` (3), `wrap` (true), `maxLines` (20000), `label` ('Changes') |
| `FileTree` | `items` ([{ id, parent, label, folder, icon, meta, disabled }]), `label`, `selected`, `onSelect(id, item)`, `onActivate(id, item)`, `expanded` / `defaultExpanded` / `onExpandedChange`, `selectionFollowsFocus`, `compare`, `emptyText`, `dense` |

Changes in 0.24.0: the parts the Alethic studio needs beside the shell
(RFC-0008 §3.4, W1), three changes to existing form controls, and lighter
quiet text in eight themes.

- **`textQuiet` (and `textFaint` in two themes) is lighter**, so 11-12 px
  labels (side-menu group labels, status-bar labels and counts, headings
  and field captions) read at 4.5:1 on every surface that carries text.
  Axe in Chromium measured 3.82-4.34:1 before in slate, dusk, tide, bbs,
  phosphor and october; graphite and Oxide were under 4.5:1 on
  `selected`. Hue is kept; Paper and Linen do not change. The Oxide value
  is also the library fallback (`var(--studio-text-quiet, #938b82)`), so a
  host with no theme set sees it too. The thread position in `ThreadRow`
  moves from `textDim` (as low as 1.94:1) to `textQuiet`. "Lowest" is the
  lowest ratio over those surfaces:

| Theme | Token | Before | 0.24.0 | Before: lowest | 0.24.0: lowest |
|---|---|---|---|---|---|
| Graphite (`graphite`) | `textQuiet` | `#aaa39b` | `#aba59d` | 4.41:1 on `selected` | 4.50:1 on `selected` |
| Oxide (`dark`) | `textQuiet` | `#8a8178` | `#938b82` | 3.96:1 on `selected` | 4.51:1 on `selected` |
| Slate (`slate`) | `textQuiet` | `#6e7b8b` | `#838f9d` | 3.43:1 on `selected` | 4.50:1 on `selected` |
| Dusk (`dusk`) | `textQuiet` | `#776f96` | `#8c86a7` | 3.36:1 on `selected` | 4.54:1 on `selected` |
| Tide (`tide`) | `textQuiet` | `#5e8587` | `#699597` | 3.69:1 on `selected` | 4.52:1 on `selected` |
| BBS (`bbs`) | `textQuiet` | `#856f41` | `#9a814b` | 3.49:1 on `activeSurface` | 4.51:1 on `activeSurface` |
| BBS (`bbs`) | `textFaint` | `#a08040` | `#a88743` | 4.54:1 on `activeSurface` | 4.99:1 on `activeSurface` |
| Phosphor (`phosphor`) | `textQuiet` | `#55794f` | `#648f5d` | 3.41:1 on `selected` | 4.53:1 on `selected` |
| Red October (`october`) | `textQuiet` | `#856b65` | `#997e78` | 3.45:1 on `selected` | 4.51:1 on `selected` |
| Red October (`october`) | `textFaint` | `#a08078` | `#a3857d` | 4.71:1 on `selected` | 4.99:1 on `selected` |

- `TerminalButton` takes `type` ('button', 'submit' or 'reset'), default
  **'button'**, and `form` (the id of a form it is outside). Before, it had
  no type, so inside a form it was the browser's default, submit: a press
  on any TerminalButton in a form sent the form. **Upgrade**: a page that
  relied on that gives its send button `type="submit"`. (StateFS's UI has
  no `<form>` with a TerminalButton in it, so nothing there changes.)
  Another type value counts as 'button'.
- `TerminalInput` and `TerminalSelect` take `id`, `name`, `required`,
  `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-invalid`,
  and pass them to the native element, so a label (`htmlFor`), the help
  and the problem name the field (WCAG 1.3.1, 3.3.1). `aria-invalid`
  false is left out. Without them the controls are as before.

- New `ToastProvider` and `useToast()`: a toast queue for something that
  has happened ("Saved", "The run failed"). A toast never asks a question;
  a decision is a dialog. Each toast is a dot and a word for its tone (Note,
  Done, Warning, Error; none for neutral), a title, and an optional
  description and one action. Info, success and neutral toasts are read
  from a polite live region (`role=status`), warning and danger from an
  assertive one (`role=alert`); both regions are on the page before the
  first toast. A toast closes after its duration; the time stops while the
  pointer is over the stack or focus is in it (WCAG 2.2.1). A danger toast
  and a toast with an action stay until closed. A toast with the id of one
  on screen replaces it. F8 moves focus to the newest toast; Escape closes
  it, and focus goes to the next toast, else back to where it was before.
  A duration over 2^31 - 1 ms counts as that (about 24.8 days). Toasts sit over dialogs (z 60). `useToast()` throws outside the
  provider, and `show` throws for an unknown tone.
- New `SchemaForm`, with `compileSchema`, `validateSchemaValue`,
  `schemaInitialValue`, `toPointer` and `SchemaError`: a form from a JSON
  Schema. The subset is the one the Alethic API uses (`api.yaml` and the
  configuration schema of each processor kind): objects with `properties`
  and `required`; strings with `enum`, `const`, `pattern`, `minLength`,
  `maxLength` and `format`; integers and numbers with `minimum` and
  `maximum`; booleans; lists with `items`, `minItems` and `maxItems`;
  `enum` and `const` on strings, numbers and booleans;
  local `$ref`; `allOf` (merged so every rule holds: the stricter limit,
  the values both lists permit, required and properties joined; two
  different types, patterns or formats are refused); `oneOf` of objects
  told apart by one required property with one value (found without the
  OpenAPI `discriminator`, which the engine drops), with the rules beside
  the `oneOf` applied to each variant. Anything else (`anyOf`, `not`, `if`,
  a remote `$ref`, a `$ref` cycle, a type list, a map, `enum` or `const` on
  an object or a list, a property named `__proto__`) is refused: the form
  says why and draws no field. No rule is dropped. Each field has
  its label (the title, else the name in words), its description and its
  problem tied by `aria-describedby`; a problem sets `aria-invalid`. A
  problem shows after the field loses focus or after a submit; a problem
  from the server shows at once, at its JSON Pointer (the API path form
  `processors[2].settings.model` is read too, with `errorBase` taken off).
  A problem at a path that is not a field, and a server problem outside
  `errorBase`, go in a list at the top. A required checkbox with no default
  is false, not missing. An
  optional field left empty is taken out of the value, so the server
  applies its default; the default shows as the placeholder and in the
  help. Put the form in a dialog; its accept button takes `form={id}`.
- New `CodeEditor`, from the entry
  `@quantumwake/terminal-ux-components/code-editor`: CodeMirror 6, bundled
  (no CDN), in the theme's colours. Languages: CEL (a small tokenizer
  here: keywords, literals, numbers, strings, comments, operators, a name
  before `(` as a function), Lua, JSON and plain text; an unknown language
  throws a `RangeError` (`isCodeLanguage` checks data first). Problems are
  placed by offsets, by line and column (1-based), or in JSON by a JSON
  Pointer (`jsonPointerRange`; a missing place goes to its nearest
  parent). They are underlined in the text, shown on hover, and listed
  under the editor as a dot, a word, `line:column` and the message; each
  item is a button that selects the problem in the text. The editor is
  `aria-invalid` while it has an error and names the list in
  `aria-describedby`. Tab is not taken (no keyboard trap); Mod-] and Mod-[
  indent. A read-only editor stays a tab stop. A new `value` from the page
  is not in the undo history. Columns count UTF-16 code units. Line numbers
  are `textFaint` (4.5:1 on `panel`, `card` and the diff surfaces in every
  theme). The CodeMirror packages are optional peer dependencies, with the
  lower bounds of `terminal-ux-dashboard-components`' lock file: a page
  that uses `/code-editor` installs them, and the app has one copy of
  `@codemirror/state`. A page that does not use it installs nothing more.
- New `TextDiff`, with `diffLines`: two versions of a text, unified or side
  by side. Each changed line is a sign and a word for screen readers
  (Added, Removed) on `diffAdded` or `diffRemoved`. Runs of unchanged lines
  longer than twice `context` fold to a button. The texts are text nodes,
  never HTML. Past 2000 changed lines the middle is shown as one block out
  and one block in, and the summary says so; texts over `maxLines` (lines
  ended by CRLF, LF or CR alone) are not compared, and the component says
  so. Texts that differ only in line endings say "Only line endings
  changed". Opening a fold puts focus on its first line; the diff area is a
  tab stop, so the keyboard can scroll it. Line numbers are `textFaint`
  (before: `textQuiet`, 4.24:1 on `diffRemoved` in graphite).
  `TextDiff.contrast.test.tsx` reads each piece of text TextDiff renders,
  with its colour and the surface under it, in every theme and both views:
  text at least 4.5:1, the + and − marks at least 3:1. Axe in Chromium on
  the same render finds no contrast problem in any theme.
- New `FileTree`, with `pathsToTreeItems`: files and folders as the
  WAI-ARIA tree pattern on `groupTree` and `flattenTree`. Each row is a
  `treeitem` with `aria-level`, `aria-setsize`, `aria-posinset`, and
  `aria-expanded` on a folder; one row is the tab stop. Keys: Up, Down,
  Right (open, then go in), Left (close, then go up), Home, End, Enter
  (open a file: `onActivate`; a folder: open or close), Space (select),
  `*` (open every folder beside), and a letter (the next item that starts
  with it). Folders first, then by label with numbers in order. A selected
  item inside closed folders opens them.
- New `OrganizationSwitcher`: the chip and menu that `TopMenu` draws, as
  its own part, so a page can place it alone. `pending` makes the chip say
  "Switching…" with `aria-busy`, and it does not open, so a second switch
  cannot start; a switch that starts while the menu has focus closes it
  and puts focus on the chip. `filterAt` puts a find field at the top of
  the menu from that many organizations; every word must match the label
  or the hint; Down goes from the field to the first, Up to the last. `TopMenu` passes them as
  `organizationPending` and `organizationFilterAt`. Without them the chip
  and menu are as before.
- New tokens `codeKeyword`, `codeString`, `codeNumber`, `codeName`,
  `codeComment`, `diffAdded`, `diffRemoved` in every theme (see "Deriving"
  above); `themes.test.ts` holds them to their floors.

Changes in 0.23.0: a quiet danger button, and a confirmation that says the
action.

- `TerminalButton` takes `variant="danger-quiet"`: words in `danger`, no fill
  and no edge; hover draws the edge. Use it for a destructive action that is
  not what the screen is for, at the end of a panel, away from the one filled
  button. The action still asks before it runs. `danger` (filled) stays for
  the button that confirms. Place it on `ground`, `panel` or `card`, where
  `danger` text is at least 4.5:1 in every theme; not on `selected`.
- `TerminalDialogConfirmation` takes `acceptLabel`, `cancelLabel` and
  `acceptVariant`. Name the action on the button, with the word of the button
  that opened the dialog: "Take out of the team" beside "Cancel", never
  "Confirm" beside "Discard". A caller that gives none of them sees no change.
- **This one changes in every application that updates.** The filled `danger`
  button writes in `ground` and not in white. White on
  `danger` was 3.1:1 in the dark themes; `ground` is at least 4.5:1 in all of
  them. Under the pointer it is brighter, and it has no glow. A host with its
  own `theme.button.danger` keeps its classes.
- The close button of `TerminalDialog` has a name for screen readers: "Close".

Changes in 0.22.0: a list shows items under the item they belong to (a
person and the agent seats it sponsors).

- New `groupTree(items, { key, parent, compare })` builds the tree. An
  item whose parent is not in the list (a filter hid it) is a top-level
  item, never dropped. A cycle is broken at its first item in input
  order. Each level is sorted with `compare`, stable. `flattenTree(roots,
  isOpen)` gives the rows to show, with `depth`, `count` and `open`.
  `groupKeys(roots)` lists the items that have children (the groups);
  `ancestorKeys(items, { key, parent }, key)` lists the keys above an item,
  nearest first (the groups to open for a link). None of them recurses, so a
  chain of any length is safe.
- New `ListGroup`: a `ListRow` with a count button ("3 sponsored") at its
  right end. The button shows or hides the group (aria-expanded, and
  aria-controls while it shows). A click on the row body still does what
  the row does (its details), so the two never share a click. The group
  sits under the row, indented, on a `line` rule; its rows are a
  `ListRows` with their own accessible name. A count of 0 shows no button.
- `TerminalTable` takes `rowDepth`, `rowGroup` and `onGroupToggle`. The
  host passes the rows in tree order (`flattenTree`). A child row's first
  cell is indented 20px per level, on a `line` rule; stacked (a phone),
  the whole row is indented 16px per level, with the rule at its left. A
  parent row's first cell gains the same count button, after the
  content; a click on it calls `onGroupToggle`, never `onRowClick`.
  Each row carries `aria-level` (depth + 1); an open count button names
  the rows directly under it (`aria-controls`).
  Keys, selection, paging and the keyboard see one flat list. Without
  these props the table is unchanged.
- New `SortControl`: a sort for a list without column headers, a select
  ("Sort by name") and a direction button ("Ascending" / "Descending"). A
  new key starts ascending. A sortable studio `TerminalTable` (sortable
  columns and `onSortChange`, `stack` on) shows one above its rows while
  it is stacked (below 600px of its own width), where the header row is
  hidden. So a phone can sort every sortable table. Wide, it is not shown.

Changes to existing components (0.21.0): a list row opens in place.

- `ListRow` takes `expanded` and `details`. With `expanded` set (true or
  false), the row is a disclosure: a chevron leads it and turns when
  open; the body button has `aria-expanded`, and `aria-controls` while
  details show; Enter or Space toggles it. The page owns the state and
  toggles it in `onClick`, so several rows can be open at once.
- Open, the row and its details are one block one step DOWN from the
  row's `tone` (`panel` for a card row, `ground` for a panel row): a
  quieter ground. Rows and cards placed in the details keep their own
  step (`card`), so each reads as a raised item. Hover marks only the
  row's head. `active` does not apply to an expandable row.
- `details` holds what a person needs to act on the item. Long detail
  (a full list of indexes) stays one click deeper. Changes still open a
  dialog.
- `id` names the row element, so `#<id>` reaches it. The page reads the
  link and sets `expanded`.
- A row without `expanded` is unchanged.
- `TerminalTable` with selection or paging: the table's keys (arrows,
  Home, End, the Page keys, Space to select) act only when focus is on the
  table box or a body row. Before, a key pressed on a row checkbox, a sort
  button or any control in a cell also moved the table's active row (and
  Space also toggled it). The DOM is unchanged.
- `TerminalTable` rows open in place the same way. `renderDetails(row,
  index)` turns it on; `expandedKeys` (a Set or an array, compared as
  strings with `rowKey`) names the open rows. Without a `rowKey` the key
  is the row's index, so an open row follows its place: pass a `rowKey`
  for any table that sorts, filters or pages. The details are one
  full-width row (`<tr><td colSpan>`) right under the row.
  - The caller owns the state and toggles it in `onRowClick`. The
    chevron is a real button (`type="button"`) with `aria-expanded`, and
    `aria-controls` naming the details row while details show. Its name is
    the row's label: `rowLabel`, else the first cell's text. Enter or Space
    on it, or a click, calls `onRowClick` once. A click anywhere on the row
    still calls it (the mouse shortcut). The `<tr>` is not a tab stop and
    carries no `aria-expanded`. Without `onRowClick` the button is disabled:
    the rows show their open state but do not toggle.
  - Keyboard: the tab stops are the box (when selection or paging is on),
    the checkboxes, and one button per row. The box's keys (arrows, Home,
    End, Page keys, Space to select) work only when the event comes from the
    box or a body row; a key in a control or in the details row belongs to
    that control.
  - The chevron sits in the first cell, before its content, so the header
    and the columns stay as they are, and a stacked row (`stack`) keeps its
    first cell as the heading (the chevron follows the column's `align`
    outside stack mode). The details row stays under the stacked row, as
    one block with it, at the row's content width.
  - Studio look: an open row and its details row are one block on
    `ground`, one step down from the frame's `panel`. Cards and rows
    placed in the details keep their own step (`card`). No rule between
    the row and its details; hover marks closed rows only. An active row
    keeps its accent bar, and a checked one takes `rowSelected` (row and
    details). Terminal look: the open row and its details take the
    `surface` background (the header's); a checked row keeps its own.
    The details take the visible width of the box through a size container
    wrapped around the table (only with `renderDetails`), so a classic
    scrollbar cannot widen the table.
  - A click in a `rowActions` cell or inside the details never toggles.
  - `rowId(row, index)` sets the `<tr>`'s id, for a deep link: the page
    reads `#<id>` and adds the key to `expandedKeys`. It also names the row
    for `aria-activedescendant` when the table has selection or paging (an
    empty string counts as no id).
  - With no `renderDetails` the table is unchanged, byte for byte.
- The peer floor is React 18 (`react`, `react-dom` `>=18.0.0`): several
  components already used `useId`.

Changes to existing components (0.20.0): form rows line up.

- `TerminalToggle` takes `description`: one line of help under the label,
  in the label's column. The switch stays level with the label's first
  line, at the right edge. Stack toggles in one column and every switch
  stands in one vertical line. Do not put help text in a separate element
  beside or under the toggle.
- `TerminalToggle`: a click on the label flips the switch. The switch has
  `type="button"`, takes its accessible name from the label (or
  `aria-label` when there is no label), and its description from
  `description`. `label` takes any node.
- `TerminalSelect` is the height of a `TerminalInput` of the same size, on
  the same background, and its text starts at the input's text edge. A
  select and an input in one form (or one row) line up. Before, a default
  select was 4px shorter and one step darker.
- `TerminalTagField` is 42px tall with a 12px inset: the height of a
  default `TerminalInput`.
- `TerminalSecretReveal` stacks: the label, the value on its own
  full-width line, the note, then copy and done at the right. Before, the
  value, copy and done shared one line, and a long key wrapped beside the
  buttons.

Changes to existing components (0.19.1), opt-in:

- `TerminalSelect` options take `disabled` (shown, not choosable: a choice
  that is coming, or not allowed here) and `hint` (drawn after the label as
  "label — hint", to say why).

Changes to existing components (0.19.0), all opt-in; every default draws
as before:

- `TerminalTable` and `TerminalPagedList` take `look="studio"` ("Tables
  and lists").
- `TopMenu` takes `size` ('compact'\|'default'\|'large'; large is the
  App v2 header: 64px, a 28px mark and a 17px name, a bordered organization
  chip, a hairline under it) and `person` (`{ name, role, initials,
  onClick, title }`: initials on the person tint, then "Name · Role";
  initials only when narrow). `compact` still works.
- `SideMenu` items take `description`, a second line under the label (the
  App v2 organization nav).
- `TerminalTabViewSection` takes `look="studio"`: Sans section headers
  without the `#` / `##` markers (a 14/600 title on a `card` band at the
  top level, a small uppercase label below it), for inspectors.
- `TerminalTable` studio rows stack below 600px of the table's own width
  (`stack`, default true): the first column heads each item, the others
  become "label  value" lines.
- New `PageHeader`, `ListRow`, `ListRows`, `EmptyState`.

Changes to existing components (0.18.0):

- `ThemeSwitch`'s menu is drawn in a portal, `fixed`, placed by
  `placeMenu(anchorRect, options)` (exported): on the side asked for when
  it fits, else the side with more room; capped to that room, scrolling
  inside; slid sideways into the viewport. Before, it was absolute inside
  the button, so a status bar segment (`overflow: hidden`) cut it away and
  a switch near an edge opened off screen.
- `StatusBar` keeps the theme segment on a narrow bar (it was optional and
  dropped, leaving a phone no way to change theme), and the connection
  segment never shrinks; the user truncates first.
- New `ActionCard`.

Changes to existing components (0.17.0):

- `TerminalButton` primary fills with `accent` and writes in `ink`, in
  every theme (it was the info blue with white text). A host that sets its
  own `theme.button.primary` keeps its classes.
- `StatusDot` takes `labelTone="text"`, keeping the label in a text colour
  while the dot carries the state, as "States" asks.
- `TerminalDialog`'s `width` takes a CSS length ('30rem', '640px',
  'min(90vw, 40rem)') as well as Tailwind classes; a length was silently
  dropped before and the panel grew to its content.

Built on what was here: AppHeader stays the pixel-checked Studio header
and TopMenu is its general form with slots; TerminalSidebar stays the
resizable aside and SideMenu is the navigation that can sit in it;
TerminalFooter stays for Tailwind hosts and StatusBar is its Studio form;
Panel stays the board card and ContentPanel is the page region.

## Do and don't

| Do | Don't |
|---|---|
| `background: studio.panel` | `background: '#25262a'` |
| Step up the ladder to separate regions | Draw a border round every panel |
| Put create/edit/delete in a dialog | Edit in place in a table row with no confirmation |
| Dot + word for a state | A red row with no text |
| `radius(8)` | `borderRadius: 8` |
| Mono for ids, sizes, timestamps | Mono for sentences, labels or buttons |
| Rows with room and a step of depth (`look="studio"`, `ListRow`) | A dense mono grid where rows run together |
| An `EmptyState` with the one action | "no rows" in italics |
| Add the missing prop to this library | Wrap a library component in app CSS overrides or portals |
| A ninth series → "Other" | Generate a new hue |
| `try { localStorage… } catch {}` | Assume storage exists |
| Stack settings one per row: `TerminalToggle` with `label` and `description`, switches in one column | Wrap toggles side by side, or put their help in a span with its own indent |
| A toast for what happened ("Saved"); a dialog for a decision | A toast with "Are you sure?", or an error toast that closes by itself |
| `SchemaForm` refuses a schema it cannot show | Drop a rule the form does not know and draw the rest |
| Code in `CodeEditor`, a version change in `TextDiff` | A `<textarea>` for code, or a diff built from HTML strings |

## Seeing it

```bash
node scripts/story-shots.mjs --story examples/shell/story.tsx --out /tmp/shots
```

shoots the full shell in every theme at 1440×900 and 400×860
(`--click 'button[aria-label="Open menu"]' --suffix drawer` for the
drawer, `--fill 'input[role=combobox]' --text e --suffix search` for the
search, `--tailwind` to draw the Terminal* components through Tailwind
mapped to the `--m-*` variables). Examples hold sample data only: no product addresses, accounts or
keys.
