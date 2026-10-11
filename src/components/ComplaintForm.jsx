import { useState } from 'react';
import api from '../services/api';

export default function ComplaintForm({ onComplaintAdded = () => {} }) {
  const [form, setForm] = useState({ title: '', description: '', location: '', category: '', severity: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/complaints', {
        ...form,
        category: form.category || null,
        severity: form.severity || null
      });
      setForm({ title: '', description: '', location: '', category: '', severity: '' });
      await onComplaintAdded();
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not submit the complaint.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-card" onSubmit={submit}>
      <h2>Submit a complaint</h2>
      {error && <p className="error-message" role="alert">{error}</p>}
      <label>Title<input name="title" value={form.title} onChange={update} maxLength="200" required /></label>
      <label>Location<input name="location" value={form.location} onChange={update} maxLength="255" /></label>
      <label>Category<select name="category" value={form.category} onChange={update}>
        <option value="">Not specified</option><option>Water Supply</option><option>Electricity</option><option>Roads and Transport</option><option>Sanitation</option><option>Other</option>
      </select></label>
      <label>Severity<select name="severity" value={form.severity} onChange={update}>
        <option value="">Not assessed</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option>
      </select></label>
      <label>Description<textarea name="description" rows="4" value={form.description} onChange={update} required /></label>
      <button className="primary-btn full-width" disabled={saving}>{saving ? 'Submitting…' : 'Submit complaint'}</button>
    </form>
  );
}
