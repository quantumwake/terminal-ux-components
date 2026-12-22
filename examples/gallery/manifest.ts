// What the gallery says about each example. Stories are discovered on their
// own (examples/<id>/story.tsx, by import.meta.glob), so a new story shows
// up without an entry here; an entry only gives it a title, a sentence, a
// group and a layout. The components an example uses are read from its
// imports, never listed by hand.

export type Layout = 'full' | 'padded';

export interface ExampleMeta {
    title: string;
    description: string;
    group: string;
    /** 'full' fills the frame (a whole console); 'padded' sits the story on the ground with room round it. Default 'padded'. */
    layout?: Layout;
}

/** Group order in the side menu; a group not listed here comes last. */
export const GROUPS = ['Start here', 'Forms and data', 'Navigation', 'Agents and work', 'Messaging'];

export const MANIFEST: Record<string, ExampleMeta> = {
    showcase: {
        title: 'Console showcase',
        description: 'A full console: AppShell, TopMenu, SideMenu, StatusBar, a PageHeader, StatTiles, a studio-look TerminalTable with selection, sorting and paging, a settings form and a confirmation dialog.',
        group: 'Start here',
        layout: 'full',
    },
    shell: {
        title: 'Shell with windows',
        description: 'The console shell with CommandSearch in the side menu, a PanelGrid dashboard, a stacked chart in the series colours, and floating, resizable Windows in a WindowManager.',
        group: 'Start here',
        layout: 'full',
    },
    themes: {
        title: 'All ten themes',
        description: 'Every theme side by side, each tile a ThemeScope: the background ladder, text steps, accent, state dots, chart series, a ListRow and buttons.',
        group: 'Start here',
        layout: 'full',
    },
    forms: {
        title: 'Form controls',
        description: 'Inputs, native select with disabled options, headless dropdown and autocomplete, tag field, checkboxes, stacked toggles, slider, meters, a show-once secret, file upload and every button variant.',
        group: 'Forms and data',
        layout: 'full',
    },
    'studio-parts': {
        title: 'Studio parts',
        description: 'ToastProvider, SchemaForm from a JSON Schema, CodeEditor (CEL, with a problem), TextDiff of two versions, FileTree and OrganizationSwitcher with a find field.',
        group: 'Forms and data',
        layout: 'full',
    },
    'transfer-list': {
        title: 'Transfer list',
        description: 'TerminalTransferList over a paged, filtered source of 240 rows: selection that survives paging, add page, and an async "add all matching".',
        group: 'Forms and data',
        layout: 'full',
    },
    workbench: {
        title: 'Split-pane workbench',
        description: 'TerminalSplit with studio dividers and a collapsible pane, a TerminalTabView of query tabs over a terminal-look TerminalTable, and an inspector of TerminalTabViewSections.',
        group: 'Forms and data',
        layout: 'full',
    },
    'row-table': {
        title: 'Selectable row table',
        description: 'SelectableRowTable: a grid-template table with one selected row, agent badges and state dots.',
        group: 'Forms and data',
    },
    'filter-chips': {
        title: 'Filter chips',
        description: 'FilterChips: one pill per filter with its count, the chosen one ringed in the accent.',
        group: 'Forms and data',
    },
    'list-picker': {
        title: 'List picker',
        description: 'ListPicker: a search box over one card per item, the chosen one ringed, and an action at the foot.',
        group: 'Forms and data',
    },
    'app-header': {
        title: 'App header',
        description: 'AppHeader: the large product header with an organization chip, section navigation and a primary action.',
        group: 'Navigation',
    },
    'board4-header': {
        title: 'App header with a person',
        description: 'AppHeader with a signed-in person chip and a different section selected.',
        group: 'Navigation',
    },
    'project-tabs': {
        title: 'Segmented tabs',
        description: 'SegmentedNav in its small size: a page’s own tabs, right-aligned.',
        group: 'Navigation',
    },
    'agent-badge': {
        title: 'Agent badge',
        description: 'AgentBadge: an agent’s initials on its job’s tint.',
        group: 'Agents and work',
    },
    'person-badge': {
        title: 'Person badge',
        description: 'PersonBadge: a person’s initials on the person tint; round where an agent is square.',
        group: 'Agents and work',
    },
    'agent-state': {
        title: 'Agent states',
        description: 'Every AgentState (starting, thinking, working, listening, waiting, gone) as a dot and a word, with motion, inside a presence list and a machine card.',
        group: 'Agents and work',
    },
    'status-dot': {
        title: 'Status dot',
        description: 'StatusDot: a state as a dot and its name.',
        group: 'Agents and work',
    },
    'status-ring': {
        title: 'Status ring',
        description: 'StatusDot with no colour: a dashed ring for "not listening".',
        group: 'Agents and work',
    },
    'machine-card': {
        title: 'Machine card (cloud)',
        description: 'MachineCard for a cloud machine with two shells to pick from and its actions.',
        group: 'Agents and work',
    },
    'machine-card-connected': {
        title: 'Machine card (connected)',
        description: 'MachineCard for a connected computer whose agent has gone, with no actions.',
        group: 'Agents and work',
    },
    inspector: {
        title: 'Agent inspector',
        description: 'Inspector: the selected agent, the work it claimed, its live terminal and its latest posts.',
        group: 'Agents and work',
    },
    'work-inspector': {
        title: 'Work inspector',
        description: 'WorkInspector: a work item’s stage, objective, checks to move on and its trail.',
        group: 'Agents and work',
    },
    'work-card': {
        title: 'Work card',
        description: 'WorkCard: one item on a board lane, with its kind, owner and flags.',
        group: 'Agents and work',
    },
    'swim-lanes': {
        title: 'Swim lanes',
        description: 'SwimLanes: a board of stages, each a lane of WorkCards, one selected.',
        group: 'Agents and work',
    },
    workflow: {
        title: 'Workflow',
        description: 'WorkflowList: milestones and their stages, each with its check and who works it.',
        group: 'Agents and work',
    },
    milestone: {
        title: 'Milestone strip',
        description: 'MilestoneStrip: a locked milestone row with its check.',
        group: 'Agents and work',
    },
    'gate-list': {
        title: 'Gate list',
        description: 'GateList: what a card needs to leave each stage, met or not, with notes.',
        group: 'Agents and work',
    },
    'project-members': {
        title: 'Project members',
        description: 'Panel, MemberRow, PersonBadge and AgentBadge: people and agents side by side.',
        group: 'Agents and work',
    },
    channel: {
        title: 'Channel rail',
        description: 'ChannelRail: a project’s channels with unread counts.',
        group: 'Messaging',
    },
    'channels-panel': {
        title: 'Channels panel',
        description: 'Panel, ChannelRow, ActionBox and Notice: a channel list, an invitation to add one, and what a change will do before it is saved.',
        group: 'Messaging',
    },
    composer: {
        title: 'Composer',
        description: 'Composer: the post box with its kind picker.',
        group: 'Messaging',
    },
    'post-item': {
        title: 'Post',
        description: 'PostItem: one post with its kind pill.',
        group: 'Messaging',
    },
    'thread-row': {
        title: 'Thread',
        description: 'ThreadRow: a post with its replies opened in place and the reply field under them.',
        group: 'Messaging',
    },
    'thread-row-empty': {
        title: 'Thread with no replies',
        description: 'ThreadRow opened with no replies yet: the reply field ready for the first one.',
        group: 'Messaging',
    },
    'rail-list': {
        title: 'Channel rail list',
        description: 'RailList: the work open on a channel and who hears it.',
        group: 'Messaging',
    },
    'presence-list': {
        title: 'Presence list',
        description: 'PresenceList: who is here now and who was recently, with busy states.',
        group: 'Messaging',
    },
};
