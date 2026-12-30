import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Download, MessageCircle, Trash2, X } from 'lucide-react';
import { useCopy } from '../hooks/useCopy';
import { downloadFile } from './PlanCharts';
import './planning.css';

type Snapshot = { id: number; title: string; rows: string[][]; note: string };
const key = 'sa.plans.v1';
const limit = 12;

function readPlans(): Snapshot[] {
  const data = JSON.parse(localStorage.getItem(key) || '[]');
  if (!Array.isArray(data)) return [];
  return data.filter(p => p && Number.isSafeInteger(p.id) && typeof p.title === 'string'
    && typeof p.note === 'string' && Array.isArray(p.rows) && p.rows.length > 0
    && p.rows.every((r: unknown) => Array.isArray(r) && r.length === 2 && r.every(s => typeof s === 'string'))).slice(0,limit);
}

function formatLabel(label:string, t: (key:string)=>string) {
  return /^[ABC] · /.test(label) ? label.slice(0,4) + t(label.slice(4)) : t(label);
}

function formatValue(value:string, t: (key:string)=>string) {
  return /^\d+ (months|years)$/.test(value) ? value.replace(/(months|years)$/,t) : t(value);
}

export function ReportActions({ title, rows, allowSave = true, note = 'Illustrative estimates for financial planning purposes only.' }: {
  title: string; rows: string[][]; allowSave?: boolean; note?: string;
}) {
  const t = useCopy();
  const modal = useRef<HTMLDialogElement>(null);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const translated = rows.map(([k,v]) => [formatLabel(k,t),formatValue(v,t)]);
  const message = ['SA Services · '+t(title), ...translated.map(row => row.join(' — ')), t(note)].join('\n');

  function save() {
    try {
      const plans = readPlans();
      if (plans.length >= limit) return setFeedback('Delete a saved plan to make room.');
      localStorage.setItem(key, JSON.stringify([{id:Date.now(),title,rows,note},...plans]));
      setFeedback('Saved on this device');
    } catch { setFeedback('Browser storage unavailable'); }
  }
  async function pdf() {
    setBusy(true);
    setFeedback('');
    try {
      const { reportPdf } = await import('../utils/reportPdf');
      downloadFile(await reportPdf(t(title),translated,t(note)), 'SA-Services-report.pdf');
    } catch { setFeedback('PDF unavailable. Please retry.'); }
    finally { setBusy(false); }
  }
  return <div className="pl-reports">
    <div className="pl-actions">
      <button className="pl-btn pl-primary" disabled={busy} onClick={pdf}><Download size={16}/>{busy ? t('Preparing…') : t('Download PDF')}</button>
      {allowSave && <button className="pl-btn" onClick={save}><Bookmark size={16}/>{t('Save on device')}</button>}
      <button className="pl-btn" onClick={() => modal.current?.showModal()}><MessageCircle size={16}/>{t('Share on WhatsApp')}</button>
      {allowSave && <Link className="pl-link" to="/plan?tool=saved">{t('Saved plans')} →</Link>}
    </div>
    {allowSave && <p className="pl-note">{t('Saved figures are visible to anyone using this browser.')}</p>}
    <div role="status">{t(feedback)}</div>
    <dialog className="pl-modal" ref={modal} aria-label={t('Review before sharing')}>
      <div className="pl-spread"><h3>{t('Review before sharing')}</h3>
        <button className="pl-btn" aria-label={t('Close')} onClick={() => modal.current?.close()}><X size={18}/></button></div>
      <p className="pl-note">{t('Continuing sends these figures to WhatsApp. Choose your recipient there.')}</p>
      <p className="pl-message">{message}</p>
      <a className="pl-btn pl-primary" target="_blank" rel="noopener noreferrer"
        href={'https://wa.me/?text='+encodeURIComponent(message)} onClick={() => modal.current?.close()}>{t('Continue to WhatsApp')}</a>
    </dialog>
  </div>;
}

export function SavedPlans() {
  const t = useCopy();
  const [items,setItems] = useState(() => { try {return readPlans();} catch {return null;} });
  const [selected,setSelected] = useState<number[]>([]);
  const [error,setError] = useState(false);
  if (!items) return <p>{t('Browser storage unavailable')}</p>;
  function remove(id: number) {
    if (!items) return;
    try {
      const next = items.filter(p => p.id !== id);
      localStorage.setItem(key,JSON.stringify(next));
      setItems(next);
      setSelected(selected.filter(i => i !== id));
    } catch {setError(true);}
  }
  const chosen = items.filter(p => selected.includes(p.id));
  const fields = Array.from(new Set(chosen.flatMap(p => p.rows.map(r => r[0]))));
  return <section className="pl-card">
    <div className="pl-spread"><h2>{t('Saved plans')} · {items.length}/{limit}</h2>
      <Link className="pl-link" to="/tools">{t('Financial Calculators')} →</Link></div>
    <p className="pl-note">{t(items.length ? 'Select up to three saved results to compare.' : 'Save a calculation to see it here.')}</p>
    {error && <p role="alert">{t('Browser storage unavailable')}</p>}
    {items.map((p,i) => <div className="pl-saved" key={p.id}>
      <label><input type="checkbox" checked={selected.includes(p.id)} disabled={!selected.includes(p.id) && selected.length>=3}
        onChange={e => setSelected(e.target.checked ? [...selected,p.id] : selected.filter(id=>id!==p.id))}/>
        <span>#{items.length-i} · {t(p.title)} <small>{new Date(p.id).toLocaleString('en-IN')}</small></span></label>
      <strong>{t(p.rows[0][1])}</strong>
      <button className="pl-btn" aria-label={t('Delete')+' '+t(p.title)} onClick={()=>remove(p.id)}><Trash2 size={16}/></button>
    </div>)}
    {!!chosen.length && <div className="pl-scroll" tabIndex={0}>
      <table className="pl-table"><thead><tr><th>{t('Comparison')}</th>
        {chosen.map(p => <th key={p.id}>#{items.length-items.indexOf(p)} · {t(p.title)}</th>)}</tr></thead>
        <tbody>{fields.map(field => <tr key={field}>
          <th scope="row">{formatLabel(field,t)}</th>
          {chosen.map(p => <td key={p.id}>{formatValue(p.rows.find(r => r[0]===field)?.[1] ?? '—',t)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
