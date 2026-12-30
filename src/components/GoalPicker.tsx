import { useState } from 'react';
import { ArrowRight, Building2, CircleCheck, House, ShieldCheck, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SERVICES, type ServiceItem } from '../data/consultancy';
import { useCopy } from '../hooks/useCopy';
import { openAssistant } from '../utils/assistant';

const goals = [
  { label: 'Buy a home', icon: House, slug: 'home-loans', tool: 'Home Loan EMI', to: '/tools?calc=home-emi' },
  { label: 'Grow my business', icon: Building2, slug: 'business-loans', tool: 'Business Loan EMI', to: '/tools?calc=business-emi' },
  { label: 'Plan investments', icon: TrendingUp, slug: 'investment-services', tool: 'SIP Calculator', to: '/tools?calc=sip' },
  { label: 'Protect my family', icon: ShieldCheck, slug: 'insurance-solutions', tool: 'Documents', to: '/documents?service=insurance-solutions' },
];

export function GoalPicker({ onSelect }: { onSelect: (service: ServiceItem) => void }) {
  const t = useCopy();
  const [goal, setGoal] = useState<typeof goals[number]>();
  const service = SERVICES.find(s => s.slug === goal?.slug);
  return (
    <section className="sa-goals" aria-labelledby="goal-heading">
      <h2 id="goal-heading">{t('What would you like to do?')}</h2>
      <div className="sa-goal-list">
        {goals.map(item => (
          <button key={item.slug} aria-pressed={goal === item} aria-controls="goal-actions"
            onClick={() => {
              setGoal(item);
              onSelect(SERVICES.find(s => s.slug === item.slug)!);
            }}>
            <item.icon size={21} aria-hidden/>
            {t(item.label)}
            {goal === item && <CircleCheck size={15} aria-hidden/>}
          </button>
        ))}
      </div>
      <div id="goal-actions" aria-live="polite">
        {goal && service && (
          <div className="sa-goal-result sa-msg-enter" key={goal.slug}>
            <p>{t(service.description)}</p>
            <div>
              <Link to={goal.to}>{t(goal.tool)}</Link>
              <Link to={'/services/' + goal.slug}>{t('Explore options')} <ArrowRight size={15}/></Link>
              <button onClick={() => openAssistant('consultation', service.value)}>{t('Book a Consultation')}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
