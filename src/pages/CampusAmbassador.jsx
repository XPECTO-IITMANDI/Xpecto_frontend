import { useFestival } from '../context/FestivalContext';
import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import campus from '../assets/iit-mandi-campus.jpg';
import '../styles/campus-ambassador.css';

const initial = { name: '', email: '', phone: '', college: '', city: '', course: '', year: '', socialLink: '', reach: '', motivation: '' };

export default function CampusAmbassador() {
  const { data: fest } = useFestival();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.applyCampusAmbassador(form);
      setSubmitted(true);
      setForm(initial);
      toast.success('Application submitted');
    } catch (e) {
      setError(e.message || 'Could not submit your application. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="amb-page">
      <header className="amb-cover">
        <img src={fest?.heroImageUrl || campus} alt="" />
        <div className="amb-intro">
          <p className="amb-edition">{[fest?.name, fest?.venue].filter(Boolean).join(" / ")}</p>
          <h1>Campus<br/><em>Ambassador</em></h1>
          <a className="amb-button" href="#amb-application">{submitted ? 'View application status' : 'Go to application'} <span aria-hidden="true">↓</span></a>
        </div>
      </header>
      <div className="amb-layout" style={{gridTemplateColumns:"1fr"}}>
        <section className="amb-panel" id="amb-application" tabIndex={-1}>
        <h2>{submitted ? 'Application received' : 'Your application'}</h2>
        {submitted && <p role="status">Thank you for applying. The XPECTO team will contact you after reviewing your application.</p>}
        {!submitted && <form onSubmit={submit}>
          <fieldset><legend>Contact details</legend><div className="amb-fields">
          <div className="field"><label htmlFor="ca-name">Full name</label><input id="ca-name" required value={form.name} onChange={e => set('name', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-email">Email</label><input id="ca-email" type="email" required value={form.email} onChange={e => set('email', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-phone">Phone</label><input id="ca-phone" type="tel" required value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
          </div></fieldset>
          <fieldset><legend>Your campus</legend><div className="amb-fields">
          <div className="field"><label htmlFor="ca-college">College</label><input id="ca-college" required value={form.college} onChange={e => set('college', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-city">City</label><input id="ca-city" required value={form.city} onChange={e => set('city', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-course">Course / department</label><input id="ca-course" required value={form.course} onChange={e => set('course', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-year">Year of study</label><input id="ca-year" required value={form.year} onChange={e => set('year', e.target.value)} /></div>
          </div></fieldset>
          <fieldset><legend>Campus outreach</legend><div className="amb-fields">
          <div className="field"><label htmlFor="ca-social">Instagram or LinkedIn profile (optional)</label><input id="ca-social" type="url" placeholder="https://" value={form.socialLink} onChange={e => set('socialLink', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-reach">How many students can you reach?</label><input id="ca-reach" required value={form.reach} onChange={e => set('reach', e.target.value)} /></div>
          <div className="field"><label htmlFor="ca-motivation">Why do you want to be an ambassador?</label><textarea id="ca-motivation" required rows="5" value={form.motivation} onChange={e => set('motivation', e.target.value)} /></div>
          </div></fieldset>
          {error && <p className="amb-error" role="alert">{error}</p>}
          <button className="amb-button" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'} <span aria-hidden="true">→</span></button>
        </form>}
        </section>
      </div>
    </div>
  );
}
