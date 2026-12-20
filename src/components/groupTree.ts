// groupTree.ts builds a list's tree from parent keys, for a list that shows
// items under the item they belong to: an agent seat under the person that
// sponsors it, a task under its parent. ListGroup (cards) and TerminalTable
// (`rowDepth`, `rowGroup`) draw the result.
//
// The rules:
//   - An item whose parent is in the list sits under that parent.
//   - An item whose parent is not in the list (a filter hid it, or it is
//     not loaded) is a top-level item. Nothing is dropped.
//   - A cycle (a under b, b under a) is broken at the first item of the
//     cycle in input order, which becomes a top-level item.
//   - Each level is sorted with `compare`. The sort is stable: equal items
//     keep their input order, so a list does not move between renders.
//
// flattenTree turns the tree into the rows to show: a row's children follow
// it only while its group is open.

export interface TreeNode<T> {
    item: T;
    key: string;
    /** 0 for a top-level item, 1 for its children, and so on. */
    depth: number;
    children: TreeNode<T>[];
}

export interface GroupTreeOptions<T> {
    /** The item's own key. Keys must be unique; a repeated key is a top-level item. */
    key: (item: T) => string;
    /** The parent's key, or empty for a top-level item. */
    parent: (item: T) => string | null | undefined;
    /** The order inside each level. Without it, input order. */
    compare?: (a: T, b: T) => number;
}

export function groupTree<T>(items: readonly T[], { key, parent, compare }: GroupTreeOptions<T>): TreeNode<T>[] {
    const nodes = items.map((item) => ({ item, key: String(key(item)), depth: 0, children: [] as TreeNode<T>[] }));
    const byKey = new Map<string, TreeNode<T>>();
    const repeated = new Set<TreeNode<T>>();
    for (const node of nodes) {
        if (byKey.has(node.key)) repeated.add(node);
        else byKey.set(node.key, node);
    }

    const parentOf = new Map<TreeNode<T>, TreeNode<T>>();
    for (const node of nodes) {
        if (repeated.has(node)) continue;
        const p = parent(node.item);
        const up = p ? byKey.get(String(p)) : undefined;
        if (!up || up === node) continue;
        parentOf.set(node, up);
    }

    // A node is reachable when its parent chain ends at a top-level node.
    // Walk each chain once; a chain that comes back to itself is a cycle,
    // broken at the first of its nodes in input order.
    // Each node is walked once: the work is linear, also with many cycles.
    const place = new Map<TreeNode<T>, number>(nodes.map((n, i) => [n, i]));
    const state = new Map<TreeNode<T>, 'walking' | 'done'>();
    for (const start of nodes) {
        const chain: TreeNode<T>[] = [];
        const at0 = new Map<TreeNode<T>, number>();
        let at: TreeNode<T> | undefined = start;
        while (at && !state.has(at)) {
            state.set(at, 'walking');
            at0.set(at, chain.length);
            chain.push(at);
            at = parentOf.get(at);
        }
        if (at && state.get(at) === 'walking') {
            // The cycle is the end of the chain from where it came back in;
            // the nodes before that only lead into it.
            let first = at;
            for (let i = at0.get(at)!; i < chain.length; i++) if (place.get(chain[i])! < place.get(first)!) first = chain[i];
            parentOf.delete(first);
        }
        for (const n of chain) state.set(n, 'done');
    }

    const roots: TreeNode<T>[] = [];
    for (const node of nodes) {
        const up = parentOf.get(node);
        if (up) up.children.push(node);
        else roots.push(node);
    }

    // Sort each level and set the depths with a stack, not recursion, so a
    // chain of any length does not overflow the call stack.
    const levels: Array<[TreeNode<T>[], number]> = [[roots, 0]];
    while (levels.length) {
        const [list, depth] = levels.pop()!;
        if (compare) list.sort((a, b) => compare(a.item, b.item));
        for (const node of list) {
            node.depth = depth;
            if (node.children.length) levels.push([node.children, depth + 1]);
        }
    }
    return roots;
}

export interface FlatRow<T> {
    item: T;
    key: string;
    depth: number;
    /** How many items sit directly under this one. */
    count: number;
    /** Its group shows: `isOpen(key)` and it has children. */
    open: boolean;
}

/** The rows to show, in order: a row's children follow it only while its group is open. */
export function flattenTree<T>(roots: readonly TreeNode<T>[], isOpen: (key: string) => boolean): FlatRow<T>[] {
    const out: FlatRow<T>[] = [];
    // Depth first, in order, with a stack (see groupTree).
    const stack: TreeNode<T>[] = [...roots].reverse();
    while (stack.length) {
        const node = stack.pop()!;
        const open = node.children.length > 0 && isOpen(node.key);
        out.push({ item: node.item, key: node.key, depth: node.depth, count: node.children.length, open });
        if (open) for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
    return out;
}

/** The keys of the items that have children: the groups that can open. */
export function groupKeys<T>(roots: readonly TreeNode<T>[]): string[] {
    const out: string[] = [];
    const stack: TreeNode<T>[] = [...roots].reverse();
    while (stack.length) {
        const node = stack.pop()!;
        if (node.children.length) out.push(node.key);
        for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
    return out;
}

/**
 * The keys above an item, nearest first: the groups to open so that a link
 * to the item shows it. Stops at a loop and at a parent not in the list.
 */
export function ancestorKeys<T>(items: readonly T[], { key, parent }: Pick<GroupTreeOptions<T>, 'key' | 'parent'>, start: string): string[] {
    const byKey = new Map<string, T>();
    for (const item of items) if (!byKey.has(String(key(item)))) byKey.set(String(key(item)), item);
    const out: string[] = [];
    const seen = new Set<string>([start]);
    let at = byKey.get(start);
    while (at) {
        const up = parent(at);
        if (!up || seen.has(String(up)) || !byKey.has(String(up))) break;
        seen.add(String(up));
        out.push(String(up));
        at = byKey.get(String(up));
    }
    return out;
}
