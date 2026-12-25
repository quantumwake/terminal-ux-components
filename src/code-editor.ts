// @quantumwake/terminal-ux-components/code-editor: the code editor, on its
// own entry so that a page which does not edit code does not load
// CodeMirror. The CodeMirror packages are dependencies of this library
// with the ranges of terminal-ux-dashboard-components, so an app that has
// both gets one copy of each.
export { CodeEditor } from './components/CodeEditor';
export type { CodeEditorProps } from './components/CodeEditor';
export { CODE_LANGUAGES, isCodeLanguage, languageExtension, celLanguage, celParser } from './components/codeLanguages';
export type { CodeLanguage } from './components/codeLanguages';
export { placeProblem, jsonPointerRange } from './components/codeProblems';
export type { CodeProblem, CodeProblemSeverity, PlacedProblem } from './components/codeProblems';
