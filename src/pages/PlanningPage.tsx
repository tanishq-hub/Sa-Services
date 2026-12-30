import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Goal, HeartPulse, RotateCcw, ShieldCheck, Wallet } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { Bars, PlanField } from '../components/PlanFields';
import { Trend } from '../components/PlanCharts';
import { ReportActions, SavedPlans } from '../components/ReportActions';
import { useCopy } from '../hooks/useCopy';
import { formatINR as money } from '../utils/finance';
import { monthlyBudget, goalPlan, reservePlan, healthScore } from '../utils/planning';

const tools = [
  { id: 'budget', title: 'Monthly budget', icon: Wallet },
  { id: 'health', title: 'Financial health score', icon: HeartPulse },
  { id: 'goal', title: 'Goal planner', icon: Goal },
  { id: 'emergency', title: 'Emergency fund', icon: ShieldCheck },
  { id: 'saved', title: 'Saved plans', icon: Bookmark },
];

const fields = {
  income: ['Monthly net income (₹)', 80000, 1],
  essentials: ['Monthly essentials (₹)', 30000, 0],
  flexible: ['Other monthly spending (₹)', 12000, 0],
  debt: ['Monthly debt payments (₹)', 15000, 0],
  savings: ['Available emergency savings (₹)', 90000, 0],
  reserve: ['Months of cover', 6, 1, 60],
  targetRate: ['Savings target (%)', 20, 1, 100],
  debtLimit: ['Debt payment limit (%)', 30, 1, 100],
  monthly: ['Monthly savings (₹)', 10000, 0],
  goal: ['Target amount (₹)', 1000000, 1],
  existing: ['Already invested (₹)', 100000, 0],
  years: ['Duration (Years)', 5, 1, 50],
  rate: ['Expected annual return (%)', 7, 0, 30],
} as const;
type Key = keyof typeof fields;
const groups: Record<string,Key[]> = {
  budget: ['income','essentials','flexible','debt'],
  health: ['income','essentials','flexible','debt','savings','targetRate','debtLimit','reserve'],
  emergency: ['essentials','debt','reserve','savings','monthly'],
  goal: ['goal','existing','years','rate'],
};
const initial = Object.fromEntries(Object.entries(fields).map(([k,field]) => [k,field[1]])) as Record<Key, number>;
const goals = ['Home purchase','Car','Education','Retirement','Other'];

export function PlanningPage() {
  const t = useCopy();
  const [params] = useSearchParams();
  const tool = tools.find(item => item.id === params.get('tool')) ?? tools[0];
  const [values,setValues] = useState(initial);
  const [goal,setGoal] = useState(goals[0]);
  const [reset,setReset] = useState(0);
  const {income, essentials, flexible, debt, savings, reserve, monthly, targetRate, debtLimit} = values;
  const budget = monthlyBudget(income,essentials,flexible,debt);
  const health = healthScore(income,essentials+flexible,debt,savings,targetRate,debtLimit,reserve);
  const emergency = reservePlan(essentials+debt,reserve,savings,monthly);
  const plan = goalPlan(values.goal,values.existing,values.years,values.rate);
  const keys = groups[tool.id] || [];
  const inputs = keys.map(k => [fields[k][0],fields[k][0].includes('₹') ? money(values[k]) :
    String(values[k]) + (fields[k][0].includes('%') ? '%' : '')]);
  let rows: string[][] = [];
  let bars: {label:string; value:string; share:number}[] = [];
  let note = '';
  switch (tool.id) {
    case 'budget':
      rows = [[budget.surplus >= 0 ? 'Left this month' : 'Monthly shortfall', money(Math.abs(budget.surplus))],
        ['Total spending',money(budget.spent)],['Savings rate',budget.savingsRate.toFixed(2)+'%']];
      bars = ['Essentials','Other spending','Debt payments','Money left'].map((label,i) => {
        const value = [essentials,flexible,debt,Math.max(0,budget.surplus)][i];
        return {label, value:money(value), share:value/Math.max(income,budget.spent)};
      });
      note = 'Use monthly amounts. Keep debt payments separate from essentials.';
      break;
    case 'health':
      bars = ['Savings target','Debt limit','Emergency cover'].map((label,i) => ({
        label, value:Math.round(100*health.parts[i])+'%', share:health.parts[i],
      }));
      rows = [['Financial health score',health.score+' / 100'],...bars.map(b => [b.label,b.value])];
      note = 'Personal check only. Each goal counts equally. This is not a credit score.';
      break;
    case 'emergency':
      rows = [['Target reserve',money(emergency.target)],['Still needed',money(emergency.gap)],
        ['Months to target',emergency.monthsNeeded === null ? 'Add monthly savings' : String(emergency.monthsNeeded)]];
      bars = [{label:'Already saved',value:money(savings),share:emergency.target ? savings/emergency.target : 1}];
      note = 'Cover includes essentials and debt payments. No interest assumed.';
      break;
    case 'goal':
      rows = [['Monthly contribution',money(Math.ceil(plan.monthly))],['Goal',goal],
        ['Total invested',money(plan.contributed)],['Estimated future value',money(plan.total)]];
      note = 'Month-end contributions with monthly compounding. Returns may vary. Taxes and inflation excluded.';
  }
  return <PageShell title="Money planner" heading="Money planner" eyebrow="Financial Tools"
    description="Plan a monthly budget, set savings goals and estimate emergency reserves on your device."
    subtitle="Start with the examples, then enter your own figures. Shared fields stay in sync across these planners.">
    <nav className="pl-tabs" aria-label={t('Money planner')}>
      {tools.map(({id,title,icon:Icon}) => <Link className="pl-btn" key={id} to={'/plan?tool='+id}
        aria-current={id===tool.id ? 'page' : undefined}><Icon size={17}/>{t(title)}</Link>)}
    </nav>
    {tool.id==='saved' ? <SavedPlans/> : <div className="pl-card" key={tool.id+reset}>
      <div className="pl-spread">
        <h2>{t(tool.title)}</h2>
        <button className="pl-btn" onClick={() => {
          const next = {...values};
          keys.forEach(k => next[k]=initial[k]);
          setValues(next);
          if(tool.id==='goal') setGoal(goals[0]);
          setReset(reset+1);
        }}><RotateCcw size={15}/>{t('Reset')}</button>
      </div>
      <div className="pl-grid">
        <div>
          <div className="pl-fields">
            {tool.id==='goal' && <label className="pl-field">{t('Goal')}
              <select value={goal} onChange={e=>setGoal(e.target.value)}>
                {goals.map(g=><option key={g} value={g}>{t(g)}</option>)}
              </select></label>}
            {keys.map(k => {
              const [label,,min,max] = fields[k];
              return <PlanField key={k} label={label} value={values[k]} min={min} max={max} decimals={k==='rate'}
                onChange={value=>setValues({...values,[k]:value})}/>;
            })}
          </div>
          <p className="pl-note">{t(note)}</p>
          {tool.id==='health' && <details className="pl-note">
            <summary>{t('How the score works')}</summary>
            <p>{t('Savings rate divided by your target, debt limit divided by your payment rate, and reserves divided by your spending target. Each part is capped at 100%. Zero debt earns full points.')}</p>
          </details>}
        </div>
        <div className="pl-summary">
          <div aria-live="polite"><span>{t(rows[0][0])}</span><strong>{rows[0][1]}</strong></div>
          {tool.id!=='health' && rows.slice(1).map(([label,value])=>
            <div key={label} className="pl-spread"><span>{t(label)}</span><b>{t(value)}</b></div>)}
          {!!bars.length && <Bars items={bars}/>}
        </div>
      </div>
      {tool.id==='goal' && <Trend title="Investment growth" points={plan.points} labels={['Contributions','Projected value']}/>}
      <ReportActions title={tool.title} rows={[...rows,...inputs]} note={note}/>
    </div>}
  </PageShell>;
}
