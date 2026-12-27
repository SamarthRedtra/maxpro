'use client';
/** The same flow over the current page, so a visitor never loses their place (REG-05). */
import * as Dialog from '@radix-ui/react-dialog';
import {X} from 'lucide-react';
import {useLocale} from 'next-intl';
import {AuthFlow} from './auth-flow';

export function AuthDialog({open, onOpenChange, title, identifier, onLeave, onDone}: {open: boolean; onOpenChange: (open: boolean) => void; title: string; identifier?: string; onLeave?: () => void; onDone: () => void}) {
  const ar = useLocale() === 'ar';
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="auth-overlay"/>
      <Dialog.Content className="auth-dialog" aria-describedby={undefined} onInteractOutside={e => e.preventDefault()}>
        <Dialog.Title className="sr-only">{title}</Dialog.Title>
        <Dialog.Close className="auth-close" aria-label={ar ? 'إغلاق' : 'Close'}><X size={20}/></Dialog.Close>
        <AuthFlow accountType="seeker" initialIdentifier={identifier} title={title} intro={ar ? 'أدخل جوالك أو بريدك، ونكمل من حيث توقفت.' : 'Enter your mobile or email and we pick up right where you are.'} next={typeof window === 'undefined' ? '' : window.location.pathname + window.location.search} onLeave={onLeave} onDone={onDone}/>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
