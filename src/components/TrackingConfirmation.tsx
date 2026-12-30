import { useCopy } from '../hooks/useCopy';
import { useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { openAssistant } from '../utils/assistant';

export function TrackingConfirmation({ id, consultation }: { id: string; consultation?: boolean }) {
  const t = useCopy();
  const [copy, setCopy] = useState('');
  async function copyId() {
    try {
      await navigator.clipboard.writeText(id);
      setCopy('Copied');
    } catch {
      setCopy('Select the ID above to copy it manually.');
    }
  }
  return (
    <section role="status" className="sa-confirm sa-msg-enter">
      <Check aria-hidden size={32} />
      <h3>{t("Thank you for connecting with SA Service.")}</h3>
      <p>{t("Your enquiry has been successfully registered.")}</p>
      {consultation && <p>{t("Your consultation request has been received. Our team will contact you to confirm your appointment.")}</p>}
      <div>{t("Your Tracking ID:")} <strong>{id}</strong></div>
      <p>{t("You can use this reference to track your enquiry anytime through the SA Financial Assistant.")}</p>
      <button type="button" onClick={copyId}><Copy size={15}/> {t("Copy Tracking ID")}</button>
      {copy && <p key={copy} className="sa-msg-enter">{copy}</p>}
      <button type="button" onClick={() => openAssistant('track', id)}><Search size={15}/> {t("Track My Enquiry")}</button>
      <button type="button" onClick={() => openAssistant('menu')}>{t("Back to Main Menu")}</button>
    </section>
  );
}
