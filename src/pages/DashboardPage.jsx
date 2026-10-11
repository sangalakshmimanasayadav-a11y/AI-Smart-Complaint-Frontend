import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ComplaintTable from '../components/ComplaintTable';

export default function DashboardPage() {
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    api.get('/complaints/my')
      .then((response) => setComplaints(response.data))
      .catch((requestError) => {
        console.error(requestError);
        setError(requestError.response?.data?.message || 'Could not load your complaints.');
      })
      .finally(() => setLoading(false));
  }, []);

  const totalCount = complaints.length;
  const pendingCount = complaints.filter((complaint) => ['SUBMITTED', 'ASSIGNED'].includes(complaint.status)).length;
  const inProgressCount = complaints.filter((complaint) => complaint.status === 'IN_PROGRESS').length;
  const resolvedCount = complaints.filter((complaint) => ['RESOLVED', 'CLOSED'].includes(complaint.status)).length;
  const rejectedCount = complaints.filter((complaint) => complaint.status === 'REJECTED').length;
  const statusOverview = [
    { label: 'Submitted', count: complaints.filter((complaint) => complaint.status === 'SUBMITTED').length, color: 'submitted' },
    { label: 'Assigned', count: complaints.filter((complaint) => complaint.status === 'ASSIGNED').length, color: 'assigned' },
    { label: 'In progress', count: inProgressCount, color: 'in-progress' },
    { label: 'Resolved', count: resolvedCount, color: 'resolved' },
    { label: 'Rejected', count: rejectedCount, color: 'rejected' }
  ];
  return (
    <section className="page-section user-dashboard">
      <div className="dashboard-welcome">
        <div>
          <p className="eyebrow">USER DASHBOARD</p>
          <h1>Welcome{user?.fullName ? `, ${user.fullName}` : ' back'}</h1>
          <p>Track and manage your complaints from submission through resolution.</p>
        </div>
        <div className="dashboard-quick-actions">
          <Link className="primary-btn" to="/submit">Submit Complaint</Link>
          <Link className="secondary-btn" to="/my-complaints">View All Complaints</Link>
        </div>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}
      {loading ? (
        <div className="dashboard-loading panel" role="status">
          <span className="loading-indicator" aria-hidden="true" />
          <span>Loading your complaints…</span>
        </div>
      ) : !error && (
        <>
          {totalCount === 0 ? (
            <div className="dashboard-empty panel">
              <span className="empty-state-icon" aria-hidden="true">+</span>
              <h2>Your complaint tracker starts here</h2>
              <p>You have not submitted any complaints yet. Create a complaint to start tracking updates from the responsible team.</p>
              <Link className="primary-btn" to="/submit">Submit Your First Complaint</Link>
            </div>
          ) : (
            <>
              <div className="user-stats-grid">
                <StatisticCard label="Total Complaints" value={totalCount} detail="All your requests" tone="blue" />
                <StatisticCard label="Pending Complaints" value={pendingCount} detail="Submitted or assigned" tone="amber" />
                <StatisticCard label="In Progress" value={inProgressCount} detail="Being worked on" tone="violet" />
                <StatisticCard label="Resolved" value={resolvedCount} detail="Resolved or closed" tone="green" />
                <StatisticCard label="Rejected" value={rejectedCount} detail="Not approved" tone="rose" />
              </div>

              <section className="dashboard-status panel" aria-labelledby="status-overview-title">
                <div className="dashboard-section-heading">
                  <div>
                    <h2 id="status-overview-title">Status overview</h2>
                    <p>See how your requests are moving through the process.</p>
                  </div>
                  <span className="status-total">{totalCount} total</span>
                </div>
                <div className="status-overview-bar" role="img" aria-label={statusOverview.map(({ label, count }) => `${label}: ${count}`).join(', ')}>
                  {statusOverview.filter(({ count }) => count > 0).map(({ label, count, color }) => (
                    <span
                      className={`status-overview-segment ${color}`}
                      style={{ width: `${(count / totalCount) * 100}%` }}
                      key={label}
                      title={`${label}: ${count}`}
                    />
                  ))}
                </div>
                <div className="status-overview-legend">
                  {statusOverview.map(({ label, count, color }) => (
                    <div className="status-legend-item" key={label}>
                      <span className={`status-legend-dot ${color}`} aria-hidden="true" />
                      <span>{label}</span>
                      <strong>{count}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <section className="dashboard-recent" aria-labelledby="recent-complaints-title">
                <div className="dashboard-section-heading recent-heading">
                  <div>
                    <h2 id="recent-complaints-title">Your complaints</h2>
                    <p>Search, filter, and open a request to review its status history.</p>
                  </div>
                  <Link to="/my-complaints">View all complaints <span aria-hidden="true">→</span></Link>
                </div>
                <ComplaintTable complaints={complaints} detailPath="/complaints" />
              </section>
            </>
          )}
        </>
      )}
    </section>
  );
}

function StatisticCard({ label, value, detail, tone }) {
  return (
    <article className={`user-stat-card ${tone}`}>
      <div className="user-stat-card-top">
        <span>{label}</span>
        <span className="stat-accent" aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

export function ComplaintCards({ complaints, emptyText, detailPath }) {
  if (complaints.length === 0) return <p className="empty-state panel">{emptyText}</p>;
  return (
    <div className="complaint-grid">
      {complaints.map((complaint) => (
        <Link
          className={`complaint-card link-card ${getComplaintAttentionClasses(complaint)}`}
          to={`${detailPath}/${complaint.id}`}
          key={complaint.id}
        >
          <div className="complaint-header">
            <h3>{complaint.title}</h3>
            <span className={`badge ${complaint.status.toLowerCase()}`}>{formatStatus(complaint.status)}</span>
          </div>
          <p className="muted">{complaint.category || 'Category pending'} · {formatDate(complaint.createdAt)}</p>
          <p className="line-clamp">{complaint.description}</p>
          <div className="metadata-row">
            <span>Severity: {complaint.severity || 'Not assessed'}</span>
            <span>Priority: {complaint.priority || 'Not assessed'}</span>
            {String(complaint.priority || '').toUpperCase() === 'URGENT' && (
              <span className="complaint-urgent-badge">Urgent</span>
            )}
            {complaint.overdue === true && <span className="complaint-overdue-badge">Overdue</span>}
          </div>
          <ComplaintAgeMeta complaint={complaint} />
        </Link>
      ))}
    </div>
  );
}

export function formatStatus(status) {
  return status?.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Unknown';
}

export function formatDate(date) {
  return date ? new Date(date).toLocaleString() : 'Date unavailable';
}

export function formatComplaintAge(ageDays) {
  if (!Number.isInteger(ageDays) || ageDays < 0) return 'Age unavailable';
  if (ageDays === 0) return 'Today';
  return `${ageDays} ${ageDays === 1 ? 'day' : 'days'} old`;
}

export function getComplaintAttentionClasses(complaint) {
  return [
    String(complaint.priority || '').toUpperCase() === 'URGENT' ? 'complaint-card--urgent' : '',
    complaint.overdue === true ? 'complaint-card--overdue' : ''
  ].filter(Boolean).join(' ');
}

export function ComplaintAgeMeta({ complaint, className = '' }) {
  const hasUpdate = complaint.updatedAt
    && complaint.createdAt
    && new Date(complaint.updatedAt).getTime() !== new Date(complaint.createdAt).getTime();

  return (
    <div className={`complaint-age-meta ${className}`.trim()}>
      <span>Age: {formatComplaintAge(complaint.ageDays)}</span>
      <span>Created: {formatDate(complaint.createdAt)}</span>
      {hasUpdate && <span>Last updated: {formatDate(complaint.updatedAt)}</span>}
    </div>
  );
}
