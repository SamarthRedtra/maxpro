'use client';
/** AqarPro AI on the live site: one chat for members (their own records) and visitors (published homes). The server reads
 * and writes; this file only shows the answer and the buttons a person decides with. Demo mode keeps maxpro-ai.tsx. */
import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {pricingVisible} from '@/lib/pricing-visibility';
import {useLocale} from 'next-intl';
import {usePathname} from 'next/navigation';
import {ArrowUp, Check, ChevronRight, Copy, House, RotateCcw, Sparkles, Square, UserRound} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {AssistantFrame, AssistantLauncher} from '@/components/agency/assistant-frame';
import {FrappeError, mediaSrc} from '@/lib/frappe/client';
import {homeId, homePath} from '@/lib/home-address';
import {frappeApi, type AssistantAnswer, type AssistantCard, type AssistantPage} from '@/lib/frappe-repository';

export type Task = {id: string; label: string};
type Message = {id: number; role: 'user' | 'assistant'; content: string; answer?: AssistantAnswer};
type Opened = {prompt?: string; propertyId?: string};
export const openAssistantEvent = 'maxpro-open-ai';

export const useT = () => {const ar = useLocale() === 'ar'; return {ar, t: (en: string, arabic: string) => ar ? arabic : en};};

/** Keeps "2-bed flat" in order inside Arabic text. */
const isolated = (text: string) => `\u2068${text}\u2069`;

/** The server explains errors in English. */
const arabicErrors: Partial<Record<string, string>> = {
  'rate-limited': 'طرحت أسئلة كثيرة. حاول مرة أخرى بعد ساعة.',
  capacity: 'استُخدمت كل رسائل المساعد في باقتك لهذا الشهر.',
  unavailable: 'لم تُجب خدمة الذكاء الاصطناعي. حاول مرة أخرى بعد قليل.',
  unauthenticated: 'انتهت جلستك. سجّل الدخول مرة أخرى.',
};
const pages: Record<string, [string, string, string]> = {
  properties: ['Properties', 'العقارات', '/workspace/inventory'],
  'new-property': ['Add a property', 'إضافة عقار', '/workspace/inventory/new'],
  publish: ['Publish & Promote', 'النشر والترويج', '/workspace/publish'],
  enquiries: ['Enquiries', 'الاستفسارات', '/workspace/leads'],
  inbox: ['Inbox', 'الوارد', '/workspace/inbox'],
  viewings: ['Viewings', 'المعاينات', '/workspace/leads/viewings'],
  performance: ['Performance', 'الأداء', '/workspace/analytics'],
  team: ['Team', 'الفريق', '/workspace/team'],
  billing: ['Plan & billing', 'الباقة والفوترة', '/workspace/billing'],
  verification: ['Verification', 'التوثيق', '/workspace/verification'],
  setup: ['Setup', 'الإعداد', '/workspace/setup'],
  campaigns: ['Campaigns', 'الحملات', '/workspace/campaigns'],
  homes: ['Browse homes', 'تصفح العقارات', '/properties'],
  join: ['Sign in or join', 'الدخول أو التسجيل', '/sign-in'],
  advertise: ['List a property', 'أعلن عن عقار', '/register?as=advertise'],
  'sign-in': ['Sign in', 'الدخول', '/sign-in'],
  pricing: pricingVisible ? ['Plans', 'الباقات', '/pricing'] : ['Talk to us', 'تواصل معنا', '/contact'],
  'how-it-works': ['How it works', 'كيف تعمل المنصة', '/how-it-works'],
  faq: ['Questions & answers', 'الأسئلة الشائعة', '/faq'],
  contact: ['Contact', 'تواصل معنا', '/contact'],
};

const askPublic = (messages: {role: string; content: string}[], page: AssistantPage, task: string | undefined, locale: string, signal: AbortSignal) =>
  frappeApi.askPublicAssistant(messages, page, task, locale, signal);

export function VisitorAssistant() {
  const {t} = useT(), path = usePathname();
  const home = path.match(/^\/(?:en|ar)\/properties\/([^/]+)/)?.[1];
  return <Chat ask={askPublic} page={{home: home && homeId(decodeURIComponent(home))}}
    tasks={[
      {id: 'homes', label: t('Show me the newest homes', 'اعرض أحدث العقارات')},
      {id: 'join', label: t('How do I join?', 'كيف أنضم؟')},
      {id: 'advertise', label: t('How do I list my property?', 'كيف أعلن عن عقاري؟')},
      {id: 'plans', label: t('What does it cost?', 'كم التكلفة؟')},
    ]}
    ideas={[t('A 2-bedroom to rent in The Pearl under QAR 12,000', 'شقة بغرفتي نوم للإيجار في اللؤلؤة بأقل من 12,000 ر.ق'), ...(home ? [t('Tell me about this home', 'حدثني عن هذا العقار')] : [])]}
    intro={t('Tell me what kind of home you want, or ask how AqarPro works.', 'أخبرني عن العقار الذي تبحث عنه، أو اسأل كيف يعمل عقار برو.')}
    placeholder={t('What are you looking for?', 'عمّ تبحث؟')}/>;
}

type ChatProps = {
  ask: (messages: {role: string; content: string}[], page: AssistantPage, task: string | undefined, locale: string, signal: AbortSignal) => Promise<AssistantAnswer>;
  tasks: Task[]; ideas: string[]; page: AssistantPage; intro: string; placeholder: string; about?: string; raised?: boolean; onChanged?: () => void;
};

export function Chat({ask, tasks, ideas, page, intro, placeholder, about, raised, onChanged}: ChatProps) {
  const {ar, t} = useT(), id = useId();
  const [open, setOpen] = useState(false), [connected, setConnected] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Message[]>([]), [input, setInput] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState<{text: string; question: string; task?: string} | null>(null);
  const request = useRef<AbortController | null>(null), field = useRef<HTMLTextAreaElement>(null), last = useRef<HTMLDivElement>(null), next = useRef(1);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!open) return;
    if (matchMedia('(pointer: fine)').matches) field.current?.focus();
    let current = true;
    frappeApi.assistantStatus().then(s => {if (current) setConnected(s.connected);}).catch(() => {if (current) setConnected(true);});
    return () => {current = false;};
  }, [open]);
  useEffect(() => {if (open) last.current?.scrollIntoView({block: 'start'});}, [open, messages.length, busy, error]);
  useEffect(() => {const node = field.current; if (node) {node.style.blockSize = 'auto'; node.style.blockSize = `${Math.min(node.scrollHeight, 128)}px`;}}, [input, open]);

  async function send(question: string, task?: string, retry = false) {
    if (!question.trim() || busy) return;
    const controller = new AbortController(), mine = {id: next.current++, role: 'user' as const, content: question.trim()};
    const history = retry ? messages : [...messages, mine];
    request.current = controller;
    setMessages(history); setInput(''); setError(null); setBusy(true);
    try {
      const answer = await ask(history.slice(-12).map(({role, content}) => ({role, content})), page, task, ar ? 'ar' : 'en', controller.signal);
      if (controller.signal.aborted) return;
      setMessages([...history, {id: next.current++, role: 'assistant', content: answer.text, answer}]);
      if (answer.changed) onChanged?.();
    } catch (e) {
      if (!controller.signal.aborted) setError({text: e instanceof FrappeError && (!ar || arabicErrors[e.code]) ? ar ? arabicErrors[e.code]! : e.message : t('Something went wrong. Please try again.', 'حدث خطأ. حاول مرة أخرى.'), question, task});
    } finally {if (request.current === controller) {request.current = null; setBusy(false);}}
  }
  function stop() {request.current?.abort(); request.current = null; setBusy(false);}
  function clear() {stop(); setMessages([]); setError(null); field.current?.focus();}

  useEffect(() => {
    const onOpen = (event: Event) => {
      const {prompt} = (event as CustomEvent<Opened>).detail ?? {};
      setOpen(true);
      if (prompt) void send(prompt);
    };
    window.addEventListener(openAssistantEvent, onOpen);
    return () => window.removeEventListener(openAssistantEvent, onOpen);
  });

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter also confirms a word in an Arabic or other input method.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {event.preventDefault(); void send(input);}
  };
  const offline = connected === false;
  const composer = <form className="aic-composer" onSubmit={e => {e.preventDefault(); void send(input);}}>
    {messages.length > 0 && <div className="aic-chips" role="group" aria-label={t('Suggested questions', 'أسئلة مقترحة')}>{tasks.map(task => <button key={task.id} type="button" disabled={busy} onClick={() => void send(task.label, task.id)}>{task.label}</button>)}</div>}
    <div className="aic-input">
      <label htmlFor={id} className="sr-only">{t('Your question', 'سؤالك')}</label>
      <textarea id={id} ref={field} rows={1} dir="auto" maxLength={2000} value={input} disabled={offline} placeholder={offline ? t('Choose a question above', 'اختر سؤالًا أعلاه') : placeholder} onChange={e => setInput(e.target.value)} onKeyDown={onKeyDown}/>
      {busy ? <button type="button" onClick={stop} aria-label={t('Stop', 'إيقاف')}><Square size={16} fill="currentColor"/></button>
        : <button type="submit" disabled={offline || !input.trim()} aria-label={t('Send', 'إرسال')}><ArrowUp size={20}/></button>}
    </div>
    <small>{offline ? t('Free questions start once the AI service is connected.', 'تبدأ الأسئلة الحرة بعد ربط خدمة الذكاء الاصطناعي.') : t('AI can make mistakes. Check before you publish or send.', 'قد يخطئ الذكاء الاصطناعي. راجع قبل النشر أو الإرسال.')}</small>
  </form>;

  return <><AssistantLauncher raised={raised} onOpen={() => setOpen(true)}/>{open && <AssistantFrame onClose={() => setOpen(false)} intro={intro} composer={composer}
    mode={about ? t('About: ', 'عن: ') + isolated(about) : t('Your assistant', 'مساعدك')}>
    <div className="aic" aria-live="polite" aria-busy={busy}>
      {messages.length === 0 && !busy && <div className="aic-start">
        {tasks.map(task => <button key={task.id} type="button" onClick={() => void send(task.label, task.id)}>{task.label}<ChevronRight size={16}/></button>)}
        {!offline && connected !== null && <><h3>{t('Or try', 'أو جرّب')}</h3>{ideas.map(idea => <button key={idea} type="button" className="aic-idea" onClick={() => {setInput(idea); field.current?.focus();}}>{idea}</button>)}</>}
      </div>}
      {messages.map((message, i) => <div key={message.id} ref={i === messages.length - 1 && !busy && !error ? last : undefined} className={`aic-${message.role}`}>
        {message.role === 'user' ? <p dir="auto">{message.content}</p> : <Answer message={message} onChanged={onChanged}/>}
      </div>)}
      {busy && <div ref={last} className="aic-thinking" role="status"><Sparkles size={16}/>{t('Looking it up…', 'أبحث الآن…')}</div>}
      {error && <div ref={last} className="aic-error" role="alert"><p>{error.text}</p><button type="button" onClick={() => void send(error.question, error.task, true)}><RotateCcw size={15}/>{t('Try again', 'حاول مرة أخرى')}</button></div>}
      {messages.length > 0 && !busy && <button type="button" className="aic-clear" onClick={clear}>{t('New conversation', 'محادثة جديدة')}</button>}
    </div>
  </AssistantFrame>}</>;
}

function Answer({message, onChanged}: {message: Message; onChanged?: () => void}) {
  const {t} = useT(), {answer} = message;
  return <>
    <Lines text={message.content}/>
    {answer?.proposal && <Proposal proposal={answer.proposal} onSaved={onChanged}/>}
    {answer?.reply && <div className="aic-box"><h3>{t('Reply for', 'رد إلى')} <bdi>{answer.reply.name}</bdi></h3><p dir="auto" className="aic-text">{answer.reply.text}</p>
      <div className="aic-actions"><CopyButton text={answer.reply.text}/><Link href={`/workspace/inbox?lead=${encodeURIComponent(answer.reply.enquiryId)}`}>{t('Open the conversation', 'فتح المحادثة')}</Link></div></div>}
    {!!answer?.cards.length && <ul className="aic-cards">{answer.cards.map(card => <li key={`${card.kind}-${card.id}`}><Card card={card}/></li>)}</ul>}
    {!!answer?.pages.length && <div className="aic-actions">{answer.pages.filter(key => pages[key]).map(key => <Link key={key} href={pages[key][2]}>{t(pages[key][0], pages[key][1])}</Link>)}</div>}
  </>;
}

/** Answers are plain text: paragraphs, and lines that start with "- ". */
function Lines({text}: {text: string}) {
  const blocks: (string | string[])[] = [];
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    const item = line.match(/^[-•*]\s+(.*)/)?.[1], previous = blocks.at(-1);
    if (item === undefined) blocks.push(line);
    else if (Array.isArray(previous)) previous.push(item);
    else blocks.push([item]);
  }
  return <div className="aic-lines">{blocks.map((block, i) => Array.isArray(block) ? <ul key={i} dir="auto">{block.map((item, j) => <li key={j}>{item}</li>)}</ul> : <p key={i} dir="auto">{block}</p>)}</div>;
}

const sources: Record<string, string> = {'Direct Website': 'موقع عقار برو', WhatsApp: 'واتساب', Website: 'الموقع'};
function Card({card}: {card: AssistantCard}) {
  const {ar, t} = useT();
  const title = (ar ? card.titleAr || card.title : card.title || card.titleAr);
  if (card.kind === 'enquiry') return <Link className="aic-card" href={`/workspace/inbox?lead=${encodeURIComponent(card.id)}`}>
    <span className="aic-thumb"><UserRound size={20}/></span>
    <span><strong dir="auto">{card.name}</strong><small>{[title, ar ? sources[card.source] ?? card.source : card.source].filter(Boolean).join(' · ')}</small>
      <span className="aic-tags">{card.waiting && <em data-tone="warn">{t('Waiting for a reply', 'ينتظر الرد')}</em>}{!card.assigned && <em>{t('No agent', 'بلا وكيل')}</em>}</span></span>
    <ChevronRight size={16}/></Link>;
  const price = card.price > 0 ? `${card.price.toLocaleString(ar ? 'ar-QA' : 'en-QA')} ${t('QAR', 'ر.ق')}${card.purpose === 'rent' ? card.frequency === 'year' ? t(' / year', ' / سنة') : t(' / month', ' / شهر') : ''}` : '';
  const facts = [price, card.beds > 0 && t(`${card.beds} bed`, `${card.beds} غرف`), ar ? card.place.ar : card.place.en].filter(Boolean).join(' · ');
  return <Link className="aic-card" href={card.kind === 'home' ? homePath({id: card.id, title_en: card.title}) : `/workspace/inventory/${encodeURIComponent(card.id)}`}>
    {/* eslint-disable-next-line @next/next/no-img-element -- files come from the Frappe site through the same-origin proxy */}
    <span className="aic-thumb">{card.image ? <img src={mediaSrc(card.image)} alt="" loading="lazy"/> : <House size={20}/>}</span>
    <span><strong dir="auto">{title || t('Untitled draft', 'مسودة دون عنوان')}</strong><small>{facts}</small>
      {card.kind === 'home' && card.reference && <small>{t('Listing', 'إعلان')} <bdi>{card.reference}</bdi></small>}
      {card.kind === 'property' && <span className="aic-tags"><em data-tone={card.state === 'published' ? 'good' : undefined}>{({draft: t('Draft', 'مسودة'), reviewed: t('Reviewed', 'تمت المراجعة'), archived: t('Archived', 'مؤرشف'), published: t('Published', 'منشور')})[card.state]}</em>{card.missing > 0 && <em data-tone="warn">{t(`${card.missing} missing`, `ينقصه ${card.missing}`)}</em>}</span>}</span>
    <ChevronRight size={16}/></Link>;
}

/** The text is saved only when a person presses the button, and only if the property has not changed since. */
function Proposal({proposal, onSaved}: {proposal: NonNullable<AssistantAnswer['proposal']>; onSaved?: () => void}) {
  const {t} = useT(), [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle'), [problem, setProblem] = useState('');
  const {titleEn, descriptionEn, titleAr, descriptionAr} = proposal.texts;
  async function save() {
    setStatus('saving'); setProblem('');
    try {
      await frappeApi.acceptTexts(proposal.propertyId, proposal.revision, proposal.texts);
      setStatus('saved'); onSaved?.();
    } catch (e) {setStatus('idle'); setProblem(e instanceof FrappeError && e.code === 'conflict' ? t('This property changed since. Ask for the text again.', 'تغيّر هذا العقار منذ ذلك الحين. اطلب النص مرة أخرى.') : e instanceof Error ? e.message : '');}
  }
  return <div className="aic-box"><h3>{t('Suggested text', 'نص مقترح')}</h3>
    {(titleEn || descriptionEn) && <div lang="en" dir="ltr"><strong>{titleEn}</strong><p className="aic-text">{descriptionEn}</p></div>}
    {(titleAr || descriptionAr) && <div lang="ar" dir="rtl"><strong>{titleAr}</strong><p className="aic-text">{descriptionAr}</p></div>}
    {problem && <p role="alert" className="aic-problem">{problem}</p>}
    <div className="aic-actions">{status === 'saved' ? <span role="status" className="aic-done"><Check size={16}/>{t('Saved on the draft', 'حُفظ في المسودة')}</span>
      : <button type="button" className="aic-main" disabled={status === 'saving'} onClick={() => void save()}>{status === 'saving' ? t('Saving…', 'جارٍ الحفظ…') : t('Use this text', 'استخدم هذا النص')}</button>}
      <CopyButton text={[titleEn, descriptionEn, titleAr, descriptionAr].filter(Boolean).join('\n\n')}/></div></div>;
}

function CopyButton({text}: {text: string}) {
  const {t} = useT(), [done, setDone] = useState(false);
  return <button type="button" onClick={() => void navigator.clipboard.writeText(text).then(() => {setDone(true); setTimeout(() => setDone(false), 2000);}).catch(() => {})}>{done ? <Check size={15}/> : <Copy size={15}/>}{done ? t('Copied', 'تم النسخ') : t('Copy', 'نسخ')}</button>;
}
