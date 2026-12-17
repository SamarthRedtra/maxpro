'use client';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useEffect, useRef, useState} from 'react';

/** One line of listing cards. Swipe, scroll or use the arrows, which appear only when there is more to see. */
export function HomeRow({children}: {children: React.ReactNode}) {
  const ar = useLocale() === 'ar', row = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({back: false, on: false});
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => {const x = Math.abs(el.scrollLeft); setMore({back: x > 2, on: x + el.clientWidth < el.scrollWidth - 2});};
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll', update, {passive: true});
    return () => {observer.disconnect(); el.removeEventListener('scroll', update);};
  }, []);
  // In Arabic the row runs the other way, so "next" scrolls to the left.
  const move = (way: 1 | -1) => row.current?.scrollBy({left: row.current.clientWidth * .85 * way * (ar ? -1 : 1)});
  const Back = ar ? ChevronRight : ChevronLeft, Next = ar ? ChevronLeft : ChevronRight;
  return <div className="hx-row">
    <ul ref={row}>{children}</ul>
    <button type="button" className="hx-back" hidden={!more.back} aria-label={ar ? 'العقارات السابقة' : 'Previous homes'} onClick={() => move(-1)}><Back size={20} aria-hidden="true"/></button>
    <button type="button" className="hx-next" hidden={!more.on} aria-label={ar ? 'العقارات التالية' : 'More homes'} onClick={() => move(1)}><Next size={20} aria-hidden="true"/></button>
  </div>;
}
