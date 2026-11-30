import { describe, expect, it } from 'vitest';
import { placeMenu } from './menuPlacement';

const viewport = { width: 1440, height: 900 };
// A button at the bottom right, as a status bar's theme switch.
const bottomRight = { top: 876, bottom: 896, left: 1300, right: 1380 };
// A button at the top left, as a top bar's chip.
const topLeft = { top: 8, bottom: 32, left: 20, right: 120 };

describe('placeMenu', () => {
    it('keeps the side asked for when the menu fits there', () => {
        const p = placeMenu(bottomRight, { placement: 'above', align: 'end', width: 248, maxHeight: 460, viewport });
        expect(p.side).toBe('above');
        expect(p.bottom).toBe(900 - 876 + 6);
        expect(p.maxHeight).toBe(460);
        expect(p.left).toBe(1380 - 248);
    });

    it('flips to the side with more room when the asked side is short', () => {
        const p = placeMenu(bottomRight, { placement: 'below', align: 'end', width: 248, maxHeight: 460, viewport });
        expect(p.side).toBe('above');
        const q = placeMenu(topLeft, { placement: 'above', align: 'start', width: 248, maxHeight: 460, viewport });
        expect(q.side).toBe('below');
        expect(q.top).toBe(32 + 6);
    });

    it('caps the height to the room on its side, so the list scrolls inside the window', () => {
        const short = { width: 1440, height: 400 };
        const p = placeMenu({ top: 376, bottom: 396, left: 1300, right: 1380 }, { placement: 'above', align: 'end', width: 248, maxHeight: 460, viewport: short });
        expect(p.side).toBe('above');
        expect(p.maxHeight).toBe(376 - 6 - 8);
        // its top edge stays inside the window
        expect(short.height - (p.bottom as number) - p.maxHeight).toBeGreaterThanOrEqual(8);
    });

    it('slides sideways to stay inside the viewport', () => {
        const atStart = placeMenu({ top: 400, bottom: 420, left: 2, right: 40 }, { placement: 'below', align: 'end', width: 248, maxHeight: 300, viewport });
        expect(atStart.left).toBe(8);
        const atEnd = placeMenu({ top: 400, bottom: 420, left: 1400, right: 1438 }, { placement: 'below', align: 'start', width: 248, maxHeight: 300, viewport });
        expect(atEnd.left + atEnd.width).toBe(1440 - 8);
    });

    it('narrows to a viewport narrower than the menu', () => {
        const p = placeMenu({ top: 400, bottom: 420, left: 100, right: 150 }, { placement: 'below', align: 'end', width: 248, maxHeight: 300, viewport: { width: 200, height: 800 } });
        expect(p.width).toBe(200 - 16);
        expect(p.left).toBe(8);
    });
});
