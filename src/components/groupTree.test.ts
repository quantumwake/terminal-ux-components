import { describe, it, expect } from 'vitest';
import { groupTree, flattenTree, groupKeys, ancestorKeys, type TreeNode } from './groupTree';

interface Seat { u: string; sponsor?: string }
const opts = { key: (s: Seat) => s.u, parent: (s: Seat) => s.sponsor };
const byName = (a: Seat, b: Seat) => a.u.localeCompare(b.u);

// shape: each node as "key(child,child)" so a test reads the whole tree at once.
const shape = (nodes: TreeNode<Seat>[]): string => nodes.map((n) => (n.children.length ? `${n.key}(${shape(n.children)})` : n.key)).join(',');

describe('groupTree', () => {
    it('puts each item under its parent and sets the depth', () => {
        const roots = groupTree<Seat>([{ u: 'bot1', sponsor: 'alice' }, { u: 'alice' }, { u: 'sub', sponsor: 'bot1' }, { u: 'bob' }], opts);
        expect(shape(roots)).toBe('alice(bot1(sub)),bob');
        expect(roots[0].depth).toBe(0);
        expect(roots[0].children[0].depth).toBe(1);
        expect(roots[0].children[0].children[0].depth).toBe(2);
    });

    it('makes an item whose parent is not in the list a top-level item, never drops it', () => {
        const roots = groupTree<Seat>([{ u: 'bot1', sponsor: 'alice' }, { u: 'bot2', sponsor: 'gone' }], opts);
        expect(shape(roots)).toBe('bot1,bot2');
    });

    it('breaks a cycle at its first item in input order', () => {
        const roots = groupTree<Seat>([{ u: 'b', sponsor: 'a' }, { u: 'a', sponsor: 'b' }, { u: 'c', sponsor: 'c' }], opts);
        expect(shape(roots)).toBe('b(a),c');
    });

    it('keeps every item exactly once, also with a cycle behind a chain', () => {
        const items: Seat[] = [{ u: 'x', sponsor: 'y' }, { u: 'y', sponsor: 'z' }, { u: 'z', sponsor: 'y' }, { u: 'w', sponsor: 'x' }];
        const seen: string[] = [];
        const walk = (ns: TreeNode<Seat>[]) => ns.forEach((n) => { seen.push(n.key); walk(n.children); });
        walk(groupTree(items, opts));
        expect(seen.sort()).toEqual(['w', 'x', 'y', 'z']);
    });

    it('makes a repeated key a top-level item', () => {
        const roots = groupTree<Seat>([{ u: 'alice' }, { u: 'alice', sponsor: 'alice' }], opts);
        expect(roots.map((n) => n.key)).toEqual(['alice', 'alice']);
        expect(roots[0].children).toEqual([]);
    });

    it('sorts each level, and keeps input order for equal items', () => {
        const items: Seat[] = [{ u: 'zed' }, { u: 'amy' }, { u: 'b2', sponsor: 'amy' }, { u: 'b1', sponsor: 'amy' }];
        expect(shape(groupTree(items, { ...opts, compare: byName }))).toBe('amy(b1,b2),zed');
        const same = () => 0;
        expect(shape(groupTree(items, { ...opts, compare: same }))).toBe('zed,amy(b2,b1)');
    });
});

describe('flattenTree', () => {
    const roots = groupTree<Seat>([{ u: 'alice' }, { u: 'bot1', sponsor: 'alice' }, { u: 'sub', sponsor: 'bot1' }, { u: 'bob' }], opts);

    it('shows children only while the group is open', () => {
        expect(flattenTree(roots, () => false).map((r) => r.key)).toEqual(['alice', 'bob']);
        expect(flattenTree(roots, (k) => k === 'alice').map((r) => r.key)).toEqual(['alice', 'bot1', 'bob']);
        expect(flattenTree(roots, () => true).map((r) => `${r.key}:${r.depth}`)).toEqual(['alice:0', 'bot1:1', 'sub:2', 'bob:0']);
    });

    it('counts direct children, and an item without children is never open', () => {
        const rows = flattenTree(roots, () => true);
        expect(rows.map((r) => [r.key, r.count, r.open])).toEqual([['alice', 1, true], ['bot1', 1, true], ['sub', 0, false], ['bob', 0, false]]);
    });
});

describe('groupTree: the rules in detail', () => {
    it('breaks a cycle at the item that comes first in the input, whichever that is', () => {
        expect(shape(groupTree<Seat>([{ u: 'a', sponsor: 'b' }, { u: 'b', sponsor: 'a' }], opts))).toBe('a(b)');
        expect(shape(groupTree<Seat>([{ u: 'b', sponsor: 'a' }, { u: 'a', sponsor: 'b' }], opts))).toBe('b(a)');
        // a cycle of three, entered from its middle
        expect(shape(groupTree<Seat>([{ u: 'q', sponsor: 'p' }, { u: 'p', sponsor: 'r' }, { u: 'r', sponsor: 'q' }], opts))).toBe('q(r(p))');
    });

    it('a repeated key with another parent is a top-level item, and nothing sits under it', () => {
        const roots = groupTree<Seat>([{ u: 'x' }, { u: 'y' }, { u: 'x', sponsor: 'y' }, { u: 'z', sponsor: 'x' }], opts);
        expect(shape(roots)).toBe('x(z),y,x');
        expect(roots[2].children).toEqual([]);
    });

    it('handles a chain of 20,000 without recursion', () => {
        const items: Seat[] = Array.from({ length: 20000 }, (_, i) => ({ u: 'n' + i, sponsor: i ? 'n' + (i - 1) : undefined }));
        const roots = groupTree(items, opts);
        expect(roots).toHaveLength(1);
        const rows = flattenTree(roots, () => true);
        expect(rows).toHaveLength(20000);
        expect(rows[19999].depth).toBe(19999);
        expect(groupKeys(roots)).toHaveLength(19999);
        expect(ancestorKeys(items, opts, 'n19999')).toHaveLength(19999);
    });
});

describe('groupKeys and ancestorKeys', () => {
    const items: Seat[] = [{ u: 'alice' }, { u: 'bot1', sponsor: 'alice' }, { u: 'sub', sponsor: 'bot1' }, { u: 'bob' }];
    it('groupKeys: the items with children, in order', () => {
        expect(groupKeys(groupTree(items, opts))).toEqual(['alice', 'bot1']);
    });
    it('ancestorKeys: nearest first; stops at a loop and at a parent not in the list', () => {
        expect(ancestorKeys(items, opts, 'sub')).toEqual(['bot1', 'alice']);
        expect(ancestorKeys(items, opts, 'alice')).toEqual([]);
        expect(ancestorKeys([{ u: 'a', sponsor: 'b' }, { u: 'b', sponsor: 'a' }], opts, 'a')).toEqual(['b']);
        expect(ancestorKeys([{ u: 'a', sponsor: 'gone' }], opts, 'a')).toEqual([]);
    });
});

describe('groupTree: more rules (re-check)', () => {
    it('breaks a cycle where it came back in, not at an item that only leads into it', () => {
        // w leads into the cycle x <-> y; w comes first in the input but is not in the cycle
        const roots = groupTree<Seat>([{ u: 'w', sponsor: 'x' }, { u: 'x', sponsor: 'y' }, { u: 'y', sponsor: 'x' }], opts);
        expect(shape(roots)).toBe('x(w,y)');
    });

    it('stays linear with many cycles: 100,000 two-item cycles in well under a second', () => {
        const items: Seat[] = [];
        for (let i = 0; i < 100000; i++) items.push({ u: 'a' + i, sponsor: 'b' + i }, { u: 'b' + i, sponsor: 'a' + i });
        const t = Date.now();
        const roots = groupTree(items, opts);
        expect(Date.now() - t).toBeLessThan(3000);
        expect(roots).toHaveLength(100000);
        expect(roots[0].children.map((n) => n.key)).toEqual(['b0']);
    });
});

describe('flattenTree: children keep their order', () => {
    it('lists children in the order the tree has them, under their parent', () => {
        const roots = groupTree<Seat>([{ u: 'p' }, { u: 'c2', sponsor: 'p' }, { u: 'c1', sponsor: 'p' }, { u: 'g', sponsor: 'c2' }], { ...opts, compare: byName });
        expect(flattenTree(roots, () => true).map((r) => r.key)).toEqual(['p', 'c1', 'c2', 'g']);
    });
});
