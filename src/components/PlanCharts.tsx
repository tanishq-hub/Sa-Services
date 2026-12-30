import { useId, useState } from 'react';
import { Download, TrendingUp } from 'lucide-react';
import { formatINR, repaymentSchedule } from '../utils/finance';
import { useCopy } from '../hooks/useCopy';

export function Trend({ title, points, labels, monthly = false }: {
  title: string; points: number[][]; labels: string[]; monthly?: boolean;
}) {
  const t = useCopy();
  const id = useId();
  const end = points.length - 1;
  const [position, setPosition] = useState<number | null>(null);
  const index = Math.min(position ?? end, end);
  const peak = Math.max(1, ...points.flat());
  const x = (i: number) => 6 + 588 * i / Math.max(1, end);
  const y = (v: number) => 171 - v / peak * 160;
  const path = (series: number) => points.map((row, i) =>
    (i ? 'L' : 'M') + x(i) + ',' + y(row[series])).join(' ');
  const unit = t(monthly ? 'Month' : 'Year');
  return (
    <section className="pl-trend">
      <div className="pl-spread">
        <h3><TrendingUp size={19} aria-hidden />{t(title)}</h3>
        <strong>{unit} {index}</strong>
      </div>
      <div className="pl-key">
        {labels.map((label, i) => <span key={label}>{t(label)} <b>{formatINR(points[index][i])}</b></span>)}
      </div>
      <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden
        onPointerMove={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          setPosition(Math.min(end, Math.max(0, Math.round(((event.clientX - rect.left) / rect.width * 600 - 6) * end / 588))));
        }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/>
        </linearGradient></defs>
        {[11,51,91,131,171].map(v => <path key={v} d={'M6,' + v + 'h588'} stroke="var(--color-border-subtle)" strokeDasharray="3 5"/>)}
        <path d={path(0) + 'L594,171 H6 Z'} fill={'url(#' + id + ')'}/>
        <path d={'M'+x(index)+',6V171'} stroke="var(--color-text-secondary)" strokeDasharray="4 4"/>
        {labels.map((label,i) => <g key={label} color={i ? 'var(--pl-alt)' : 'currentColor'}>
          <path d={path(i)} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeDasharray={i ? '7 5' : undefined}/>
          <circle cx={x(index)} cy={y(points[index][i])} r="5" fill="currentColor"/>
        </g>)}
      </svg>
      <input type="range" min="0" max={end} value={index} aria-label={t(title)}
        aria-valuetext={[unit + ' ' + index, ...labels.map((l,i) => t(l) + ' ' + formatINR(points[index][i]))].join(', ')}
        onChange={e => setPosition(Number(e.target.value))}/>
      <div className="pl-spread pl-note"><span>{unit} 0</span><span>{unit} {end}</span></div>
    </section>
  );
}

export function downloadFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function LoanTimeline({ amount, rate, years, extra = 0, upfront = 0, simulate = false }: {
  amount: number; rate: number; years: number; extra?: number; upfront?: number; simulate?: boolean;
}) {
  const t = useCopy();
  const [page, setPage] = useState(0);
  const baseline = repaymentSchedule(amount, rate, years);
  const rows = simulate ? repaymentSchedule(amount, rate, years, extra, upfront) : baseline;
  const start = Math.max(0, amount - upfront);
  const points = [[start, amount], ...baseline.map((row, i) => [rows[i]?.balance ?? 0, row.balance])];
  const last = Math.max(0, Math.ceil(rows.length / 12) - 1);
  const current = Math.min(page, last);
  const headers = ['Month','Payment','Principal','Interest','Balance'].map(t);
  function csv() {
    const data = rows.map(row => [row.month, ...[row.payment,row.principalPaid,row.interest,row.balance].map(n => n.toFixed(2))]);
    if (upfront) data.unshift([0, amount-start, amount-start, 0, start]);
    const text = [headers, ...data].map(row => row.join(',')).join('\r\n');
    downloadFile(new Blob(['\uFEFF', text], {type:'text/csv;charset=utf-8'}), 'SA-repayment.csv');
  }
  return <section className="pl-card pl-timeline">
    <Trend title="Outstanding balance" points={points} monthly
      labels={simulate ? ['With prepayment','Original loan'] : ['Balance']} />
    <div>
      <div className="pl-spread">
        <h2>{t('Repayment schedule')}</h2>
        <button className="pl-btn" onClick={csv}><Download size={16}/>{t('Download CSV')}</button>
      </div>
      <p className="pl-note">{t('Fixed rate, monthly payments. Displayed amounts are rounded.')}</p>
      {simulate && <p className="pl-note">{t('Paid before month one')} · {formatINR(amount-start)}. {t('Extra payments shorten the term. No penalties included.')}</p>}
      {rows.length === 0 ? <p>{t('Fully paid upfront')}</p> : <>
        <div className="pl-scroll" tabIndex={0} role="region" aria-label={t('Repayment schedule')}>
          <table className="pl-table">
            <thead><tr>{headers.map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
            <tbody>{rows.slice(current*12,current*12+12).map(row =>
              <tr key={row.month}><th scope="row">{row.month}</th>
                {[row.payment,row.principalPaid,row.interest,row.balance].map((v,i) => <td key={i}>{formatINR(v)}</td>)}
              </tr>)}</tbody>
          </table>
        </div>
        <div className="pl-spread">
          <button className="pl-btn" disabled={!current} onClick={() => setPage(current-1)}>{t('Previous')}</button>
          <span aria-live="polite">{t('Year')} {current+1} / {last+1}</span>
          <button className="pl-btn" disabled={current===last} onClick={() => setPage(current+1)}>{t('Next')}</button>
        </div>
      </>}
    </div>
  </section>;
}
