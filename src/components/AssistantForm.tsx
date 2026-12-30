import { useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, LoaderCircle } from 'lucide-react';
import { CONTACT_INFO } from '../data/consultancy';
import { SERVICES_BY_CODE } from '../../shared/tracking.mjs';
import { createIdempotencyKey, containsSensitivePII, getServiceCategoryAndSource, submitEnquiry } from '../utils/enquiryClient';
import { TrackingConfirmation } from './TrackingConfirmation';

export type FormKind = 'enquiry' | 'consultation' | 'callback';

export function AssistantForm({ kind, service, contact }: { kind: FormKind; service: string; contact: () => void }) {
  const booking = kind === 'consultation';
  const callback = kind === 'callback';
  const lock = useRef(false);
  const [key] = useState(createIdempotencyKey);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [id, setId] = useState('');
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const values = new FormData(e.currentTarget);
    const get = (name: string) => String(values.get(name) || '').trim();
    const selectedService = get('service');
    const message = get('message');
    if (!get('name') || !get('city') || !selectedService || get('mobile').replace(/\D/g, '').length < 10) {
      return setError('Please enter your name, city, service and a valid mobile number.');
    }
    if (containsSensitivePII(message) || containsSensitivePII(get('city'))) {
      return setError('Please remove personal identifiers or banking credentials.');
    }
    if (booking && Date.parse(get('date') + 'T' + get('time') + ':00+05:30') <= Date.now()) {
      return setError('Choose a future time in India Standard Time.');
    }
    lock.current = true;
    setPending(true);
    setError('');
    const result = await submitEnquiry({
      fullName: get('name'), mobile: get('mobile'), email: get('email'), city: get('city'),
      selectedService, serviceCategory: getServiceCategoryAndSource(selectedService).category,
      enquiryMessage: (booking ? 'Consultation request. ' : callback ? 'Callback request. ' : '') + message,
      consultation: booking ? { date: get('date'), time: get('time'), mode: get('mode') } : undefined,
      consent: values.has('consent'), companyWebsite: get('companyWebsite'),
      enquirySource: 'SA Financial Assistant', idempotencyKey: key,
    });
    lock.current = false;
    setPending(false);
    if (result.ok) setId(result.enquiryId);
    else setError(result.error);
  }
  if (id) return <TrackingConfirmation id={id} consultation={booking} />;
  return (
    <form className="sa-form" onSubmit={submit}>
      <h2>{booking ? 'Book a Consultation' : callback ? 'Request a callback' : 'Submit New Enquiry'}</h2>
      <p>{booking ? 'Share your preferred time. Our team will confirm availability.' : 'Tell us what you need and how to reach you.'}</p>
      <fieldset disabled={pending}>
        <input hidden name="companyWebsite" autoComplete="off" tabIndex={-1}/>
        <label>Financial service<select name="service" defaultValue={service} required>
          <option value="">Select a service</option>
          {Object.values(SERVICES_BY_CODE).map(([name]) => <option key={name}>{name}</option>)}
        </select></label>
        <label>Full name<input name="name" required maxLength={120} autoComplete="name" placeholder="Your full name" /></label>
        <div className="sa-pair">
          <label>Mobile number<input name="mobile" required type="tel" autoComplete="tel" pattern="[0-9+ ()\-]{10,24}" placeholder="+91" /></label>
          <label>City<input name="city" required maxLength={100} autoComplete="address-level2" /></label>
        </div>
        <label>Email address<input type="email" name="email" required autoComplete="email" maxLength={160} placeholder="For secure tracking" /></label>
        {booking && <>
          <div className="sa-pair">
            <label>Preferred date<input type="date" name="date" min={today} required /></label>
            <label>Time (IST)<input type="time" name="time" required /></label>
          </div>
          <label>Consultation mode<select name="mode"><option>Phone</option><option>Email</option>{'whatsappUrl' in CONTACT_INFO && <option>WhatsApp</option>}</select></label>
        </>}
        <label>Brief requirements (optional)<textarea name="message" rows={2} maxLength={1200} placeholder="Please omit sensitive details." /></label>
        <p>Never share Aadhaar, PAN, passwords or banking credentials.</p>
        <label className="sa-consent"><input type="checkbox" name="consent" required />I consent to SA Service contacting me about this request.</label>
        {error && <div role="alert">{error} <button type="button" className="sa-link" onClick={contact}>Contact Our Team</button></div>}
        <button className="sa-primary" type="submit">{pending ? 'Submitting…' : booking ? 'Request Consultation' : callback ? 'Request Callback' : 'Send Enquiry'}
          {pending ? <LoaderCircle className="motion-safe:animate-spin" size={17}/> : <ArrowUpRight size={17}/>}
        </button>
      </fieldset>
    </form>
  );
}
