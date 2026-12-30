import { useCopy } from '../hooks/useCopy';
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, Check, LoaderCircle, LockKeyhole, Mail, Phone, RefreshCw, Search } from 'lucide-react';
import { parseTrackingId } from '../../shared/tracking.mjs';

type Progress = {
  enquiryId: string;
  selectedService: string;
  submittedDate: string;
  status: string;
  progressStage: string;
  customerUpdate: string;
  lastUpdated: string;
  followUpDate: string;
  timeline?: {label: string; state: 'completed' | 'current' | 'pending'}[];
};

type Action = 'initiate' | 'verify' | 'progress' | 'refresh';
type Session = { token: string; expires: number };
type Summary = Pick<Progress, 'enquiryId' | 'submittedDate' | 'selectedService'>;
const EMPTY_UPDATE = 'Our team is currently reviewing your enquiry. Further updates will appear here when available.';
const UNAVAILABLE = 'Tracking is temporarily unavailable. Please try again later or contact our team.';
const ERRORS: Record<string, string> = {
  invalid_id: 'Please check your tracking ID. Both SA-HLD01-26 and SA-202612-0001 formats are accepted.',
  invalid_email: 'Please enter the registered email address.',
  invalid_code: 'This code is incorrect or has expired. Check the latest email or request a new code.',
  expired_session: 'Your session has expired. Please verify your enquiry again.',
  missing: 'We couldn’t retrieve progress for this enquiry. Please try again or contact our team.',
  limited: 'Too many requests. Please wait a few minutes before trying again.',
};
const primary = 'w-full flex items-center justify-center gap-2 rounded-full bg-charcoal text-pure-white px-3 py-2.5 font-semibold cursor-pointer hover:bg-dark-surface transition-colors duration-300 sa-ease disabled:cursor-wait disabled:opacity-70';
const secondary = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-border-subtle px-2 py-2 hover:bg-mint-light transition-colors duration-300 sa-ease cursor-pointer disabled:opacity-50';
const input = 'w-full rounded-md border border-border-subtle bg-off-white px-3 py-2 text-[16px] font-medium tracking-wide focus:outline-2 focus:outline-mint-deep';

function ProgressCard({ data, busy, refresh }: { data: Progress; busy: boolean; refresh: () => void }) {
  const t = useCopy();
  const completed = data.status === 'Completed';
  return (
    <article aria-label="Enquiry progress" className="sa-msg-enter rounded-xl border border-border-subtle bg-pure-white overflow-hidden">
      <header className="bg-charcoal text-pure-white px-3.5 py-3">
        <p className="text-mint-primary font-semibold tracking-wider">{data.enquiryId}</p>
        <p className="text-[18px] leading-snug font-semibold mt-1">{t(data.selectedService || 'Service not recorded')}</p>
        <p className="text-[12px] mt-1 text-white">{t("Submitted")} · {data.submittedDate || t('Date not recorded')}</p>
      </header>
      <div className="p-4 space-y-4" aria-live="polite">
        <div key={data.status + data.progressStage} className="sa-msg-enter space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary">{t("Status")}</span>
            <strong className="inline-flex items-center gap-1.5 rounded-full bg-mint-light px-2.5 py-1 text-script-on-mint font-semibold">
              {completed ? <Check size={14} aria-hidden /> : data.status && <span className="size-2 rounded-full bg-mint-deep" />}
              {t(data.status || 'Not recorded')}
            </strong>
          </div>
          {data.timeline?.length ? (
            <ol aria-label="Recorded progress" className="sa-timeline">
              {data.timeline.map(step => <li key={step.label} data-stage={t(step.state)}>
                <span aria-hidden>{step.state === 'completed' && <Check size={12}/>}</span>
                <div>{t(step.label)}<small>{step.state}</small></div>
              </li>)}
            </ol>
          ) : <div className="border-l-[3px] border-mint-primary pl-2.5">
            <p className="text-text-secondary text-[12px]">{t("Current stage")}</p>
            <p className="font-semibold">{t(data.progressStage || 'Not recorded')}</p>
          </div>}
        </div>
        <div key={data.customerUpdate} className="sa-msg-enter rounded-md bg-off-white p-2.5">
          <p className="font-semibold mb-1">{t("Customer update")}</p>
          <p className="whitespace-pre-wrap leading-relaxed">{data.customerUpdate.trim() ? data.customerUpdate : t(EMPTY_UPDATE)}</p>
        </div>
        {data.followUpDate && (
          <p className="flex items-center gap-1.5"><CalendarDays size={14} aria-hidden />{t("Next follow-up")} · {data.followUpDate}</p>
        )}
        <p className="text-text-secondary text-[12px]">{t("Last updated")}<br /><span className="text-charcoal">{data.lastUpdated || t('Not recorded')}</span></p>
        <button className={primary} type="button" onClick={refresh} disabled={busy}>
          <RefreshCw size={14} aria-hidden className={busy ? 'motion-safe:animate-spin' : ''} />
          {busy ? t('Refreshing…') : t('Refresh Status')}
        </button>
      </div>
    </article>
  );
}

export function EnquiryTracking({ active, initialId, recover, contact, onTrack, onRecovery }: {
  active: boolean; initialId: string; recover: boolean; contact: () => void;
  onTrack: (id: string) => void; onRecovery: () => void;
}) {
  const t = useCopy();
  const [id, setId] = useState(initialId);
  const [email, setEmail] = useState('');
  const [references, setReferences] = useState<Summary[] | null>(null);
  const [challenge, setChallenge] = useState('');
  const [code, setCode] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const request = useRef<AbortController | null>(null);

  function reset(expired = false) {
    request.current?.abort();
    request.current = null;
    setBusy(null);
    setProgress(null);
    setSession(null);
    setCode('');
    setChallenge('');
    setReferences(null);
    setResendAt(0);
    if (!expired) setId('');
    setError(expired ? ERRORS.expired_session : '');
  }

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => reset(true), Math.max(0, session.expires - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    if (!resendAt) return;
    const timer = window.setTimeout(() => setResendAt(0), Math.max(0, resendAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [resendAt]);
  useEffect(() => {
    if (!references) return;
    const timer = window.setTimeout(() => reset(true), 300000);
    return () => window.clearTimeout(timer);
  }, [references]);

  // Reopening the assistant is a new status request, never a cached report.
  const onVisibilityChange = useEffectEvent(() => {
    if (!active) {
      setProgress(null);
      setReferences(null);
      return;
    }
    if (session && session.expires <= Date.now()) reset(true);
    else if (session && !request.current) void send('progress');
  });
  useEffect(() => { onVisibilityChange(); }, [active]);

  async function send(action: Action, token = session?.token) {
    const enquiryId = id.trim().toUpperCase();
    if (!recover && !parseTrackingId(enquiryId)) return setError(ERRORS.invalid_id);
    if (action === 'verify' && !/^\d{6}$/.test(code)) return setError('Enter the six-digit code.');
    setId(enquiryId);
    setBusy(action);
    setError('');
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 22000);
    try {
      const route = recover ? (action === 'verify' ? 'recover-verify' : 'recover') : action;
      const response = await fetch('/api/tracking/' + route, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify({ ...(recover ? {email: email.trim()} : {enquiryId}), ...(action === 'verify' ? { challenge, code } : {}) }),
        cache: 'no-store',
        signal: controller.signal,
      });
      const data = await response.json();
      if (request.current !== controller) return;
      if (action === 'verify') setCode('');
      if (!response.ok || !data?.ok) {
        if (data?.error === 'expired_session') return reset(true);
        setProgress(null);
        setError(ERRORS[data?.error] || UNAVAILABLE);
      } else if (action === 'initiate') {
        setChallenge(data.challenge);
        setCode('');
        setResendAt(Date.now() + 60000);
      } else if (recover && action === 'verify') {
        setReferences(data.references);
        setEmail('');
        setChallenge('');
      } else if (action === 'verify') {
        setSession({ token: data.session, expires: Date.now() + data.expiresIn });
        setChallenge('');
        await send('progress', data.session);
      } else {
        setProgress(data.progress);
      }
    } catch {
      if (request.current === controller) {
        setError(UNAVAILABLE);
        setProgress(null);
      }
    } finally {
      window.clearTimeout(timer);
      if (request.current === controller) {
        request.current = null;
        setBusy(null);
      }
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy) void send(challenge ? 'verify' : 'initiate');
  }

  if (!active) return null;
  return (
    <div className="space-y-2 text-[14px] leading-normal font-body font-[400] text-charcoal [overflow-wrap:anywhere]">
      {references ? (
        <div className="sa-msg-enter space-y-3">
          <h2>{t("Your tracking IDs")}</h2>
          <p>{references.length ? t('Select a reference to verify and open its progress report.') : t('No matching enquiries are available.')}</p>
          {references.map(row => <button className="sa-row" type="button" key={row.enquiryId} onClick={() => onTrack(row.enquiryId)}>
            <Search size={17}/><span>{row.enquiryId}<small>{t(row.selectedService)} · {row.submittedDate}</small></span>
          </button>)}
        </div>
      ) : progress ? (
        <ProgressCard data={progress} busy={!!busy} refresh={() => void send('refresh')} />
      ) : session ? (
        <button type="button" className={primary + ' sa-msg-enter'} disabled={!!busy} onClick={() => void send('refresh')}>
          {busy ? t('Retrieving progress…') : t('Refresh Status')}
        </button>
      ) : (
        <form key={challenge || 'id'} onSubmit={submit} className="sa-msg-enter space-y-3 bg-pure-white rounded-xl border border-border-subtle p-3.5">
          <div className="flex items-center gap-2">
            <span className="grid place-items-center rounded-full bg-mint-light size-8 text-script-on-mint">
              {challenge ? <Mail size={16} aria-hidden /> : <LockKeyhole size={16} aria-hidden />}
            </span>
            <p className="text-[17px] font-semibold">{challenge ? t('Check your email') : recover ? t('Forgot Tracking ID') : t('Track My Enquiry')}</p>
          </div>
          {challenge ? (
            <>
              <p>{!recover && <strong>{id} · </strong>}{t('If we find a match, we’ll send a code to the registered email. It expires in 5 minutes.')}</p>
              <label className="block">
                <span className="block font-semibold mb-1">{t("Verification code")}</span>
                <input type="text" className={input + ' text-center tracking-[0.35em]'} inputMode="numeric"
                  autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code} disabled={!!busy}
                  onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
              </label>
            </>
          ) : recover ? (
            <label className="block">{t("Registered email")}
              <input type="email" required maxLength={160} autoComplete="email" value={email} className={input}
                disabled={!!busy} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
          ) : (
            <>
              <p>{t("Enter the reference you received when you submitted your enquiry. We’ll verify your registered email first.")}</p>
              <label className="block">
                <span className="block font-semibold mb-1">{t("Tracking ID")}</span>
                <input type="text" className={input} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  placeholder="SA-HLD01-26" value={id} maxLength={24} disabled={!!busy}
                  onChange={e => setId(e.target.value.toUpperCase())} />
              </label>
            </>
          )}
          <button className={primary} type="submit" disabled={!!busy}>
            <span key={busy} className="sa-msg-enter inline-flex gap-2 items-center" aria-live="polite">
              {busy ? <LoaderCircle className="motion-safe:animate-spin" size={15} aria-hidden /> : <ArrowRight size={15} aria-hidden />}
              {busy === 'initiate' ? t('Requesting code…') : busy ? t('Verifying…') : challenge ? (recover ? t('Verify & Recover IDs') : t('Verify & View Status')) : t('Send Email Code')}
            </span>
          </button>
          {challenge && (
            <button type="button" className="w-full cursor-pointer disabled:cursor-default text-script-green disabled:text-text-secondary" disabled={!!busy || !!resendAt} onClick={() => void send('initiate')}>
              {resendAt ? t('Resend available after one minute') : t('Resend Code')}
            </button>
          )}
        </form>
      )}
      {error && <p role="alert" className="sa-msg-enter text-red-800 bg-white px-3 py-2 rounded-md">{t(error)}</p>}
      <div className="flex flex-col gap-1 font-medium">
        {(challenge || session || references) && <button type="button" className={secondary} onClick={() => reset()}><Search size={15} aria-hidden />{recover ? t('Use another email') : t('Track Another Enquiry')}</button>}
        {!recover && !session && <button type="button" className={secondary} onClick={onRecovery}>{t("Forgot Tracking ID")}</button>}
        <button type="button" className={secondary} onClick={contact}><Phone size={15} aria-hidden />{t("Contact Our Team")}</button>
      </div>
    </div>
  );
}
