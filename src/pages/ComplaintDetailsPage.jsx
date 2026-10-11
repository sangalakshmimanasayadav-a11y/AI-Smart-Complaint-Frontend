import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  formatDate,
  formatStatus,
  getComplaintAttentionClasses
} from './DashboardPage';
import StaffInvestigationTools from '../components/StaffInvestigationTools';
import api from '../services/api';

const allStatuses = ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED'];
const staffStatuses = ['IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED'];

export default function ComplaintDetailsPage({ role }) {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [assignment, setAssignment] = useState({ departmentId: '', staffId: '', remarks: '' });
  const [nextStatus, setNextStatus] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [staffRemarks, setStaffRemarks] = useState('');
  const [editForm, setEditForm] = useState({ title: '', description: '', location: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [similarComplaints, setSimilarComplaints] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [similarError, setSimilarError] = useState('');
  const [similarRetry, setSimilarRetry] = useState(0);

  const loadComplaint = async () => {
    const endpoint = role === 'ADMIN'
      ? `/admin/complaints/${id}`
      : role === 'STAFF' ? `/staff/complaints/${id}` : `/complaints/${id}`;
    const response = await api.get(endpoint);
    setComplaint(response.data);
    setEditForm({
      title: response.data.title,
      description: response.data.description,
      location: response.data.location || ''
    });
    setNextStatus(role === 'STAFF' && !staffStatuses.includes(response.data.status)
      ? 'IN_PROGRESS'
      : response.data.status);
  };

  useEffect(() => {
    setError('');
    loadComplaint().catch((requestError) => {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load this complaint.');
    });

    if (role === 'ADMIN') {
      Promise.all([api.get('/admin/departments'), api.get('/admin/users')])
        .then(([departmentResponse, userResponse]) => {
          setDepartments(departmentResponse.data);
          setStaff(userResponse.data.filter((user) => user.role === 'STAFF'));
        })
        .catch((requestError) => {
          console.error(requestError);
          setError(requestError.response?.data?.message || 'Could not load assignment options.');
        });
    }
  }, [id, role]);

  useEffect(() => {
    let cancelled = false;
    setSimilarLoading(true);
    setSimilarError('');
    setSimilarComplaints([]);

    api.get(`/complaints/${id}/similar`)
      .then((response) => {
        if (!cancelled) {
          if (!Array.isArray(response.data)) {
            throw new Error('The similar complaints response was not a list.');
          }
          setSimilarComplaints(response.data);
        }
      })
      .catch((requestError) => {
        console.error(requestError);
        if (!cancelled) {
          const status = requestError.response?.status;
          setSimilarError(status
            ? `Similar complaints could not be loaded (HTTP ${status}).`
            : 'Similar complaints could not be loaded. Check your connection and try again.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSimilarLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, similarRetry]);

  const runAction = async (action, successMessage) => {
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await action();
      await loadComplaint();
      setNotice(successMessage);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'The update could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const saveUserEdit = (event) => {
    event.preventDefault();
    return runAction(
      () => api.put(`/complaints/${id}`, editForm),
      'Complaint details updated.'
    );
  };

  const assignComplaint = (event) => {
    event.preventDefault();
    return runAction(
      () => api.put(`/admin/complaints/${id}/assign`, {
        ...assignment,
        departmentId: Number(assignment.departmentId),
        staffId: Number(assignment.staffId)
      }),
      'Complaint assigned successfully.'
    );
  };

  const saveStatus = (event) => {
    event.preventDefault();
    const endpoint = role === 'ADMIN' ? `/admin/complaints/${id}/status` : `/staff/complaints/${id}/status`;
    return runAction(
      () => api.put(endpoint, { status: nextStatus, remarks: statusRemarks || null }),
      'Complaint status updated.'
    ).then(() => setStatusRemarks(''));
  };

  const saveStaffRemark = (event) => {
    event.preventDefault();
    return runAction(
      () => api.put(`/staff/complaints/${id}/remarks`, { remarks: staffRemarks }),
      'Remark added to the status history.'
    ).then(() => setStaffRemarks(''));
  };

  const toggleCommunityVisibility = () => {
    const endpoint = role === 'ADMIN'
      ? `/admin/complaints/${id}/community-visibility`
      : `/complaints/${id}/community-visibility`;
    return runAction(
      () => api.put(endpoint, { visible: !complaint.communityVisible }),
      complaint.communityVisible ? 'Complaint is now private from the community.' : 'Complaint is now visible to the community.'
    );
  };

  const backPath = role === 'ADMIN' ? '/admin/complaints' : role === 'STAFF' ? '/staff/complaints' : '/my-complaints';
  const sortedSimilarComplaints = [...similarComplaints].sort((first, second) => {
    const firstScore = Number(first.similarityPercentage);
    const secondScore = Number(second.similarityPercentage);
    return (Number.isFinite(secondScore) ? secondScore : -1)
      - (Number.isFinite(firstScore) ? firstScore : -1);
  });
  const highSimilarityCount = sortedSimilarComplaints.filter((similarComplaint) => {
    const similarity = Number(similarComplaint.similarityPercentage);
    return Number.isFinite(similarity) && similarity >= 80;
  }).length;
  const similarComplaintPath = role === 'ADMIN'
    ? '/admin/complaints'
    : role === 'STAFF' ? '/staff/complaints' : '/complaints';

  return (
    <section className="page-section">
      <Link className="back-link" to={backPath}>← Back to complaints</Link>
      {error && <p className="error-message" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
      {!complaint ? (!error && <p className="panel">Loading complaint…</p>) : (
        <>
          <div className={`page-heading complaint-detail-heading ${getComplaintAttentionClasses(complaint)}`}>
                <div>
                  <p className="eyebrow">COMPLAINT #{complaint.id}</p>
                  <h1>{complaint.title}</h1>
                  <p>{complaint.description}</p>
                  {String(complaint.priority || '').toUpperCase() === 'URGENT' && (
                    <span className="complaint-urgent-badge">Urgent priority</span>
                  )}
                  {complaint.overdue === true && <span className="complaint-overdue-badge">Overdue</span>}
                </div>
                <span className={`badge ${complaint.status.toLowerCase()}`}>{formatStatus(complaint.status)}</span>
              </div>
          <div className="details-grid">
            <section className="panel details-panel">
              <h2>Complaint information</h2>
              <dl className="details-list">
                <div><dt>Submitted by</dt><dd>{complaint.userName}</dd></div>
                <div><dt>Location</dt><dd>{complaint.location || 'Not provided'}</dd></div>
                <div><dt>Category</dt><dd>{complaint.category || 'Not assessed'}</dd></div>
                <div><dt>Severity</dt><dd>{complaint.severity || 'Not assessed'}</dd></div>
                <div><dt>Priority</dt><dd>{complaint.priority || 'Not assessed'}</dd></div>
                <div><dt>Department</dt><dd>{complaint.departmentName || 'Not assigned'}</dd></div>
                <div><dt>Assigned staff</dt><dd>{complaint.assignedStaffName || 'Not assigned'}</dd></div>
                <div><dt>Created</dt><dd>{formatDate(complaint.createdAt)}</dd></div>
                <div><dt>Last updated</dt><dd>{formatDate(complaint.updatedAt)}</dd></div>
                <div><dt>Age</dt><dd>{complaint.ageDays == null ? 'Age unavailable' : `${complaint.ageDays} ${complaint.ageDays === 1 ? 'day' : 'days'}`}</dd></div>
                {typeof complaint.overdue === 'boolean' && (
                  <div><dt>Overdue tracking</dt><dd>{complaint.overdue ? 'Overdue' : 'Not overdue'}</dd></div>
                )}
              </dl>
            </section>
            <section className="panel history-panel">
              <h2>Status history</h2>
              {complaint.statusHistory?.length ? (
                <ol className="timeline">
                  {[...complaint.statusHistory].reverse().map((item) => (
                    <li key={item.id}>
                      <strong>{formatStatus(item.status)}</strong>
                      <p>{item.remarks || 'Status updated'}</p>
                      <small>{item.updatedByName || 'System'} · {formatDate(item.updatedAt)}</small>
                    </li>
                  ))}
                </ol>
              ) : <p className="empty-state">No status history recorded.</p>}
            </section>
          </div>

          {(role === 'USER' || role === 'ADMIN') && (
            <section className="panel community-visibility-panel">
              <div>
                <h2>Community visibility</h2>
                <p>{complaint.communityVisible
                  ? 'This complaint can be discovered in Community Complaints. Account details, exact location, and status history are not included there.'
                  : 'This complaint is private from the community unless you choose to share it.'}</p>
                <small>Selected community area: {complaint.communityArea || 'Not provided'}</small>
              </div>
              <button className={complaint.communityVisible ? 'secondary-btn' : 'primary-btn'} type="button" onClick={toggleCommunityVisibility} disabled={saving}>
                {complaint.communityVisible ? 'Make private' : 'Share with community'}
              </button>
            </section>
          )}

          {role === 'STAFF' && (
            <StaffInvestigationTools
              key={complaint.id}
              complaint={complaint}
              onHistoryUpdated={loadComplaint}
            />
          )}

          <section className="panel similar-complaints-section" aria-labelledby="similar-complaints-heading">
            <div className="similar-complaints-heading">
              <div>
                <h2 id="similar-complaints-heading">Similar Complaints</h2>
                <p className="muted">Text similarity can help identify complaints worth reviewing together.</p>
              </div>
            </div>
            {similarLoading ? (
              <p className="muted" role="status">Finding similar complaints…</p>
            ) : similarError ? (
              <div className="similar-complaints-error" role="alert">
                <p>{similarError}</p>
                <button className="secondary-btn" type="button" onClick={() => setSimilarRetry((attempt) => attempt + 1)}>
                  Retry
                </button>
              </div>
            ) : sortedSimilarComplaints.length === 0 ? (
              <p className="empty-state">No similar complaints found.</p>
            ) : (
              <>
                {highSimilarityCount >= 3 && (
                  <aside className="similar-incident-notice" role="note">
                    <strong>Possible related incident: {highSimilarityCount} similar complaints.</strong>
                    <p>These complaints have high text similarity. Similarity alone does not confirm a shared root cause; review each complaint individually.</p>
                  </aside>
                )}
                <div className="similar-complaints-grid">
                {sortedSimilarComplaints.map((similarComplaint) => {
                  const status = similarComplaint.status || 'UNKNOWN';
                  const similarity = Number(similarComplaint.similarityPercentage);
                  return (
                    <article className="similar-complaint-card" key={similarComplaint.id}>
                      <div className="similar-complaint-card-header">
                        <span className="similar-complaint-id">Complaint #{similarComplaint.id}</span>
                        <span className="similarity-score">
                          Similarity: {Number.isFinite(similarity) ? `${similarity.toFixed(0)}%` : '—'}
                        </span>
                      </div>
                      <h3>{similarComplaint.title || 'Untitled complaint'}</h3>
                      <p className="similar-complaint-description">
                        {similarComplaint.description || 'No description provided.'}
                      </p>
                      <dl className="similar-complaint-meta">
                        <div><dt>Category</dt><dd>{similarComplaint.category || 'Not assessed'}</dd></div>
                        <div><dt>Priority</dt><dd>{similarComplaint.priority || 'Not assessed'}</dd></div>
                        <div>
                          <dt>Status</dt>
                          <dd><span className={`badge ${status.toLowerCase()}`}>{formatStatus(status)}</span></dd>
                        </div>
                      </dl>
                      <Link className="similar-complaint-link" to={`${similarComplaintPath}/${similarComplaint.id}`}>
                        View complaint
                      </Link>
                    </article>
                  );
                })}
                </div>
              </>
            )}
          </section>

          {role === 'USER' && complaint.status === 'SUBMITTED' && (
            <form className="form-card action-card" onSubmit={saveUserEdit}>
              <h2>Edit submitted complaint</h2>
              <label>Title<input value={editForm.title} maxLength="200" onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} required /></label>
              <label>Location<input value={editForm.location} maxLength="255" onChange={(event) => setEditForm({ ...editForm, location: event.target.value })} /></label>
              <label>Description<textarea rows="4" value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} required /></label>
              <button className="primary-btn" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            </form>
          )}

          {role === 'ADMIN' && (
            <div className="action-grid">
              <form className="form-card" onSubmit={assignComplaint}>
                <h2>Assign complaint</h2>
                <label>Department<select value={assignment.departmentId} onChange={(event) => setAssignment({ ...assignment, departmentId: event.target.value })} required>
                  <option value="">Select department</option>{departments.map((department) => <option value={department.id} key={department.id}>{department.name}</option>)}
                </select></label>
                <label>Staff member<select value={assignment.staffId} onChange={(event) => setAssignment({ ...assignment, staffId: event.target.value })} required>
                  <option value="">Select staff member</option>{staff.map((user) => <option value={user.id} key={user.id}>{user.fullName} ({user.email})</option>)}
                </select></label>
                <label>Remarks<textarea rows="2" value={assignment.remarks} onChange={(event) => setAssignment({ ...assignment, remarks: event.target.value })} /></label>
                <button className="primary-btn" disabled={saving || !departments.length || !staff.length}>{saving ? 'Saving…' : 'Assign complaint'}</button>
                {!staff.length && <p className="muted">Create a staff account before assigning complaints.</p>}
              </form>
              <StatusForm statuses={allStatuses} value={nextStatus} onChange={setNextStatus} remarks={statusRemarks} onRemarksChange={setStatusRemarks} onSubmit={saveStatus} saving={saving} />
            </div>
          )}

          {role === 'STAFF' && (
            <div className="action-grid">
              <StatusForm statuses={staffStatuses} value={nextStatus} onChange={setNextStatus} remarks={statusRemarks} onRemarksChange={setStatusRemarks} onSubmit={saveStatus} saving={saving} />
              <form className="form-card" onSubmit={saveStaffRemark}>
                <h2>Add a remark</h2>
                <p className="muted">Remarks are recorded in this complaint’s status history.</p>
                <label>Remark<textarea rows="4" maxLength="1000" value={staffRemarks} onChange={(event) => setStaffRemarks(event.target.value)} required /></label>
                <button className="primary-btn" disabled={saving}>{saving ? 'Saving…' : 'Add remark'}</button>
              </form>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function StatusForm({ statuses, value, onChange, remarks, onRemarksChange, onSubmit, saving }) {
  return (
    <form className="form-card" onSubmit={onSubmit}>
      <h2>Update status</h2>
      <label>Status<select value={value} onChange={(event) => onChange(event.target.value)}>
        {statuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
      </select></label>
      <label>Remarks<textarea rows="3" maxLength="1000" value={remarks} onChange={(event) => onRemarksChange(event.target.value)} /></label>
      <button className="primary-btn" disabled={saving}>{saving ? 'Saving…' : 'Save status'}</button>
    </form>
  );
}
