import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ComplaintAgeMeta, getComplaintAttentionClasses } from './DashboardPage';

const statusItems = [
  { key: 'submittedComplaints', label: 'Submitted', tone: 'submitted' },
  { key: 'assignedComplaints', label: 'Assigned', tone: 'assigned' },
  { key: 'inProgressComplaints', label: 'In progress', tone: 'in-progress' },
  { key: 'resolvedComplaints', label: 'Resolved', tone: 'resolved' }
];
const supportedPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsResponse, complaintsResponse] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/complaints')
      ]);
      setStats(statsResponse.data);
      setComplaints(Array.isArray(complaintsResponse.data) ? complaintsResponse.data : []);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load dashboard information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const categoryDistribution = countBy(complaints, (complaint) => complaint.category);
  const priorityCounts = countBy(complaints, (complaint) => complaint.priority);
  const priorityDistribution = supportedPriorities
    .map((label) => priorityCounts.find((item) => item.label.toUpperCase() === label))
    .filter(Boolean);
  const trendItems = buildMonthlyTrend(complaints);
  const resolvedToday = countResolvedToday(complaints);
  const rejectedCount = complaints.filter((complaint) => complaint.status === 'REJECTED').length;
  const overdueTrackingEnabled = complaints.some((complaint) => typeof complaint.overdue === 'boolean');
  const overdueCount = complaints.filter((complaint) => complaint.overdue === true).length;
  const resolutionDays = averageResolutionDays(complaints);
  const recentComplaints = [...complaints]
    .sort((first, second) => getTime(second.createdAt) - getTime(first.createdAt))
    .slice(0, 5);
  const statusTotal = statusItems.reduce((total, item) => total + (Number(stats?.[item.key]) || 0), 0);

  return (
    <section className="page-section admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>Welcome{user?.fullName ? `, ${user.fullName}` : ' back'}</h1>
          <p>Monitor and manage the complaint system from one place.</p>
        </div>
        <div className="admin-quick-actions">
          <Link className="primary-btn" to="/admin/complaints">Review All Complaints</Link>
        </div>
      </div>

      {error && (
        <div className="admin-dashboard-error" role="alert">
          <p>{error}</p>
          <button className="secondary-btn" type="button" onClick={loadDashboard} disabled={loading}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="panel admin-dashboard-loading" role="status">
          <span className="admin-loading-indicator" aria-hidden="true" />
          <span>Loading dashboard information…</span>
        </div>
      ) : !error && stats && (
        <>
          <section className={`admin-stat-grid admin-summary-grid${overdueTrackingEnabled ? '' : ' admin-summary-grid--three'}`} aria-label="Complaint summary">
            {[
              { label: 'Pending complaints', value: (Number(stats.submittedComplaints) || 0) + (Number(stats.assignedComplaints) || 0), detail: 'Submitted or assigned', icon: '◷', tone: 'amber' },
              { label: 'Resolved today', value: resolvedToday, detail: 'Resolved status history today', icon: '✓', tone: 'green' },
              { label: 'Rejected', value: rejectedCount, detail: 'Current rejected status', icon: '!', tone: 'rose' },
              ...(overdueTrackingEnabled
                ? [{ label: 'Overdue', value: overdueCount, detail: 'Configured age threshold', icon: '⌛', tone: 'red' }]
                : [])
            ].map(({ label, value, detail, icon, tone }) => (
              <Link className={`admin-stat-card ${tone}`} to="/admin/complaints" key={label}>
                <div className="admin-stat-card-top">
                  <span>{label}</span><span className="admin-stat-icon" aria-hidden="true">{icon}</span>
                </div>
                <strong>{value}</strong>
                <small>{detail}</small>
              </Link>
            ))}
          </section>

          <div className="admin-dashboard-content-grid">
            <section className="panel admin-dashboard-panel admin-trend-panel" aria-labelledby="admin-trend-title">
              <div className="admin-panel-heading">
                <div>
                  <h2 id="admin-trend-title">Complaint trends</h2>
                  <p>Complaints created by month · last six months</p>
                </div>
                <span className="admin-total-pill">{Number(stats.totalComplaints) || 0} total</span>
              </div>
              <div className="admin-trend-chart" role="img" aria-label={trendItems.map((item) => `${item.label}: ${item.count}`).join(', ')}>
                {trendItems.map(({ label, count }) => {
                  const maximum = Math.max(...trendItems.map((item) => item.count), 1);
                  return (
                    <div className="admin-trend-column" key={label} title={`${label}: ${count}`}>
                      <strong>{count}</strong>
                      <span className="admin-trend-track"><i style={{ height: `${count === 0 ? 0 : Math.max((count / maximum) * 100, 5)}%` }} /></span>
                      <small>{label}</small>
                    </div>
                  );
                })}
              </div>
              <p className="admin-analytics-footnote">Average time to first recorded resolution: {resolutionDays == null ? 'Not enough resolution history' : `${resolutionDays < 0.1 ? '<0.1' : resolutionDays} days`}</p>
            </section>

            <section className="panel admin-dashboard-panel" aria-labelledby="admin-status-title">
              <div className="admin-panel-heading">
                <div>
                  <h2 id="admin-status-title">Complaint status overview</h2>
                  <p>Current progress across the main workflow stages.</p>
                </div>
                <span className="admin-total-pill">{Number(stats.totalComplaints) || 0} total</span>
              </div>
              {statusTotal === 0 ? (
                <p className="admin-chart-empty">No status data is available yet.</p>
              ) : (
                <div className="admin-status-chart">
                  {statusItems.map(({ key, label, tone }) => {
                    const count = Number(stats[key]) || 0;
                    return (
                      <div className="admin-status-row" key={key}>
                        <div className="admin-status-label">
                          <span>{label}</span>
                          <strong>{count}</strong>
                        </div>
                        <div
                          className="admin-status-track"
                          role="img"
                          aria-label={`${label}: ${count}`}
                        >
                          <span
                            className={`admin-status-fill ${tone}`}
                            style={{ width: `${Math.min((count / statusTotal) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="panel admin-dashboard-panel" aria-labelledby="admin-category-title">
              <div className="admin-panel-heading">
                <div>
                  <h2 id="admin-category-title">Category distribution</h2>
                  <p>Complaints grouped by category.</p>
                </div>
              </div>
              <DistributionList items={categoryDistribution} emptyText="No categorized complaints yet." />
            </section>

            <div className="admin-dashboard-secondary-analytics">
              <section className="panel admin-dashboard-panel" aria-labelledby="admin-priority-title">
                <div className="admin-panel-heading">
                  <div><h2 id="admin-priority-title">Priority distribution</h2><p>Priorities currently present in complaints.</p></div>
                </div>
                <DistributionList items={priorityDistribution} emptyText="No priority data is available yet." priority />
              </section>
              <section className="panel admin-dashboard-panel admin-people-summary" aria-label="Directory summary">
                <div><span>Registered users</span><strong>{Number(stats.totalUsers) || 0}</strong></div>
                <div><span>Staff members</span><strong>{Number(stats.totalStaff) || 0}</strong></div>
                <div><span>Departments</span><strong>{Number(stats.totalDepartments) || 0}</strong></div>
                <Link to="/admin/users">Manage directory <span aria-hidden="true">→</span></Link>
              </section>
            </div>
          </div>

          <section className="admin-recent-section" aria-labelledby="admin-recent-title">
            <div className="admin-panel-heading admin-recent-heading">
              <div>
                <h2 id="admin-recent-title">Recent complaints</h2>
                <p>The five most recently submitted complaints.</p>
              </div>
              <Link to="/admin/complaints">View all complaints <span aria-hidden="true">→</span></Link>
            </div>
            {recentComplaints.length === 0 ? (
              <div className="panel admin-recent-empty">No complaints have been submitted yet.</div>
            ) : (
              <div className="admin-recent-list">
                {recentComplaints.map((complaint) => (
                  <Link
                    className={`admin-recent-card ${getComplaintAttentionClasses(complaint)}`}
                    to={`/admin/complaints/${complaint.id}`}
                    key={complaint.id}
                  >
                    <div className="admin-recent-main">
                      <h3>{complaint.title || 'Untitled complaint'}</h3>
                      <p className="admin-recent-user">{complaint.userName || 'User unavailable'}</p>
                      <div className="admin-recent-meta">
                        <span>{complaint.category || 'Uncategorized'}</span>
                        <span>{formatDate(complaint.createdAt)}</span>
                      </div>
                      <ComplaintAgeMeta complaint={complaint} className="admin-complaint-age-meta" />
                    </div>
                    <div className="admin-recent-badges">
                      <span className={`admin-dashboard-badge status-${normalize(complaint.status)}`}>
                        {formatValue(complaint.status)}
                      </span>
                      <span className={`admin-dashboard-badge priority-${normalize(complaint.priority)}`}>
                        Priority: {formatValue(complaint.priority)}
                      </span>
                      {String(complaint.priority || '').toUpperCase() === 'URGENT' && (
                        <span className="admin-dashboard-badge complaint-urgent-badge">Urgent</span>
                      )}
                      {complaint.overdue === true && <span className="admin-dashboard-badge complaint-overdue-badge">Overdue</span>}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}

function DistributionList({ items, emptyText, priority = false }) {
  if (!items.length) return <p className="admin-chart-empty">{emptyText}</p>;
  const maximum = Math.max(...items.map((item) => item.count), 1);

  return (
    <div className="admin-distribution-list">
      {items.map(({ label, count }) => (
        <div className="admin-distribution-item" key={label}>
          <div className="admin-distribution-label">
            <span>{label}</span>
            <strong>{count}</strong>
          </div>
          <div className="admin-distribution-track" aria-hidden="true">
            <span
              className={`admin-distribution-fill${priority ? ' priority' : ''}`}
              style={{ width: `${(count / maximum) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function countBy(complaints, getValue) {
  const counts = new Map();
  complaints.forEach((complaint) => {
    const value = getValue(complaint);
    if (typeof value !== 'string' || !value.trim()) return;
    const label = value.trim();
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((first, second) => second.count - first.count || first.label.localeCompare(second.label));
}

function buildMonthlyTrend(complaints) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleDateString(undefined, { month: 'short' }),
      count: 0
    };
  });
  const byMonth = new Map(months.map((month) => [month.key, month]));
  complaints.forEach((complaint) => {
    const time = getTime(complaint.createdAt);
    if (!time) return;
    const date = new Date(time);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const bucket = byMonth.get(key);
    if (bucket) bucket.count += 1;
  });
  return months;
}

function countResolvedToday(complaints) {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  return new Set(complaints.flatMap((complaint) => (complaint.statusHistory || [])
    .filter((item) => item.status === 'RESOLVED' && getTime(item.updatedAt))
    .filter((item) => {
      const date = new Date(item.updatedAt);
      return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` === todayKey;
    })
    .map(() => complaint.id))).size;
}

function averageResolutionDays(complaints) {
  const durations = complaints.flatMap((complaint) => {
    const resolvedAt = (complaint.statusHistory || [])
      .filter((item) => item.status === 'RESOLVED')
      .map((item) => getTime(item.updatedAt))
      .filter(Boolean)
      .sort((first, second) => first - second)[0];
    const createdAt = getTime(complaint.createdAt);
    return resolvedAt && createdAt && resolvedAt >= createdAt
      ? [(resolvedAt - createdAt) / 86400000]
      : [];
  });
  if (!durations.length) return null;
  return Math.round((durations.reduce((sum, days) => sum + days, 0) / durations.length) * 10) / 10;
}

function normalize(value) {
  return typeof value === 'string' ? value.toLowerCase().replaceAll(' ', '_') : 'unknown';
}

function formatValue(value) {
  if (typeof value !== 'string' || !value.trim()) return 'Not set';
  return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getTime(value) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
}
