// Screenshots of a story in every theme, at desktop and phone widths, for
// looking at (not a pixel gate: there is no mockup to compare against).
//
//   node scripts/story-shots.mjs --story examples/shell/story.tsx --out /tmp/shots
//   node scripts/story-shots.mjs --story examples/shell/story.tsx --out /tmp/shots \
//     --themes graphite,light --widths 1440x900,400x860
//   node scripts/story-shots.mjs ... --tailwind   (draw Terminal* components too)
//   node scripts/story-shots.mjs ... --fill 'input[role=combobox]' --text ex --suffix search
//   node scripts/story-shots.mjs ... --click 'button[aria-label="Open menu"]' --suffix drawer
//
// The story reads ?theme=<id> (examples/shell/story.tsx does). Files are
// <out>/<story-dir>-<theme>-<width>.png. Chrome comes from CHROME_PATH or
// the macOS default; fonts are IBM Plex from Google Fonts, as story-gate.

import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const ALL_THEMES = ['graphite', 'dark', 'light', 'linen', 'slate', 'dusk', 'tide', 'bbs', 'phosphor', 'october']

// With --tailwind the page loads Tailwind's play CDN with midnight-* mapped
// to the --m-* variables, as a Tailwind host does, so the Terminal*
// components in a story are drawn and themed too.
const MIDNIGHT = ['base', 'surface', 'elevated', 'raised', 'input', 'border', 'border-subtle', 'border-glow', 'text-primary', 'text-secondary', 'text-body', 'text-muted', 'text-subdued', 'text-disabled', 'text-hint', 'text-label', 'accent', 'accent-bright', 'accent-glow']
const STATES = { danger: '#ef4444', 'danger-bright': '#f87171', warning: '#f59e0b', 'warning-bright': '#fbbf24', success: '#10b981', 'success-bright': '#34d399', info: '#3b82f6', 'info-bright': '#60a5fa' }
const TAILWIND = `<script src="https://cdn.tailwindcss.com/3.4.17"></script><script>tailwind.config={theme:{extend:{fontFamily:{'ibm-plex':['IBM Plex Mono','monospace']},colors:{midnight:${JSON.stringify({ ...Object.fromEntries(MIDNIGHT.map((k) => [k, `var(--m-${k})`])), ...STATES })}}}}}</script>`

function page(tailwind = false) {
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${tailwind ? TAILWIND : ''}
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>html,body,#story{height:100%}body{margin:0;background:var(--studio-ground,#0f0e0d)}button{font:inherit}</style></head>
<body><div id="story"></div><script src="/story.js"></script></body></html>`
}

async function bundle(story) {
    const entry = `import React from 'react'; import { createRoot } from 'react-dom/client'; import Story from ${JSON.stringify(resolve(story))};
createRoot(document.getElementById('story')).render(React.isValidElement(Story) ? Story : React.createElement(Story));`
    const out = await build({
        stdin: { contents: entry, resolveDir: process.cwd(), loader: 'tsx' },
        bundle: true,
        write: false,
        format: 'iife',
        jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
    })
    return out.outputFiles[0].text
}

function parseSize(s) {
    const [w, h] = s.split('x').map(Number)
    if (!Number.isInteger(w) || !Number.isInteger(h)) throw new Error(`size ${s}: want WIDTHxHEIGHT`)
    return { width: w, height: h }
}

async function main() {
    const { values } = parseArgs({
        options: {
            story: { type: 'string' },
            out: { type: 'string' },
            themes: { type: 'string', default: ALL_THEMES.join(',') },
            widths: { type: 'string', default: '1440x900,400x860' },
            // Click this selector before the shot (open a drawer, a menu); the file gets a -<suffix>.
            click: { type: 'string' },
            suffix: { type: 'string', default: 'open' },
            tailwind: { type: 'boolean', default: false },
            // Type this text into this selector before the shot (a search field).
            fill: { type: 'string' },
            text: { type: 'string', default: '' },
            chrome: { type: 'string', default: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' },
        },
    })
    if (!values.story || !values.out) {
        console.error('usage: story-shots.mjs --story STORY.tsx --out DIR [--themes a,b] [--widths 1440x900,400x860]')
        process.exit(2)
    }
    const js = await bundle(values.story)
    const server = createServer((req, res) => {
        if (req.url === '/story.js') {
            res.writeHead(200, { 'content-type': 'text/javascript' })
            return res.end(js)
        }
        res.writeHead(200, { 'content-type': 'text/html' })
        res.end(page(values.tailwind))
    })
    await new Promise((r) => server.listen(0, '127.0.0.1', r))
    const name = basename(dirname(resolve(values.story)))
    mkdirSync(values.out, { recursive: true })
    const browser = await chromium.launch({ executablePath: values.chrome, headless: true })
    try {
        for (const size of values.widths.split(',').map(parseSize)) {
            for (const theme of values.themes.split(',')) {
                const tab = await browser.newPage({ viewport: size, deviceScaleFactor: 1 })
                const errors = []
                tab.on('pageerror', (e) => errors.push(e.message))
                await tab.goto(`http://127.0.0.1:${server.address().port}/?theme=${theme}`, { waitUntil: 'networkidle' })
                await tab.evaluate(() => document.fonts.ready)
                if (errors.length) throw new Error(`${theme}: the story threw: ${errors.join('; ')}`)
                if (values.click) {
                    await tab.click(values.click)
                    await tab.waitForTimeout(250)
                }
                if (values.fill) {
                    await tab.fill(values.fill, values.text)
                    await tab.waitForTimeout(600)
                }
                const tail = values.click || values.fill ? `-${values.suffix}` : ''
                const file = join(values.out, `${name}-${theme}-${size.width}${tail}.png`)
                await tab.screenshot({ path: file })
                console.log(file)
                await tab.close()
            }
        }
    } finally {
        await browser.close()
        server.close()
    }
}

main().catch((e) => {
    console.error(e.message)
    process.exit(2)
})
