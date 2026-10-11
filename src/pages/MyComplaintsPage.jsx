import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ComplaintTable from '../components/ComplaintTable';
import api from '../services/api';

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/complaints/my')
      .then((response) => setComplaints(response.data))
      .catch((requestError) => {
        console.error(requestError);
        setError(requestError.response?.data?.message || 'Could not load complaints.');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="page-section">
      <div className="page-heading">
        <div><p className="eyebrow">REQUEST HISTORY</p><h1>My complaints</h1><p>View the status and updates for each complaint you submitted.</p></div>
        <Link className="primary-btn" to="/submit">New complaint</Link>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}
      {loading ? <p className="panel">Loading complaints…</p> : !error && <ComplaintTable complaints={complaints} detailPath="/complaints" />}
    </section>
  );
}
