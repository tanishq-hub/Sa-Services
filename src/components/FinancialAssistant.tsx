import { useCopy } from '../hooks/useCopy';
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowUp, ArrowUpRight, BriefcaseBusiness, Calculator, CalendarDays, ChevronRight,
  CircleHelp, ClipboardList, FileText, Headphones, House, Landmark, Mail, Phone, MessageCircle,
  PiggyBank, ReceiptText, RotateCcw, Search, ShieldCheck, UserRound, X,
  type LucideIcon,
} from 'lucide-react';
import { CONTACT_INFO, FAQ_ITEMS, SERVICES } from '../data/consultancy';
import { CALCULATORS } from '../data/calculators';
import { parseTrackingId, SERVICES_BY_CODE, serviceCodeFor } from '../../shared/tracking.mjs';
import { containsSensitivePII } from '../utils/enquiryClient';
import type { AssistantTarget } from '../utils/assistant';
import { StaticRobotFallback } from './StaticRobotFallback';
import { BrandMark } from './BrandMark';
import { AssistantForm, type FormKind } from './AssistantForm';
import { EnquiryTracking } from './EnquiryTracking';
import './financial-assistant.css';

type Screen = AssistantTarget | FormKind | 'services' | 'detail' | 'calculators' | 'faq' | 'recover' | 'help';
type Step = { screen: Screen; value?: string };
const contactLinks: typeof CONTACT_INFO & { phone?: string; whatsappUrl?: string } = CONTACT_INFO;
const home: Step = { screen: 'menu' };
const menu: [Screen, string, LucideIcon][] = [
  ['track', 'Track My Enquiry', Search],
  ['services', 'Explore Financial Services', BriefcaseBusiness],
  ['enquiry', 'Submit New Enquiry', ClipboardList],
  ['consultation', 'Book a Consultation', CalendarDays],
  ['calculators', 'Financial Calculators', Calculator],
  ['faq', 'Frequently Asked Questions', CircleHelp],
  ['contact', 'Contact Our Team', Headphones],
];
const icons: Record<string, LucideIcon> = {
  HL: House, PL: UserRound, BL: BriefcaseBusiness, LAP: Landmark, TX: ReceiptText,
  IS: ShieldCheck, IW: PiggyBank, CFA: FileText,
};
const faq = [
  ...FAQ_ITEMS.slice(0, 3),
  { question: 'How do I make a loan enquiry?', answer: 'Choose Submit New Enquiry and select your loan type. The team will contact you to discuss your requirements. A request does not guarantee approval.' },
  { question: 'How do I book a consultation?', answer: 'Choose Book a Consultation and share a preferred date, time and contact method. Our team will contact you to confirm availability.' },
  { question: 'How can I track my enquiry?', answer: 'Enter your tracking ID and verify the code sent to your registered email. Refresh Status checks the latest recorded update.' },
  { question: 'What if I forgot my tracking ID?', answer: 'Choose Forgot Tracking ID and verify your registered email to view matching references.' },
  { question: 'How do I keep my information private?', answer: 'Enter verification codes only in the verification field. Never send passwords, PAN, Aadhaar, bank details or documents here. Restart the conversation on a shared device.' },
  { question: 'How do I contact SA Service?', answer: 'Contact Our Team offers a callback request and email support. Our hours are ' + CONTACT_INFO.hours + '.' },
];
const faqTargets: Screen[] = ['services','services','services','enquiry','consultation','track','recover','contact','contact'];

function interpret(text: string): Step {
  const ref = parseTrackingId(text);
  if (ref) return { screen: 'track', value: ref.id };
  const q = text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (/\b(forgot|lost|recover|misplaced|forget|find my)\b/.test(q)) return { screen: 'recover' };
  if (/\b(track|tracking|progress|status|update|follow up)\b/.test(q) || /^sa-/.test(text.toLowerCase())) return { screen: 'track' };
  if (/\b(callback|call me|call back)\b/.test(q)) return { screen: 'callback' };
  if (/\b(speak|contact|talk|someone|whatsapp|email|phone|human|call)\b/.test(q)) return { screen: 'contact' };
  if (/\b(calculator|calculate|emi|sip|fd|rd|estimate)\b/.test(q)) return { screen: 'calculators' };
  const questions = [/what services/, /eligib/, /document|paperwork/, /how.*loan/, /how.*consult/, /track/, /lost/, /privacy|safe|security/];
  const question = questions.findIndex(pattern => pattern.test(q));
  if (question >= 0) return { screen: 'faq', value: String(question) };
  const code = Object.keys(SERVICES_BY_CODE).find(key => SERVICES_BY_CODE[key].some(alias =>
    (' ' + q + ' ').includes(' ' + alias.toLowerCase().replace(/&/g,'and') + ' ')));
  const service = SERVICES.find(s => serviceCodeFor(s.value) === code);
  const value = code ? SERVICES_BY_CODE[code][0] : '';
  if (/\b(book|consultation|appointment|schedule)\b/.test(q)) return {screen:'consultation',value};
  if (/\b(enquiry|inquiry|submit|apply|request)\b/.test(q)) return {screen:'enquiry',value};
  if (service) return {screen:'detail',value:service.value};
  if (code) return {screen:'enquiry',value};
  if (/\b(services|loans|explore)\b/.test(q)) return {screen:'services'};
  if (/\b(faq|questions)\b/.test(q)) return {screen:'faq'};
  if (/^(hi|hello|hey|menu|home|main menu)$/.test(q)) return home;
  return {screen:'help'};
}

function Row({ icon: Icon, title, note, onClick, link }: {
  icon: LucideIcon; title: string; note?: string; onClick?: () => void; link?: string;
}) {
  const t = useCopy();
  const contents = <><Icon size={19} aria-hidden/><span>{t(title)}{note && <small>{t(note)}</small>}</span>
    {link ? <ArrowUpRight size={16} aria-hidden/> : <ChevronRight size={16} aria-hidden/>}</>;
  return link ? <a className="sa-row" href={link} target={link.startsWith('https') ? '_blank' : undefined} rel="noopener noreferrer">{contents}</a>
    : <button type="button" className="sa-row" onClick={onClick}>{contents}</button>;
}

export function FinancialAssistant({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useCopy();
  const [steps, setSteps] = useState<Step[]>([home]);
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<{user:string; reply:string}[]>([]);
  const [tracking, setTracking] = useState({ initialId: '', recover: false, key: 0 });
  const [warning, setWarning] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const {screen, value = ''} = steps[steps.length - 1];
  const service = SERVICES.find(item => item.value === value);
  const isTracking = screen === 'track' || screen === 'recover';
  function go(next: Screen, param = '') {
    setWarning('');
    setQuery('');
    if (next === 'track' || next === 'recover') {
      setTracking(prev => prev.recover !== (next === 'recover') || param
        ? {initialId:param, recover:next === 'recover', key:prev.key + 1} : prev);
    }
    setSteps(prev => next === 'menu' ? [home] : [...prev, {screen:next, value:param}]);
  }
  function back() {
    setWarning('');
    const previous = steps[steps.length - 2];
    if (previous?.screen === 'track' || previous?.screen === 'recover') {
      setTracking(t => t.recover === (previous.screen === 'recover') ? t :
        {key:t.key + 1, recover:previous.screen === 'recover', initialId:previous.value || ''});
    }
    setSteps(prev => prev.length > 1 ? prev.slice(0,-1) : [home]);
  }
  function reset() {
    go('menu');
    setHistory([]);
    setTracking(t => ({key:t.key + 1, initialId:'', recover:false}));
  }
  function visit(url: string) {
    onOpenChange(false);
    navigate(url);
  }
  const receive = useEffectEvent((event: Event) => {
    const action = (event as CustomEvent<{target: AssistantTarget; value: string}>).detail;
    if (action.target !== screen || action.value) go(action.target, action.value);
    onOpenChange(true);
  });
  useEffect(() => {
    const listener = (event: Event) => receive(event);
    window.addEventListener('sa:assistant', listener);
    return () => window.removeEventListener('sa:assistant', listener);
  }, []);
  useEffect(() => {
    const element = dialog.current!;
    if (!open) {
      if (!element.open) return;
      const timer = window.setTimeout(() => element.close(), document.documentElement.classList.contains('sa-reduce') ? 0 : 260);
      return () => window.clearTimeout(timer);
    }
    if (!element.open) element.showModal();
    const viewport = window.visualViewport;
    const resize = () => {
      element.style.setProperty('--chat-height', (viewport?.height || window.innerHeight) + 'px');
      element.style.setProperty('--chat-top', (viewport?.offsetTop || 0) + 'px');
    };
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    return () => {
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    if (scroll.current && content.current) scroll.current.scrollTop = content.current.offsetTop;
    content.current?.focus({preventScroll:true});
  }, [steps, open, history]);

  function ask(event: FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (!text) return;
    if (containsSensitivePII(text) || /\d{6,}|@/.test(text) && !parseTrackingId(text)) {
      setWarning('Please use the secure form fields for contact details and codes.');
      setQuery('');
      return;
    }
    if (text.toLowerCase() === 'back') return back();
    const next = interpret(text);
    const label = menu.find(([key]) => key === next.screen)?.[1] ||
      ({recover:'Forgot Tracking ID', detail:next.value, callback:'Request a callback', menu:'Main menu'} as Record<string,string>)[next.screen] || 'Contact our team for help';
    setHistory(h => [...h.slice(-19), {user: parseTrackingId(text) ? 'Track my enquiry' : text, reply:label}]);
    go(next.screen, next.value);
  }

  const contact = () => go('contact');
  return <>
    <button type="button" className="sa-launcher" aria-label={t("Open SA Financial Assistant")} aria-expanded={open}
      onClick={() => onOpenChange(true)}><StaticRobotFallback portrait/></button>
    <dialog ref={dialog} className="sa-assistant" data-visible={open} aria-label="SA Financial Assistant"
      onCancel={e => { e.preventDefault(); onOpenChange(false); }}
      onClick={e => { if (e.target === dialog.current) onOpenChange(false); }}>
      <div className="sa-shell">
        <header className="sa-chat-head">
          {screen !== 'menu' && <button type="button" aria-label={t("Back")} onClick={back}><ArrowLeft size={20}/></button>}
          <BrandMark layout="monogram" size={34} />
          <div><strong>SA Financial Assistant</strong><small>SA Services</small></div>
          <button type="button" aria-label={t("Restart conversation")} onClick={reset}><RotateCcw size={17}/></button>
          <button type="button" aria-label={t("Close assistant")} onClick={() => onOpenChange(false)}><X size={21}/></button>
        </header>
        <div className="sa-scroll" ref={scroll}>
          {history.length > 0 && <div className="sa-conversation" role="log" aria-label="Conversation history">
            {history.map(({user,reply},i) => <div key={i}><p>{user}</p><span>{reply}</span></div>)}
          </div>}
          <div ref={content} tabIndex={-1} className="sa-content" aria-label="Current step">
            <div className="sa-view" key={steps.length + screen + value}>
              {screen === 'menu' && <>
                <div className="sa-welcome">
                  <h2>{t("Welcome to SA Service.")}</h2>
                  <p>{t("Your financial journey, simplified. How can we assist you today?")}</p>
                </div>
                <div className="sa-options">
                  {menu.map(([key,title,Icon]) => <button type="button" key={key} onClick={() => go(key)}>
                    <span><Icon size={key === 'track' ? 21 : 19} aria-hidden/></span>
                    <strong>{t(title)}</strong>
                    {key === 'track' ? <ArrowUpRight size={22} aria-hidden/> : <ChevronRight size={16} aria-hidden/>}
                  </button>)}
                </div>
              </>}
              {screen === 'services' && <>
                <h2>{t("Explore Financial Services")}</h2>
                <p>{t("Choose a service to see the requirements and next steps.")}</p>
                {SERVICES.map(s => <Row key={s.id} title={s.value} icon={icons[serviceCodeFor(s.value)] || BriefcaseBusiness} onClick={() => go('detail', s.value)}/>)}
                <Row icon={Search} title="Find Financial Services" onClick={() => visit('/finder')}/>
                <Row icon={ClipboardList} title="Required Documents" onClick={() => visit('/documents')}/>
                <Row icon={Landmark} title="Compare Loans" onClick={() => visit('/compare')}/>
              </>}
              {screen === 'detail' && service && <>
                <h2>{t(service.value)}</h2><p>{t(service.description)}</p>
                {[['General eligibility', service.eligibility], ['Typical documents', service.documents]].map(([label,items]) =>
                  <details key={String(label)}><summary>{t(String(label))}</summary><ul>{(items as string[]).map(item => <li key={item}>{item}</li>)}</ul></details>)}
                <button className="sa-primary" onClick={() => go('enquiry', value)}>{t("Submit Enquiry")} <ArrowUpRight size={16}/></button>
                <Row icon={CalendarDays} title="Book a Consultation" onClick={() => go('consultation',value)}/>
                <Row icon={Calculator} title={service.calculatorLabel} onClick={() => visit('/tools?calc=' + service.calculatorId)}/>
                <Row icon={FileText} title="View Full Service" onClick={() => visit('/services/' + service.slug)}/>
              </>}
              {screen === 'calculators' && <>
                <h2>{t("Financial Calculators")}</h2>
                <p>{t("Open a calculator to adjust its assumptions. Estimates use your inputs and do not guarantee returns or approval.")}</p>
                <Row icon={ClipboardList} title="Check Loan Eligibility" onClick={() => visit('/eligibility')}/>
                {CALCULATORS.map(c => <Row key={c.id} icon={Calculator} title={c.label} note={c.subtitle} onClick={() => visit('/tools?calc=' + c.id)}/>)}
              </>}
              {screen === 'faq' && <>
                <h2>{t("Frequently Asked Questions")}</h2>
                {faq.map(({question,answer},i) => <details key={question} open={value === String(i)}>
                  <summary>{t(question)}</summary><p>{t(answer)}</p>
                  <button className="sa-link" onClick={() => go(faqTargets[i])}>{t(menu.find(m => m[0] === faqTargets[i])?.[1] || 'Forgot Tracking ID')} →</button>
                </details>)}
              </>}
              {(screen === 'contact' || screen === 'help' || (screen === 'detail' && !service)) && <>
                <h2>{t("Contact Our Team")}</h2>
                {screen !== 'contact' && <p>{t("I don’t have a reliable answer for that. Our team can help with your specific question.")}</p>}
                <p>{CONTACT_INFO.hours}</p>
                <Row icon={Headphones} title="Request a callback" onClick={() => go('callback')}/>
                {contactLinks.phone && <Row icon={Phone} title="Call SA Service" note={contactLinks.phone} link={'tel:' + contactLinks.phone.replace(/\s/g,'')}/>}
                {contactLinks.whatsappUrl && <Row icon={MessageCircle} title="WhatsApp consultation" link={contactLinks.whatsappUrl}/>}
                <Row icon={Mail} title="Send an email" note={CONTACT_INFO.email} link={'mailto:' + CONTACT_INFO.email}/>
                <Row icon={ArrowUpRight} title="Visit Contact Us" onClick={() => visit('/#contact')}/>
              </>}
            </div>
            {steps.map((step, i) => (step.screen === 'consultation' || step.screen === 'callback' || step.screen === 'enquiry') &&
              <div key={i + step.screen + step.value} hidden={i !== steps.length - 1} className="sa-msg-enter">
                <AssistantForm kind={step.screen} service={step.value || ''} contact={contact}/>
              </div>)}
            <EnquiryTracking key={tracking.key} {...{initialId:tracking.initialId, recover:tracking.recover}} active={open && isTracking}
              contact={contact} onTrack={ref => go('track',ref)} onRecovery={() => go('recover')}/>
          </div>
        </div>
        <footer className="sa-compose">
          {screen !== 'menu' && <button className="sa-main-menu" onClick={() => go('menu')}><House size={14}/> {t("Back to Main Menu")}</button>}
          {warning && <p role="alert">{warning}</p>}
          <form onSubmit={ask}>
            <input aria-label={t("Ask SA Financial Assistant")} placeholder={t("Ask a question or enter an ID")} value={query} onChange={e => setQuery(e.target.value)} maxLength={180} autoComplete="off"/>
            <button type="submit" disabled={!query.trim()} aria-label={t("Send message")}><ArrowUp size={20}/></button>
          </form>
        </footer>
      </div>
    </dialog>
  </>;
}
