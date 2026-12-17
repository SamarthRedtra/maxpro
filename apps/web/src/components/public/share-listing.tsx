'use client';
import {Share2} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useState} from 'react';

/** The phone's own share sheet where there is one, otherwise the link is copied. */
export function ShareListing({title, path}: {title: string; path: string}) {
  const ar = useLocale() === 'ar', [note, setNote] = useState('');
  async function share() {
    const url = `${window.location.origin}/${ar ? 'ar' : 'en'}${path}`;
    setNote('');
    try {
      if (navigator.share) return await navigator.share({title, url});
      await navigator.clipboard.writeText(url);
      setNote(ar ? 'تم نسخ الرابط' : 'Link copied');
    } catch (error) {
      // Closing the share sheet is an answer, not a problem.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNote(ar ? `انسخ هذا الرابط: ${url}` : `Copy this link: ${url}`);
    }
  }
  return <><button type="button" className="hd-action" onClick={() => void share()}><Share2 size={18} aria-hidden="true"/>{ar ? 'مشاركة' : 'Share'}</button><span role="status" className="hd-note">{note}</span></>;
}
