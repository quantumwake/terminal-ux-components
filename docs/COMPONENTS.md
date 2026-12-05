# Component reference

Deep notes on the components with the most behaviour. The README is the
front door (install, setup, quick start, catalog); the
[style guide](STYLE-GUIDE.md) has the tokens, themes and the shell
components' props. Every prop named here exists in `src/`; the TypeScript
types in `dist/index.d.ts` are the full API.

- [`TerminalTable`](#terminaltable)
- [`TerminalTransferList`](#terminaltransferlist)
- [`TerminalSplit`](#terminalsplit)
- [`TerminalTabViewSection`](#terminaltabviewsection)
- [`TerminalMeter`](#terminalmeter)
- [`useFullscreen`](#usefullscreen)
- [`TerminalDialog` and `TerminalDialogConfirmation`](#terminaldialog-and-terminaldialogconfirmation)

## `TerminalTable`

The inline data table (members, nodes, query results). Selection, sorting
and paging are all **optional** and **controlled**: the table never owns
any of them. Pass none of them and you get the plain table: one scrolling
`<div>`, no tab stop, no checkbox column, no footer.

```tsx
<TerminalTable
  columns={[
    { key: 'name', label: 'Name', sortable: true },
    { key: 'size', label: 'Size', align: 'right', width: 96, mono: true },
  ]}
  rows={pageOfRows}
  rowKey={(row) => row.id}

  // Paging: server-driven, controlled. `page` is 0-based.
  page={page}
  pageSize={pageSize}
  total={total}              // omit when unknown: footer shows "N–M", Last is hidden
  hasMore={hasMore}          // used instead of `total` to enable/disable Next
  onPageChange={setPage}
  pageSizeOptions={[25, 50, 100]}
  onPageSizeChange={setPageSize}

  // Selection: controlled, survives paging (keep the same Set while
  // swapping `rows` for a new page).
  selectedKeys={selected}
  onSelectionChange={setSelected}
  isRowSelectable={(row) => !row.locked}
  selectionDisabledReason={(row) => (row.locked ? 'locked' : undefined)}

  // Sorting: controlled; provide both halves.
  sort={sort}                // { key: 'name', direction: 'asc' | 'desc' }
  onSortChange={setSort}

  loading={isFetching}       // dims the current `rows` instead of collapsing the table
  error={fetchError}
  onRetry={refetch}
/>
```

**Looks.** `look="terminal"` (the default) is the dense mono table drawn
with the host's Tailwind `midnight-*` classes. `look="studio"` is drawn
entirely from the `--studio-*` variables (no Tailwind needed): Sans rows
with room, a header band on `card`, a `rule` between rows, hover and an
active row on the background ladder, inside a framed `panel`
(`framed={false}` drops the frame when it sits in a `ContentPanel`).
Studio-only extras: `activeKey` (the row open in an inspector: `selected`
background, accent bar, `aria-current`), a column's `mono` (Plex Mono,
tabular figures), and `stack` (default `true`): below 600px of the table's
own width each row becomes a stacked item, the first column as its heading
and the rest as "label  value" lines. `dense` defaults to `true` for the
terminal look and `false` for the studio look.

- A header checkbox selects/deselects every **selectable** row on the
  **current page only** (tri-state when the page is partially selected);
  shift-click a row checkbox to select the range between it and the
  last-clicked row, within the page, skipping rows `isRowSelectable`
  rejects. The range anchor is dropped when the page changes.
- Keys are compared as strings. `rowKey` may return any `React.Key`; for
  selection it must be globally stable, not merely stable within a page.
  Without `rowKey` the row index is used.
- Paging edges: with `total` unknown, Next follows `hasMore` and Last is
  hidden. If `total` shrinks below the current page, the table calls
  `onPageChange` **once** with the last valid page (a host that ignores it
  is not looped over). A page-size change keeps the first visible row in
  view: the new page is `floor(firstIndex / newSize)`.
- `loading` dims the current rows in place rather than collapsing the
  table; `error` + `onRetry` replace the body with a message and a retry
  button. `empty` is rendered as a full-width row when `rows` is empty.
- Keyboard (only when selection or paging is on): the table is ONE tab
  stop. ArrowUp/ArrowDown move a roving focus (`aria-activedescendant`),
  Home/End jump to the first/last row, Space toggles the focused row's
  selection, PageUp/PageDown change the page. Focus never falls into a
  hole when rows are removed under it.
- Row checkboxes are labelled with the row (`Select <name>`); `rowLabel`
  sets that text when the first column isn't plain text.
- `onRowClick(row, index)`; `rowClassName(row, index)` adds classes per
  row; `rowActions(row, index)` renders a trailing, unlabeled cell (icon
  buttons, a menu trigger).
- `column.render(row, index)` renders a cell (default
  `String(row[key] ?? '—')`); `column.className` / `headerClassName` add
  classes.
- `truncate` (table-wide) or `column.truncate` elides a cell with `…` and
  a `title`. **Default off**: without it, wide tables scroll sideways
  inside the component's frame.
- `headerClassName` replaces the `<thead>` background, `footerClassName`
  adds to the pager band, for hosts putting the table inside their own
  panel.
- `stickyHeader` and `maxHeight` (scrolls inside the component, never the
  page).

## `TerminalTransferList`

The classic two-pane "available → chosen" control, built on
`TerminalTable` for the left pane. Paging and filtering of the available
rows stay entirely with the host, passed straight through via `table`, and
this component wires the table's selection to a host-held `chosen` list.

It is a **fixed-height workbench**: `height` (default `28rem`, any CSS
length) is the whole component, both panes fill it and scroll inside
themselves, and nothing here grows the page, whether `chosen` holds three
ids or fifty thousand.

```tsx
<TerminalTransferList
  filterBar={<MyFilterBar value={q} onChange={setQ} />}
  table={{
    columns: [{ key: 'name', label: 'Name' }],
    rows: pageOfAvailableRows,
    rowKey: (row) => row.id,         // must return a string here
    page, pageSize, total, onPageChange: setPage,
    loading, error, onRetry,
  }}
  toItem={(row) => ({ label: row.name, sublabel: row.email, meta: row.size })}

  selectedKeys={selected}
  onSelectedKeysChange={setSelected}

  chosen={chosen}                     // TerminalTransferListItem[]: { key, label, sublabel?, meta?, text? }
  onChosenChange={setChosen}

  height="32rem"

  onAddAllMatching={async () => {
    const ids = await fetchAllMatchingIds(q);           // may reject: shown inline
    return ids.map((id) => ({ key: id, label: labelFor(id) }));
  }}
/>
```

- **Selection survives paging.** The host owns `selectedKeys`, but "add
  selected →" needs the ROW behind each key and rows from other pages are
  not in memory. Every row rendered while it was selected is cached
  (key → row); "add selected" reads that cache first, then `resolveRow` if
  you gave one. A key that still can't be resolved **stays selected** and
  the component says so inline ("3 selected rows could not be added"); it
  never drops a selection silently.
- **`onAddAllMatching`** may be sync or async and may return items or
  nothing: items are merged into `chosen` via `onChosenChange`
  (de-duplicated by key, existing order kept, new items appended in
  arrival order); `void` means the consumer updated `chosen` itself. Every
  button is disabled while it runs, and a rejected promise is caught and
  shown inline rather than escaping.
- Middle buttons: "add selected →", "add page →" (skipping rows already
  chosen), "add all matching →" (hidden when the prop is absent), "←
  remove selected", "← clear". Each carries an `aria-label` with its count
  ("add 3 selected to the chosen list").
- A row already in `chosen` renders dimmed and unselectable in the left
  table. `isRowSelectable` / `selectionDisabledReason` / `rowKey` /
  `maxHeight` / `className` are owned by this component and are not part
  of `table` (except `rowKey`, which `table` must supply as
  `(row) => string`).
- Chosen rows are **one line**: label, dimmed truncated sublabel,
  right-aligned `meta`. Pass `twoLine` for label over sublabel. Rows are
  keyed and memoised, so one toggle in a 5,000-row list touches one row.
  No virtualisation dependency: rendering is capped (`chosenRenderCap`,
  default 500) with a "showing first N of M" note. Give an item `text`
  when its `label` is not a plain string, so the chosen-pane filter
  (`chosenFilterPlaceholder`) still matches it.
- Layout: the left pane takes the remaining width, the right pane about
  2/5 with a minimum. Below `md` the panes stack and the buttons become a
  horizontal row between them, `height` capping each pane.

## `TerminalSplit`

Any number of panes, side by side or stacked, with a draggable divider
between each pair. Dragging a divider trades space between the two panes
next to it only.

```tsx
<div style={{ height: '100%', display: 'grid' }}>   {/* the split has no size of its own */}
  <TerminalSplit
    direction="horizontal"          // or "vertical" (stacked)
    sizes={sizes}                   // optional: controlled fractions, one per pane, summing to 1
    onSizesChange={setSizes}
    minSize={160}                   // px, default 120
    look="studio"                   // 1px splitter line + accent grip; or dividerClassName for your own
    dividerLabels={['Resize the sources', 'Resize the inspector']}
  >
    {panes.map((p) => <Pane key={p.id} {...p} />)}
  </TerminalSplit>
</div>
```

- **Sizing.** The root is a flex box with no height or width of its own:
  give it one (a `display: grid` parent stretches it both ways, or pass
  `className="h-full w-full"` with Tailwind). Each pane wrapper is itself
  a flex container, so a pane's child takes `flex: 1` (and
  `minWidth: 0`) to fill it.
- Uncontrolled by default (equal shares, or `defaultSizes`); pass `sizes`
  to drive it from the host. When the pane count changes and the sizes no
  longer fit, it falls back to equal shares.
- Dividers are `role="separator"`: arrow keys move a focused divider by
  2%, and a double-click evens its two panes out. `dividerLabels[i]` names
  the divider after pane `i` for screen readers (default "resize panes").
- `dividerSize` sets the divider thickness (default 6px); a small value (1,
  say) gives hairline dividers.
- Layout is inline styles, so it works under any stylesheet. Without
  `look="studio"` the divider uses the midnight Tailwind classes; hosts
  with their own palette pass `dividerClassName` (and `paneClassName` for
  the pane wrappers, looks only).
- `collapsed`: one flag per pane, to hide a sidebar or a panel without
  losing it. A collapsed pane takes no room but **stays mounted**, so its
  scroll position, drafts and open streams survive; the others share the
  room, dividers are drawn only between panes still showing, and the
  collapsed pane's size is kept, so expanding puts it back. Hidden panes
  are marked `data-collapsed` and `aria-hidden` and are out of the tab
  order. A flag list of the wrong length is ignored.

```tsx
const [sidebarOpen, setSidebarOpen] = useState(true);
<TerminalSplit sizes={[0.22, 0.78]} collapsed={[!sidebarOpen, false]}>
  <Sidebar />
  <Main />
</TerminalSplit>
```

## `TerminalTabViewSection`

A collapsible, titled group of items (an inspector's sections).
Uncontrolled by default (starts open, manages its own open/closed state);
pass `collapsed` to drive it from the host instead.

```tsx
const items = {
  summary: { content: <Summary /> },
  logs: { title: 'Logs', content: <Logs /> },
};

<TerminalTabViewSection
  title="Applications"
  items={items}                       // a Record<string, { title?, content? }>, not an array
  count={Object.keys(items).length}
  collapsed={collapsed}               // omit for uncontrolled (then `defaultCollapsed` sets the start)
  onToggle={setCollapsed}
  footer={<ShowMoreButton />}
  look="studio"
/>
```

- `defaultCollapsed`: initial state when uncontrolled (default: open).
- `collapsed`: controlled state; once passed, the section never changes it
  on its own, so the host must update it from `onToggle`.
- `onToggle(collapsed)`: called with the state a header click asks for,
  in both controlled and uncontrolled use.
- `count`: an optional count beside the title. `footer`: rendered after
  the items, e.g. a "show more" row.
- `depth` (0, 1, 2…) or `sub` (= depth 2) sets the heading level.
- `look`: `'terminal'` (default) draws mono headers with `#` / `##` / `-`
  markers through Tailwind; `'studio'` draws Sans headers from the
  `--studio-*` variables: a 14/600 title on a `card` band at the top
  level, a small uppercase label below it.
- The header is a real `<button>` with `aria-expanded`, so it is keyboard
  reachable and toggles on Enter/Space.

## `TerminalMeter`

A horizontal meter for a ratio in `[0, 1]`: disk/memory usage, quota
consumed. Values outside the range are clamped for display; an absent
(`undefined` or `NaN`) value renders an em dash and an empty bar, never
0%.

```tsx
<TerminalMeter
  label="Memory"
  value={usedBytes / totalBytes}
  caption={`${formatGiB(usedBytes)} / ${formatGiB(totalBytes)}`}
  threshold={0.85}
/>
```

- `threshold`: a tick mark at that ratio; the bar switches to the theme's
  warning colour once `value` reaches it.
- `size`: `'small' | 'medium'` (default `'medium'`).
- `showPercent`: renders `NN%` after the bar (default `true`); the percent
  is still reflected in `aria-label` even when hidden.
- Renders with `role="meter"` and `aria-valuenow` / `aria-valuemin` /
  `aria-valuemax`.

## `useFullscreen`

A hook over the browser's Fullscreen API, for the whole page or for one
element (`useFullscreen(ref)`).

```tsx
const full = useFullscreen();
<button onClick={full.toggle}>{full.active ? 'exit' : 'full screen'}</button>
```

- Returns `{ active, supported, enter, exit, toggle }`. `active` follows
  the browser's own state, so it turns false when the user presses Escape.
- Browsers grant full screen only inside a user gesture such as a click,
  and some embedded views do not have it at all. `enter` and `toggle`
  resolve to whether it worked and never throw, so the host can fall back
  to its own full-window layout when they resolve false.

## `CodeSnippets`

One task written several ways, one tab each, with a copy button for the
tab in view. Use it for "how do I connect" panels.

```tsx
<CodeSnippets label="Connect" snippets={[
  { id: 'cli', label: 'statefs CLI', code: "statefs login --api-key --directory https://directory.example.com", note: 'Paste the key when asked.' },
  { id: 'python', label: 'Python', code: 'from statefs_client import Client\nclient = Client("https://directory.example.com")' },
]} />
```

- Top to bottom: the tab strip, the code well (the `terminal` surface), then
  the tab's `note` on the left and **Copy** on the right. The strip wraps at
  phone width; a long line scrolls inside the well, not the page.
- `value` and `onChange` make it controlled; without `value` the first tab
  opens. An unknown `value` falls back to the first tab.
- Arrow keys, Home and End move along the strip (the WAI-ARIA tabs pattern).
- Copy writes `code` exactly. Where the clipboard is refused (an insecure
  context) it selects the code instead.
- One snippet draws no tab strip; none draws nothing.
- The host owns the text. A snippet may hold a secret the host shows once;
  the component stores and logs nothing.

## `TerminalDialog` and `TerminalDialogConfirmation`

Both are built on `@headlessui/react`'s `Dialog` (focus trap, Escape and
backdrop close, portal).

```tsx
<TerminalDialog isOpen={open} onClose={() => setOpen(false)} title="Rename namespace" width="30rem">
  …your form and buttons…
</TerminalDialog>
```

- `width` takes Tailwind classes (`'w-full max-w-2xl'`) or a CSS length
  (`'30rem'`, `'640px'`, `'min(90vw, 40rem)'`); a length is applied inline
  and capped at the viewport. Default 28rem, full width on a phone.
- `TerminalDialogConfirmation` takes `title`, `content`, `onAccept`,
  `onCancel` and `onClose`, and draws two fixed buttons labelled
  **Discard** and **Confirm**; either one calls its handler and then
  `onClose`. For other labels or a danger button, compose `TerminalDialog`
  with your own `TerminalButton`s (as `examples/showcase` does).
