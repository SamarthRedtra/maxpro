'use client';
/** The tab bar under a workspace page title. The tab of the page you are on, or of the section it belongs to, is underlined. */
import {useEffect, useRef} from 'react';
import {Link, usePathname} from '@/i18n/navigation';

export type SubNavLink = {href: string; label: string; /** Sections that belong to this tab, when they are not simply everything below its address. */ sections?: string[]};

/** The longest matching address wins, so "Brand & domain" (/settings/domains) is not also "Settings". */
export function currentTab(path: string, links: SubNavLink[]): string | undefined {
  let best = '', found: string | undefined;
  for (const {href, sections = [href]} of links) {
    if (path === href) return href;
    for (const section of sections) if ((path === section || path.startsWith(`${section}/`)) && section.length > best.length) {best = section; found = href;}
  }
  return found;
}

export function SubNav({links, label, className = ''}: {links: SubNavLink[]; label: string; className?: string}) {
  const path = usePathname(), current = currentTab(path, links), bar = useRef<HTMLElement>(null);
  // On a phone the bar scrolls sideways; bring the current tab into view without moving the page.
  useEffect(() => {
    const nav = bar.current, tab = nav?.querySelector('[aria-current]');
    if (!nav || !tab || nav.scrollWidth <= nav.clientWidth) return;
    const outer = nav.getBoundingClientRect(), inner = tab.getBoundingClientRect();
    nav.scrollBy({left: inner.left + inner.width / 2 - outer.left - outer.width / 2, behavior: 'instant'});
  }, [current]);
  return <nav ref={bar} className={`px-subnav px-tabs ${className}`.trim()} aria-label={label}>
    {links.map(({href, label: text}) => <Link key={href} href={href} aria-current={href !== current ? undefined : path === href ? 'page' : 'true'}>{text}</Link>)}
  </nav>;
}
