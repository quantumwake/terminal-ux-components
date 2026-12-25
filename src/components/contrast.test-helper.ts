// renderedContrast finds each piece of text a person sees in a rendered
// part, and the colour pair it is drawn in: the colour of its element (or
// the nearest ancestor that sets one) on the background of the nearest
// ancestor that sets one, with the theme's CSS variables resolved. jsdom
// has no layout, so axe cannot measure contrast there; this reads the same
// inline styles the browser paints. Text hidden from sight (the
// visually-hidden pattern, display none) is left out. Text that is
// aria-hidden is a mark (a + or − sign beside a word for screen readers):
// it is returned with `mark: true`, for the 3:1 of a graphic.

export interface TextPair {
    text: string;
    fg: string;
    bg: string;
    ratio: number;
    mark: boolean;
    element: HTMLElement;
}

type Rgba = [number, number, number, number];

function resolve(value: string, vars: Record<string, string>, depth = 0): string {
    const m = value.trim().match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
    if (!m || depth > 8) return value.trim();
    const own = vars[m[1]];
    return resolve(own ?? m[2] ?? '', vars, depth + 1);
}

function parse(colour: string): Rgba | null {
    const c = colour.trim().toLowerCase();
    let m = c.match(/^#([0-9a-f]{3})$/);
    if (m) return [...m[1]].map((h) => parseInt(h + h, 16)).concat(1) as Rgba;
    m = c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/);
    if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), m[2] ? parseInt(m[2], 16) / 255 : 1];
    m = c.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    if (c === 'transparent') return [0, 0, 0, 0];
    return null;
}

const over = (top: Rgba, under: Rgba): Rgba => {
    const a = top[3] + under[3] * (1 - top[3]);
    if (a === 0) return [0, 0, 0, 0];
    return [0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a).concat(a) as Rgba;
};

function luminance([r, g, b]: Rgba): number {
    const lin = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

const hex = (c: Rgba) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// jsdom drops `clip: rect(0 0 0 0)`, so the visually-hidden pattern is
// found by its 1px box with overflow hidden.
function hidden(el: HTMLElement): boolean {
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
        if (e.style.display === 'none' || (e.style.position === 'absolute' && e.style.width === '1px' && e.style.overflow === 'hidden')) return true;
    }
    return false;
}

// The background under an element: each ancestor's background, from the
// element out, blended until one is opaque; `base` under all of them.
function backgroundOf(el: HTMLElement, vars: Record<string, string>, base: string): Rgba {
    const layers: Rgba[] = [];
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
        const raw = e.style.backgroundColor || e.style.background;
        // No background ('none', a gradient or image is not read) lets the one under it show.
        if (!raw || raw === 'none') continue;
        const c = parse(resolve(raw, vars));
        if (!c) throw new Error(`renderedContrast: cannot read the background "${raw}"`);
        layers.push(c);
        if (c[3] === 1) break;
    }
    let out = parse(base)!;
    for (const l of layers.reverse()) out = over(l, out);
    return out;
}

function colourOf(el: HTMLElement, vars: Record<string, string>): Rgba {
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
        if (!e.style.color) continue;
        const c = parse(resolve(e.style.color, vars));
        if (!c) throw new Error(`renderedContrast: cannot read the colour "${e.style.color}"`);
        let opacity = 1;
        for (let o: HTMLElement | null = el; o; o = o.parentElement) if (o.style.opacity) opacity *= Number(o.style.opacity);
        return [c[0], c[1], c[2], c[3] * opacity];
    }
    throw new Error('renderedContrast: text with no colour');
}

export function renderedContrast(root: HTMLElement, vars: Record<string, string>, base: string): TextPair[] {
    const out: TextPair[] = [];
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = (n.textContent ?? '').replace(/\u00a0/g, ' ').trim();
        const el = n.parentElement;
        if (!text || !el || hidden(el) || el.closest('style,script')) continue;
        const bg = backgroundOf(el, vars, base);
        const fg = over(colourOf(el, vars), bg);
        const a = luminance(fg);
        const b = luminance(bg);
        out.push({ text, fg: hex(fg), bg: hex(bg), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), mark: el.closest('[aria-hidden="true"]') !== null, element: el });
    }
    return out;
}
