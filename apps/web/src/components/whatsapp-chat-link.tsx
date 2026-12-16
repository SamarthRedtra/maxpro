'use client';
import {MessageCircle} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useEffect, useState} from 'react';
import {isFrappeMode} from '@/lib/data-mode';
import {frappeApi} from '@/lib/frappe-repository';

/** Opens a WhatsApp chat with the AqarPro assistant. Renders nothing until the platform sets the number. */
export function WhatsAppChatLink({className, label, message}: {className: string; label: [string, string]; message?: string}) {
  const ar = useLocale() === 'ar';
  const [number, setNumber] = useState<string | null>(null);
  useEffect(() => {
    if (isFrappeMode) frappeApi.assistantContact().then((contact: {whatsapp: string | null}) => setNumber(contact.whatsapp), () => setNumber(null));
  }, []);
  if (!number) return null;
  const text = ar ? label[1] : label[0];
  return <a className={className} href={`https://wa.me/${number}?text=${encodeURIComponent(message ?? (ar ? 'مرحبا' : 'Hi'))}`} target="_blank" rel="noopener noreferrer" title={text}><MessageCircle size={17} aria-hidden="true"/><span className="ws-nav-label">{text}</span></a>;
}
