import { useCopy } from '../hooks/useCopy';
import { useState } from 'react';

export function PlanField({ label, value, onChange, min = 0, max = 1000000000, decimals = false }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; decimals?: boolean;
}) {
  const t = useCopy();
  const [draft,setDraft] = useState<string | null>(null);
  const number = Number(draft);
  const invalid = draft !== null && (!draft || number < min || number > max || (!decimals && !Number.isInteger(number)));
  return <label className="pl-field">
    {t(label)}
    <input type="number" inputMode={decimals ? 'decimal':'numeric'} min={min} max={max} step={decimals ? 'any' : 1}
      value={draft ?? value} aria-invalid={invalid}
      onChange={e => {
        const text = e.target.value;
        setDraft(text);
        const n = Number(text);
        if (text && Number.isFinite(n) && n >= min && n <= max && (decimals || Number.isInteger(n))) onChange(n);
      }}
      onBlur={() => setDraft(null)}/>
    {invalid && <small role="alert">{t('Enter a value in range')} · {min} – {max}</small>}
  </label>;
}

export function Bars({ items }: { items: {label:string; value:string; share:number}[] }) {
  const t = useCopy();
  return <div className="pl-bars">
    {items.map(({label,value,share}) => <div key={label}>
      <div className="pl-spread"><span>{t(label)}</span><b>{value}</b></div>
      <div className="pl-meter"><div style={{width: Math.max(0, Math.min(100, share * 100)) + '%'}}/></div>
    </div>)}
  </div>;
}
