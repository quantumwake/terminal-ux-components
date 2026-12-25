# Changelog

The full notes for each version are in `docs/STYLE-GUIDE.md`, "Changes in
X.Y.Z". This file lists what a host must do when it upgrades.

## 0.24.0

- **`TerminalButton` is `type="button"` by default.** Before, it had no
  type, so inside a `<form>` a press on any TerminalButton submitted the
  form. A page that relied on that gives its send button `type="submit"`
  (or `form="<id>"` with `type="submit"` from outside the form). StateFS's
  UI has no `<form>` with a TerminalButton in it.
- **Quiet text is lighter in eight themes** (StateFS shares these
  tokens). `textQuiet`, and `textFaint` in BBS and Red October, now read at
  4.5:1 on every surface the library draws text on; before, 11-12 px
  labels were 3.36-4.41:1 at their lowest (axe in Chromium: 3.82-4.34:1 in
  slate, dusk, tide, bbs, phosphor and october). Paper and Linen do not
  change. A host with no theme set also gets the new Oxide value: it is
  the library fallback, `var(--studio-text-quiet, #938b82)` (before
  `#8a8178`). A host that pins these colours itself keeps its own. The
  thread position in `ThreadRow` is now `textQuiet` (it was `textDim`, as
  low as 1.94:1). "Lowest" is
  the lowest ratio over `ground`, `header`, `panel`, `card`, `selected`,
  `segment`, `rowSelected`, `inspector`, `track`, `paneFocus`,
  `activeSurface` and `waitingSurface`:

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

- **CodeMirror is an optional peer dependency.** A page that uses
  `@quantumwake/terminal-ux-components/code-editor` installs
  `@codemirror/state @codemirror/view @codemirror/commands
  @codemirror/language @codemirror/lint @codemirror/search
  @codemirror/lang-json @codemirror/legacy-modes @lezer/highlight`. A page
  that does not use it installs nothing more.
- New, opt-in: `ToastProvider`/`useToast`, `SchemaForm`, `CodeEditor`
  (`/code-editor`), `TextDiff`, `FileTree`, `OrganizationSwitcher`; `id`,
  `name`, `required` and `aria-*` on `TerminalInput` and `TerminalSelect`;
  seven theme tokens for code and diff colours.
