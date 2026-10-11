import { useCallback, useEffect, useState } from 'react';
import ComplaintTable from '../components/ComplaintTable';
import api from '../services/api';

export function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/complaints');
      setComplaints(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load complaints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadComplaints(); }, [loadComplaints]);

  return (
    <section className="page-section">
      <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>All complaints</h1><p>Review requests, assign a department and staff member, and update status.</p></div></div>
      {error && <div className="error-message" role="alert"><span>{error}</span><button className="secondary-btn" type="button" onClick={loadComplaints} disabled={loading}>Retry</button></div>}
      {loading ? <p className="panel">Loading complaints…</p> : !error && <ComplaintTable complaints={complaints} detailPath="/admin/complaints" showComplainant />}
    </section>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/users')
      .then((response) => setUsers(response.data))
      .catch((requestError) => {
        console.error(requestError);
        setError(requestError.response?.data?.message || 'Could not load users.');
      });
  }, []);

  return (
    <section className="page-section">
      <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Users and staff</h1><p>View registered accounts and identify staff available for assignments.</p></div></div>
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="table-wrap">
        <table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>{users.map((item) => <tr key={item.id}><td>{item.fullName}</td><td>{item.email}</td><td><span className="role-tag">{item.role}</span></td></tr>)}</tbody>
        </table>
        {users.length === 0 && !error && <p className="empty-state">No user accounts found.</p>}
      </div>
    </section>
  );
}

export function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDepartments = async () => {
    try {
      const response = await api.get('/admin/departments');
      setDepartments(response.data);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load departments.');
    }
  };

  useEffect(() => { loadDepartments(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/admin/departments', form);
      setForm({ name: '', description: '' });
      await loadDepartments();
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not create department.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page-section">
      <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Departments</h1><p>Manage the teams complaints can be assigned to.</p></div></div>
      <div className="split-layout">
        <form className="form-card" onSubmit={submit}>
          <h2>Add department</h2>
          {error && <p className="error-message" role="alert">{error}</p>}
          <label>Name<input value={form.name} maxLength="120" onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <label>Description<textarea value={form.description} maxLength="500" rows="3" onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <button className="primary-btn" disabled={saving}>{saving ? 'Saving…' : 'Add department'}</button>
        </form>
        <div className="panel">
          <h2>Available departments</h2>
          {departments.length ? <ul className="department-list">{departments.map((department) => <li key={department.id}><strong>{department.name}</strong><span>{department.description || 'No description'}</span></li>)}</ul> : <p className="empty-state">No departments are available.</p>}
        </div>
      </div>
    </section>
  );
}
