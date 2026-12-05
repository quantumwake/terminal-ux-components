// The examples gallery, built from the library itself: an AppShell whose
// side menu lists every examples/<id>/story.tsx, a Preview tab showing the
// story live in an iframe (frame.html), and a Code tab with its source.
// Routes are hashes (#/<id>, #/<id>/code), so a link to one example works on
// any static host, GitHub Pages included.

import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Highlight, themes as prism } from 'prism-react-renderer';
import {
    ActionCard,
    AppShell,
    CommandSearch,
    PageHeader,
    PanelGrid,
    SegmentedNav,
    SideMenu,
    StatusBar,
    TerminalButton,
    ThemeProvider,
    ThemeSwitch,
    TopMenu,
    radius,
    studio,
    useThemeChoice,
} from '../../src';
import type { CommandItem, SideMenuGroup } from '../../src';
import { EXAMPLES, PACKAGE, REPO, findExample } from './catalog';
import type { Example } from './catalog';
import { version } from '../../package.json';
import './main.css';

type Tab = 'preview' | 'code';

function parseHash(): { id: string; tab: Tab } {
    const [id = '', tab] = window.location.hash.replace(/^#\/?/, '').split('/');
    return { id, tab: tab === 'code' ? 'code' : 'preview' };
}

function useRoute() {
    const [route, setRoute] = useState(parseHash);
    useEffect(() => {
        const on = () => setRoute(parseHash());
        window.addEventListener('hashchange', on);
        return () => window.removeEventListener('hashchange', on);
    }, []);
    return route;
}

const go = (id: string, tab: Tab = 'preview') => {
    window.location.hash = id ? `/${id}${tab === 'code' ? '/code' : ''}` : '/';
};

const frameUrl = (id: string, theme: string) => `${import.meta.env.BASE_URL}frame.html?story=${encodeURIComponent(id)}&theme=${encodeURIComponent(theme)}`;

const Chip: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: radius(5), background: studio.card, color: studio.textMuted, fontFamily: studio.mono, fontSize: 12, lineHeight: '18px' }}>{children}</span>
);

const ExternalLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" className="tux-focus" style={{ color: studio.link, fontSize: 13, textDecoration: 'none' }}>
        {children}
    </a>
);

const Code: React.FC<{ example: Example }> = ({ example }) => {
    const choice = useThemeChoice();
    const light = choice?.resolved.scheme === 'light';
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(example.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    };
    return (
        <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', background: studio.panel, borderRadius: radius(8), overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: studio.header, borderBottom: `1px solid ${studio.line}` }}>
                <span style={{ fontFamily: studio.mono, fontSize: 12, color: studio.textFaint }}>{example.path}</span>
                <span style={{ fontSize: 12, color: studio.textQuiet }}>imports shown from {PACKAGE}</span>
                <span style={{ marginLeft: 'auto' }}>
                    <TerminalButton size="small" variant="secondary" onClick={copy} aria-label="Copy the code">
                        {copied ? 'Copied' : 'Copy'}
                    </TerminalButton>
                </span>
            </div>
            <Highlight code={example.code.trimEnd()} language="tsx" theme={light ? prism.github : prism.vsDark}>
                {({ style, tokens, getLineProps, getTokenProps }) => (
                    <pre className="tux-scroll" style={{ ...style, background: 'transparent', margin: 0, padding: '12px 0', overflow: 'auto', flex: 1, fontFamily: studio.mono, fontSize: 12.5, lineHeight: 1.6 }}>
                        {tokens.map((line, i) => (
                            <div key={i} {...getLineProps({ line })} style={{ display: 'flex' }}>
                                <span aria-hidden="true" style={{ flex: 'none', width: 44, paddingRight: 12, textAlign: 'right', color: studio.textDim, userSelect: 'none' }}>
                                    {i + 1}
                                </span>
                                <span style={{ whiteSpace: 'pre' }}>
                                    {line.map((token, key) => (
                                        <span key={key} {...getTokenProps({ token })} />
                                    ))}
                                </span>
                            </div>
                        ))}
                    </pre>
                )}
            </Highlight>
        </div>
    );
};

const ExamplePage: React.FC<{ example: Example; tab: Tab }> = ({ example, tab }) => {
    const choice = useThemeChoice();
    const theme = choice?.resolved.id ?? 'graphite';
    const src = frameUrl(example.id, theme);
    return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <PageHeader
                eyebrow={example.group}
                title={example.title}
                description={example.description}
                actions={
                    <>
                        <SegmentedNav size="small" label="View" items={[{ id: 'preview', label: 'Preview' }, { id: 'code', label: 'Code' }]} value={tab} onChange={(t) => go(example.id, t as Tab)} />
                        <ExternalLink href={src}>Open alone ↗</ExternalLink>
                        <ExternalLink href={`${REPO}/blob/main/${example.path}`}>Source ↗</ExternalLink>
                    </>
                }
            />
            {example.components.length ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '0 24px 12px' }} aria-label="Components used">
                    {example.components.map((c) => (
                        <Chip key={c}>{c}</Chip>
                    ))}
                </div>
            ) : null}
            <div style={{ flex: 1, minHeight: 0, padding: '0 24px 24px' }}>
                {tab === 'code' ? (
                    <Code example={example} />
                ) : (
                    <iframe key={src} title={`${example.title} preview`} src={src} style={{ width: '100%', height: '100%', border: 0, borderRadius: radius(8), background: studio.ground, boxShadow: `0 0 0 1px ${studio.line}` }} />
                )}
            </div>
        </div>
    );
};

const QUICK = `npm install ${PACKAGE} @headlessui/react @heroicons/react lucide-react`;

const Home: React.FC = () => {
    const groups = useMemo(() => [...new Set(EXAMPLES.map((e) => e.group))], []);
    return (
        <div className="tux-scroll" style={{ height: '100%', overflow: 'auto' }}>
            <PageHeader
                eyebrow={`${PACKAGE} · v${version}`}
                title="Examples"
                description="Every story in the repository, running live. Pick one to see it in the current theme, switch to Code for its source, or open it alone."
                actions={
                    <>
                        <ExternalLink href={REPO}>GitHub ↗</ExternalLink>
                        <ExternalLink href={`https://www.npmjs.com/package/${PACKAGE}`}>npm ↗</ExternalLink>
                    </>
                }
            />
            <div style={{ padding: '0 24px' }}>
                <code style={{ display: 'block', padding: '10px 14px', borderRadius: radius(6), background: studio.card, color: studio.text, fontFamily: studio.mono, fontSize: 13, overflowX: 'auto', whiteSpace: 'nowrap' }}>{QUICK}</code>
            </div>
            {groups.map((g) => (
                <section key={g} aria-label={g}>
                    <h2 style={{ margin: '24px 24px 0', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet }}>{g}</h2>
                    <PanelGrid padding="10px 24px 0">
                        {EXAMPLES.filter((e) => e.group === g).map((e) => (
                            <ActionCard
                                key={e.id}
                                span={4}
                                title={e.title}
                                description={e.description}
                                meta={`${e.components.length} component${e.components.length === 1 ? '' : 's'}`}
                                action="View"
                                onClick={() => go(e.id)}
                            />
                        ))}
                    </PanelGrid>
                </section>
            ))}
            <div style={{ height: 24 }} />
        </div>
    );
};

const ITEMS: CommandItem[] = EXAMPLES.map((e) => ({ id: e.id, label: e.title, group: e.group, keywords: e.components }));

const Gallery: React.FC = () => {
    const { id, tab } = useRoute();
    const example = id ? findExample(id) : undefined;
    const groups: SideMenuGroup[] = useMemo(() => {
        const names = [...new Set(EXAMPLES.map((e) => e.group))];
        return [
            { id: 'home', items: [{ id: 'all', label: 'All examples', badge: EXAMPLES.length }] },
            ...names.map((g) => ({ id: g, label: g, collapsible: true, items: EXAMPLES.filter((e) => e.group === g).map((e) => ({ id: e.id, label: e.title })) })),
        ];
    }, []);
    useEffect(() => {
        document.title = example ? `${example.title} · terminal-ux-components` : 'terminal-ux-components · examples';
    }, [example]);
    return (
        <AppShell
            height="100vh"
            top={
                <TopMenu
                    brand={{ mark: '>_', name: 'terminal-ux-components', href: '#/' }}
                    trailing={
                        <>
                            <ThemeSwitch />
                            <ExternalLink href={REPO}>GitHub</ExternalLink>
                        </>
                    }
                />
            }
            side={<SideMenu groups={groups} current={example ? example.id : 'all'} onSelect={(next) => go(next === 'all' ? '' : next)} header={<CommandSearch items={ITEMS} onSelect={(item) => go(item.id)} placeholder="Find an example" />} />}
            status={<StatusBar connection={{ state: 'connected', label: `${EXAMPLES.length} examples` }} theme={<ThemeSwitch variant="label" placement="above" />} version={`v${version}`} />}
        >
            {example ? <ExamplePage example={example} tab={tab} /> : id ? <div style={{ padding: 24, color: studio.textMuted }}>No example called “{id}”. <a href="#/" style={{ color: studio.link }}>All examples</a></div> : <Home />}
        </AppShell>
    );
};

createRoot(document.getElementById('gallery')!).render(
    <ThemeProvider choice={{ storageKey: 'tux.gallery.theme', allowSystem: true }}>
        <Gallery />
    </ThemeProvider>,
);
