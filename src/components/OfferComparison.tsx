import { useState } from 'react';
import { Plus, Minus, Check } from 'lucide-react';
import { useCopy } from '../hooks/useCopy';
import { calculateLoanBreakdown, formatINR as money } from '../utils/finance';
import { PlanField } from './PlanFields';
import { LoanTimeline } from './PlanCharts';
import { ReportActions } from './ReportActions';

const examples = [
  { name:'A', rate:8.5, fee:1, years:15 },
  { name:'B', rate:8.75, fee:0.25, years:15 },
  { name:'C', rate:9, fee:0, years:15 },
];

export function OfferComparison() {
  const t = useCopy();
  const [amount,setAmount] = useState(2500000);
  const [offers,setOffers] = useState(examples);
  const [third,setThird] = useState(false);
  const [selected,setSelected] = useState(0);
  const visible = offers.slice(0, third ? 3 : 2);
  const costs = visible.map(o=>calculateLoanBreakdown(amount,o.rate,o.years,o.fee));
  const lowest = Math.min(...costs.map(c=>Math.round(c.totalCostWithFee)));
  const result = (i: number) => [
    ['Estimated Monthly EMI',money(costs[i].monthlyEmi)],
    ['Total Interest Payable',money(costs[i].totalInterest)],
    ['Processing fee',money(costs[i].processingFee)],
    ['Total including fee',money(costs[i].totalCostWithFee)],
  ];
  const rows = [['Loan Amount (₹)',money(amount)], ...visible.flatMap((o,i) => [
    ['Annual Interest Rate (%)',o.rate+'%'],['Duration (Years)',String(o.years)],
    ['Processing fee (%)',o.fee+'%'],...result(i),
  ].map(([label,value])=>[o.name+' · '+label,value]))];
  const note = 'Example rates only. Compare fixed monthly payments and one upfront fee. Other charges are excluded.';
  return <>
    <section className="pl-card">
      <div className="pl-spread">
        <div><h2>{t('Compare loan offers')}</h2><p className="pl-note">{t(note)}</p></div>
        <button className="pl-btn" onClick={() => {setThird(!third); if(selected===2) setSelected(0);}}>
          {third ? <Minus size={16}/> : <Plus size={16}/>}{t(third?'Remove offer C':'Add offer C')}
        </button>
      </div>
      <div className="pl-fields">
        <PlanField label="Loan Amount (₹)" value={amount} min={1} max={100000000} onChange={setAmount}/>
      </div>
      <div className="pl-scroll pl-compact" tabIndex={0} role="region" aria-label={t('Comparison')}>
        <table className="pl-table">
          <thead><tr><th>{t('Offer')}</th>{visible.map(o=><th scope="col" key={o.name}>{o.name}</th>)}</tr></thead>
          <tbody>
            {result(0).map(([label],i) => <tr key={label}>
              <th scope="row">{t(label)}</th>
              {visible.map((o,j) => <td key={o.name}>{result(j)[i][1]}</td>)}
            </tr>)}
          </tbody>
        </table>
      </div>
      <div className="pl-offers">
        {visible.map((offer,i) => {
          const difference = Math.round(costs[i].totalCostWithFee)-lowest;
          function update(field: 'years'|'rate'|'fee', n:number) {
            setOffers(offers.map((o,j)=>i===j ? {...o,[field]:n} : o));
          }
          return <fieldset className="pl-offer" key={offer.name} data-lowest={!difference}>
            <legend>{t('Offer')} {offer.name}</legend>
            <div className="pl-fields">
              <PlanField label="Annual rate (%)" value={offer.rate} onChange={n=>update('rate',n)} max={50} decimals/>
              <PlanField label="Years" value={offer.years} min={1} max={40} onChange={n=>update('years',n)}/>
              <PlanField label="Processing fee (%)" value={offer.fee} max={20} onChange={n=>update('fee',n)} decimals/>
            </div>
            {result(i).map(([key,value]) => <div key={key} className="pl-spread"><span>{t(key)}</span><b>{value}</b></div>)}
            <div className="pl-offer-cost">{difference ? '+'+money(difference)+' · '+t('Above lowest total') :
              <><Check size={17}/>{t('Lowest total cost')}</>}</div>
            <button className="pl-btn" aria-pressed={selected===i} onClick={()=>setSelected(i)}>{t('Repayment schedule')} · {offer.name}</button>
          </fieldset>;
        })}
      </div>
      <ReportActions title="Compare loan offers" rows={rows} note={note}/>
    </section>
    <h2 className="mt-7 font-headline text-headline-md">{t('Offer')} {offers[selected].name}</h2>
    <LoanTimeline key={selected} amount={amount} rate={offers[selected].rate} years={offers[selected].years}/>
  </>;
}
