'use client';
import * as Dialog from '@radix-ui/react-dialog';
import {ChevronLeft, ChevronRight, Images, X} from 'lucide-react';
import Image from 'next/image';
import {useLocale} from 'next-intl';
import {useRef, useState} from 'react';

/** Up to three photos on the page, and all of them one by one over it. */
export function ListingPhotos({photos, title}: {photos: string[]; title: string}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const [open, setOpen] = useState<number | null>(null), opener = useRef<HTMLButtonElement>(null), touch = useRef(0);
  const total = photos.length, shown = photos.slice(0, 3);
  const step = (by: number) => setOpen(now => now === null ? now : (now + by + total) % total);
  if (!total) return <p className="hd-no-photo">{t('No photos yet. Ask the advertiser for some.', 'لا توجد صور بعد. اطلبها من المعلن.')}</p>;

  return <>
    <div className="hd-photos" data-photos={shown.length}>
      {shown.map((photo, i) => <button key={photo} type="button" aria-label={t(`Open photo ${i + 1} of ${total}`, `افتح الصورة ${i + 1} من ${total}`)} onClick={e => {opener.current = e.currentTarget; setOpen(i);}}>
        <Image src={photo} alt="" fill preload={i === 0} sizes={i === 0 ? '(max-width: 700px) 100vw, 820px' : '(max-width: 700px) 50vw, 410px'}/>
      </button>)}
      {total > 1 && <button type="button" className="hd-all" onClick={e => {opener.current = e.currentTarget; setOpen(0);}}><Images size={17} aria-hidden="true"/>{t(`All ${total} photos`, `كل الصور (${total})`)}</button>}
    </div>
    <Dialog.Root open={open !== null} onOpenChange={value => {if (!value) setOpen(null);}}>
      <Dialog.Portal>
        <Dialog.Overlay className="hd-viewer-back"/>
        <Dialog.Content className="hd-viewer" aria-describedby={undefined}
          onCloseAutoFocus={e => {e.preventDefault(); opener.current?.focus();}}
          onKeyDown={e => {
            if (total > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {e.preventDefault(); step((e.key === 'ArrowRight') === ar ? -1 : 1);}
          }}
          onTouchStart={e => {touch.current = e.touches[0].clientX;}}
          onTouchEnd={e => {const moved = e.changedTouches[0].clientX - touch.current; if (total > 1 && Math.abs(moved) > 48) step((moved > 0) === ar ? 1 : -1);}}>
          <div className="hd-viewer-bar">
            <Dialog.Title className="sr-only">{t(`Photos of ${title}`, `صور ${title}`)}</Dialog.Title>
            <p aria-live="polite">{open !== null && t(`Photo ${open + 1} of ${total}`, `الصورة ${open + 1} من ${total}`)}</p>
            <Dialog.Close aria-label={t('Close photos', 'إغلاق الصور')}><X size={22}/></Dialog.Close>
          </div>
          {open !== null && <div className="hd-viewer-photo"><Image key={photos[open]} src={photos[open]} alt={t(`Photo ${open + 1} of ${title}`, `الصورة ${open + 1} من ${title}`)} fill sizes="100vw"/></div>}
          {total > 1 && <>
            <button type="button" className="hd-prev" aria-label={t('Previous photo', 'الصورة السابقة')} onClick={() => step(-1)}>{ar ? <ChevronRight size={24}/> : <ChevronLeft size={24}/>}</button>
            <button type="button" className="hd-next" aria-label={t('Next photo', 'الصورة التالية')} onClick={() => step(1)}>{ar ? <ChevronLeft size={24}/> : <ChevronRight size={24}/>}</button>
          </>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
