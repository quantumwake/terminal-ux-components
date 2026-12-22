// axeViolations runs axe-core on a rendered tree and returns the rules it
// breaks, as "rule-id: target" lines, so a failing test names the problem.
// jsdom has no layout, so colour contrast is left to the theme tests
// (theme/themes.test.ts), which compute it from the tokens.
import axe from 'axe-core';

export async function axeViolations(node: Element): Promise<string[]> {
    const result = await axe.run(node, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    return result.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`));
}
