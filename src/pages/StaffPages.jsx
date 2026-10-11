import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintAgeMeta, ComplaintCards, getComplaintAttentionClasses } from './DashboardPage';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function useAssignedComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/staff/complaints');
      setComplaints(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load assigned complaints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return { complaints, error, loading, reload: loadComplaints };
}

export function StaffDashboardPage() {
  const { complaints, error, loading, reload } = useAssignedComplaints();
  const { user } = useAuth();
  const countStatus = (status) => complaints.filter((complaint) => complaint.status === status).length;
  const statusItems = [
    { status: 'SUBMITTED', label: 'Submitted', count: countStatus('SUBMITTED'), tone: 'submitted' },
    { status: 'ASSIGNED', label: 'Assigned', count: countStatus('ASSIGNED'), tone: 'assigned' },
    { status: 'IN_PROGRESS', label: 'In progress', count: countStatus('IN_PROGRESS'), tone: 'in-progress' },
    { status: 'RESOLVED', label: 'Resolved', count: countStatus('RESOLVED'), tone: 'resolved' },
    { status: 'CLOSED', label: 'Closed', count: countStatus('CLOSED'), tone: 'closed' },
    { status: 'REJECTED', label: 'Rejected', count: countStatus('REJECTED'), tone: 'rejected' }
  ];
  const totalCount = complaints.length;
  const overdueTrackingEnabled = complaints.some((complaint) => typeof complaint.overdue === 'boolean');
  const overdueCount = complaints.filter((complaint) => complaint.overdue === true).length;
  const recentComplaints = [...complaints]
    .sort((first, second) => getTime(second.createdAt) - getTime(first.createdAt))
    .slice(0, 5);

  return (
    <section className="page-section staff-dashboard">
      <div className="staff-dashboard-header">
        <div>
          <p className="eyebrow">STAFF WORKSPACE</p>
          <h1>Welcome{user?.fullName ? `, ${user.fullName}` : ' back'}</h1>
          <p>Manage and resolve your assigned complaints.</p>
        </div>
        <div className="staff-quick-actions">
          <Link className="primary-btn" to="/staff/complaints">View All Assigned Complaints</Link>
          <Link className="secondary-btn" to="/staff/complaints">Open Pending Work</Link>
        </div>
      </div>

      {error && (
        <div className="staff-dashboard-error" role="alert">
          <p>{error}</p>
          <button className="secondary-btn" type="button" onClick={reload} disabled={loading}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="panel staff-dashboard-loading" role="status">
          <span className="staff-loading-indicator" aria-hidden="true" />
          <span>Loading your assigned complaints…</span>
        </div>
      ) : !error && complaints.length === 0 ? (
        <div className="staff-empty-state panel">
          <span className="staff-empty-icon" aria-hidden="true">✓</span>
          <h2>No complaints assigned to you yet.</h2>
          <p>Complaints assigned by the administrator will appear here. Check back when new work is assigned.</p>
          <Link className="secondary-btn" to="/staff/complaints">View assigned complaints</Link>
        </div>
      ) : !error && (
        <>
          <div className="staff-stat-grid">
            <StaffStatistic label="Total Assigned" count={totalCount} tone="blue" />
            <StaffStatistic label="Pending Assigned" count={countStatus('ASSIGNED')} tone="amber" />
            <StaffStatistic label="In Progress" count={countStatus('IN_PROGRESS')} tone="violet" />
            <StaffStatistic label="Resolved" count={countStatus('RESOLVED')} tone="green" />
            <StaffStatistic label="Closed" count={countStatus('CLOSED')} tone="teal" />
            <StaffStatistic label="Rejected" count={countStatus('REJECTED')} tone="rose" />
            {overdueTrackingEnabled && <StaffStatistic label="Overdue" count={overdueCount} tone="rose" />}
          </div>

          <section className="staff-work-overview panel" aria-labelledby="staff-work-overview-title">
            <div className="staff-section-heading">
              <div>
                <h2 id="staff-work-overview-title">Work overview</h2>
                <p>Distribution of your assigned complaints by status.</p>
              </div>
              <span className="staff-total-pill">{totalCount} assigned</span>
            </div>
            <div className="staff-status-list">
              {statusItems.map(({ status, label, count, tone }) => (
                <div className="staff-status-row" key={status}>
                  <div className="staff-status-label"><span>{label}</span><strong>{count}</strong></div>
                  <div
                    className="staff-status-track"
                    role="progressbar"
                    aria-label={`${label} complaints`}
                    aria-valuemin="0"
                    aria-valuemax={Math.max(totalCount, 1)}
                    aria-valuenow={count}
                  >
                    <span
                      className={`staff-status-fill ${tone}`}
                      style={{ width: `${totalCount === 0 ? 0 : (count / totalCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="staff-recent-section" aria-labelledby="staff-recent-title">
            <div className="staff-section-heading staff-recent-heading">
              <div>
                <h2 id="staff-recent-title">Recent assigned complaints</h2>
                <p>Open a complaint to review details, update its status, or add a remark.</p>
              </div>
              <Link to="/staff/complaints">View all assigned complaints <span aria-hidden="true">→</span></Link>
            </div>
            <div className="staff-complaint-list">
              {recentComplaints.map((complaint) => (
                <article
                  className={`staff-complaint-card ${getComplaintAttentionClasses(complaint)}`}
                  key={complaint.id}
                >
                  <div className="staff-complaint-main">
                    <div className="staff-complaint-title-row">
                      <h3>{complaint.title || 'Untitled complaint'}</h3>
                      <span className={`staff-badge status-${normalize(complaint.status)}`}>{formatValue(complaint.status)}</span>
                      {String(complaint.priority || '').toUpperCase() === 'URGENT' && (
                        <span className="staff-badge complaint-urgent-badge">Urgent</span>
                      )}
                      {complaint.overdue === true && <span className="staff-badge complaint-overdue-badge">Overdue</span>}
                    </div>
                    <p className="staff-complainant">
                      Complaint #{complaint.id ?? '—'} <span aria-hidden="true">·</span> {complaint.userName || 'Complainant unavailable'}
                    </p>
                    <div className="staff-complaint-meta">
                      <span>{complaint.category || 'Category pending'}</span>
                      <span>{formatDate(complaint.createdAt)}</span>
                    </div>
                    <ComplaintAgeMeta complaint={complaint} className="staff-complaint-age-meta" />
                  </div>
                  <div className="staff-complaint-actions">
                    <div className="staff-complaint-badges">
                      <span className={`staff-badge priority-${normalize(complaint.priority)}`}>Priority: {formatValue(complaint.priority)}</span>
                      <span className={`staff-badge severity-${normalize(complaint.severity)}`}>Severity: {formatValue(complaint.severity)}</span>
                      {complaint.overdue === true && <span className="staff-badge complaint-overdue-badge">Overdue</span>}
                    </div>
                    <Link className="primary-btn staff-view-link" to={`/staff/complaints/${complaint.id}`}>View Complaint</Link>
                  </div>
                </article>
              ))}
              {recentComplaints.length === 0 && (
                <div className="staff-recent-empty panel">
                  <h3>No assigned complaints yet</h3>
                  <p>New complaints assigned to you will appear here.</p>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </section>
  );
}

export function AssignedComplaintsPage() {
  const { complaints, error, loading } = useAssignedComplaints();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  const categories = useMemo(
    () => [...new Set(complaints.map((complaint) => complaint.category).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
    [complaints]
  );
  const statuses = useMemo(
    () => [...new Set(complaints.map((complaint) => complaint.status).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
    [complaints]
  );
  const priorities = useMemo(
    () => [...new Set(complaints.map((complaint) => complaint.priority).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
    [complaints]
  );
  const severities = useMemo(
    () => [...new Set(complaints.map((complaint) => complaint.severity).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
    [complaints]
  );
  const filteredComplaints = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const priorityRank = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    const matching = complaints.filter((complaint) => {
      const matchesSearch = !normalizedSearch || [
        complaint.id,
        complaint.title,
        complaint.description,
        complaint.category
      ].some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedSearch));
      const complaintDate = getDateInputValue(complaint.createdAt);

      return matchesSearch
        && (!statusFilter || complaint.status === statusFilter)
        && (!categoryFilter || complaint.category === categoryFilter)
        && (!priorityFilter || complaint.priority === priorityFilter)
        && (!severityFilter || complaint.severity === severityFilter)
        && (!startDate || (complaintDate && complaintDate >= startDate))
        && (!endDate || (complaintDate && complaintDate <= endDate));
    });

    return matching.sort((first, second) => {
      if (sortOrder === 'priority') {
        const priorityDifference = (priorityRank[String(second.priority).toUpperCase()] || 0)
          - (priorityRank[String(first.priority).toUpperCase()] || 0);
        if (priorityDifference !== 0) return priorityDifference;
      }

      const firstDate = sortOrder === 'waiting'
        ? getTime(first.updatedAt || first.createdAt)
        : getTime(first.createdAt);
      const secondDate = sortOrder === 'waiting'
        ? getTime(second.updatedAt || second.createdAt)
        : getTime(second.createdAt);
      return sortOrder === 'oldest' || sortOrder === 'waiting'
        ? firstDate - secondDate
        : secondDate - firstDate;
    });
  }, [complaints, search, statusFilter, categoryFilter, priorityFilter, severityFilter, startDate, endDate, sortOrder]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
    setSeverityFilter('');
    setStartDate('');
    setEndDate('');
    setSortOrder('newest');
  };

  return (
    <section className="page-section">
      <div className="page-heading"><div><p className="eyebrow">STAFF WORKSPACE</p><h1>Assigned complaints</h1><p>Open a complaint to update its progress or add a remark.</p></div></div>
      {error && <p className="error-message" role="alert">{error}</p>}
      {loading ? <p className="panel">Loading assignments…</p> : !error && (
        <>
          <section className="staff-assigned-filters panel" aria-label="Search and filter assigned complaints">
            <div className="staff-assigned-search-row">
              <label className="staff-filter-field staff-search-field">
                <span>Search complaints</span>
                <span className="staff-search-input-wrap">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search title, ID, description, or category"
                  />
                  {search && (
                    <button type="button" className="staff-clear-search" onClick={() => setSearch('')} aria-label="Clear search">
                      Clear
                    </button>
                  )}
                </span>
              </label>
              <label className="staff-filter-field staff-sort-field">
                <span>Sort by</span>
                <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="priority">Highest priority first</option>
                  <option value="waiting">Longest waiting first</option>
                </select>
              </label>
            </div>
            <div className="staff-filter-grid">
              <StaffFilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={statuses} />
              <StaffFilterSelect label="Category" value={categoryFilter} onChange={setCategoryFilter} options={categories} />
              <StaffFilterSelect label="Priority" value={priorityFilter} onChange={setPriorityFilter} options={priorities} />
              <StaffFilterSelect label="Severity" value={severityFilter} onChange={setSeverityFilter} options={severities} />
              <label className="staff-filter-field">
                <span>From date</span>
                <input type="date" value={startDate} max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)} />
              </label>
              <label className="staff-filter-field">
                <span>To date</span>
                <input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} />
              </label>
            </div>
            <div className="staff-filter-summary">
              <p role="status">Showing <strong>{filteredComplaints.length}</strong> of <strong>{complaints.length}</strong> assigned complaints</p>
              <button className="secondary-btn staff-reset-filters" type="button" onClick={resetFilters}>Reset filters</button>
            </div>
          </section>
          {filteredComplaints.length > 0 ? (
            <ComplaintCards complaints={filteredComplaints} emptyText="" detailPath="/staff/complaints" />
          ) : complaints.length === 0 ? (
            <p className="empty-state panel">No complaints are assigned to you yet.</p>
          ) : (
            <div className="staff-filter-empty panel">
              <h2>No complaints match these filters</h2>
              <p>Try changing your search or filters to see more assigned work.</p>
              <button className="secondary-btn" type="button" onClick={resetFilters}>Reset filters</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function StaffFilterSelect({ label, value, onChange, options }) {
  const allLabel = {
    Status: 'All statuses',
    Category: 'All categories',
    Priority: 'All priorities',
    Severity: 'All severities'
  }[label];

  return (
    <label className="staff-filter-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((option) => <option value={option} key={option}>{formatValue(option)}</option>)}
      </select>
    </label>
  );
}

function StaffStatistic({ label, count, tone }) {
  return (
    <article className={`staff-stat-card ${tone}`}>
      <div className="staff-stat-label"><span>{label}</span><span className="staff-stat-dot" aria-hidden="true" /></div>
      <strong>{count}</strong>
      <small>Current status</small>
    </article>
  );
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

function getDateInputValue(value) {
  const time = getTime(value);
  if (!time) return '';
  const date = new Date(time);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
}
