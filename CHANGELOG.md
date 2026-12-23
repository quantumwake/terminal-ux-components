# Changelog

The full notes for each version are in `docs/STYLE-GUIDE.md`, "Changes in
X.Y.Z". This file lists what a host must do when it upgrades.

## 0.24.0

- **`TerminalButton` is `type="button"` by default.** Before, it had no
  type, so inside a `<form>` a press on any TerminalButton submitted the
  form. A page that relied on that gives its send button `type="submit"`
  (or `form="<id>"` with `type="submit"` from outside the form). StateFS's
  UI has no `<form>` with a TerminalButton in it.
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
