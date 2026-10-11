import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CommunityComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', status: '', area: '', sort: 'newest' });
  const [filterOptions, setFilterOptions] = useState({ categories: [], areas: [], statuses: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
        const response = await api.get('/community/complaints', { params });
        if (!cancelled) {
          const items = Array.isArray(response.data) ? response.data : [];
          setComplaints(items);
          setFilterOptions((current) => ({
            categories: mergeOptions(current.categories, items.map((item) => item.category)),
            areas: mergeOptions(current.areas, items.map((item) => item.area)),
            statuses: mergeOptions(current.statuses, items.map((item) => item.status))
          }));
        }
      } catch (requestError) {
        console.error(requestError);
        if (!cancelled) setError(requestError.response?.data?.message || 'Could not load community complaints.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, filters.search.trim() ? 300 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, retryCount]);

  const update = (name) => (event) => setFilters((current) => ({ ...current, [name]: event.target.value }));

  return (
    <section className="page-section community-page">
      <div className="page-heading community-page-heading">
        <div>
          <p className="eyebrow">COMPLAINTDESK COMMUNITY</p>
          <h1>Community Complaints</h1>
          <p>Discover shared reports, follow progress, and add your support.</p>
        </div>
        {user?.role === 'USER' && <Link className="primary-btn" to="/submit">Report an issue</Link>}
      </div>
      <section className="community-filters panel" aria-label="Search and filter community complaints">
        <label className="community-search">
          <span>Search</span>
          <input
            type="search"
            value={filters.search}
            onChange={(event) => {
              setLoading(true);
              update('search')(event);
            }}
            placeholder="Search title, description, or complaint ID"
          />
        </label>
        <label>
          <span>Category</span>
          <select value={filters.category} onChange={update('category')}>
            <option value="">All categories</option>{filterOptions.categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Status</span>
          <select value={filters.status} onChange={update('status')}>
            <option value="">All statuses</option>{filterOptions.statuses.map((item) => <option key={item} value={item}>{formatValue(item)}</option>)}
          </select>
        </label>
        <label>
          <span>Area / locality</span>
          <select value={filters.area} onChange={update('area')}>
            <option value="">All areas</option>{filterOptions.areas.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Sort by</span>
          <select value={filters.sort} onChange={update('sort')}>
            <option value="newest">Newest</option>
            <option value="supported">Most supported</option>
            <option value="updated">Recently updated</option>
          </select>
        </label>
      </section>

      {loading && <div className="panel community-state" role="status">Loading community complaints…</div>}
      {!loading && error && (
        <div className="panel community-state community-error" role="alert">
          <p>{error}</p>          <button className="secondary-btn" type="button" onClick={() => setRetryCount((count) => count + 1)}>Retry</button>
        </div>
      )}
      {!loading && !error && complaints.length === 0 && (
        <div className="panel community-state">
          <h2>No community complaints found</h2>
          <p>Try changing your search or filters, or share a report with the community.</p>
          <Link className="primary-btn" to="/submit">Submit a complaint</Link>
        </div>
      )}
      {!loading && !error && complaints.length > 0 && (
        <>
          <p className="community-result-count" role="status">{complaints.length} community-visible {complaints.length === 1 ? 'complaint' : 'complaints'}</p>
          <div className="community-card-grid">
            {complaints.map((complaint) => (
              <article className="community-complaint-card panel" key={complaint.id}>
                <div className="community-card-top">
                  <span className={`badge ${String(complaint.status || '').toLowerCase()}`}>{formatValue(complaint.status)}</span>
                  <span className="community-date">{formatDate(complaint.createdAt)}</span>
                </div>
                <h2><Link to={`/community/complaints/${complaint.id}`}>{complaint.title}</Link></h2>
                <p className="community-card-description">{complaint.description}</p>
                <div className="community-card-meta">
                  <span>{complaint.category || 'Uncategorized'}</span>
                  {complaint.area && <span>{complaint.area}</span>}
                  <span>{complaint.commentCount} {complaint.commentCount === 1 ? 'comment' : 'comments'}</span>
                </div>
                <div className="community-card-footer">
                  <span className="community-support-count">♥ {complaint.supportCount} support</span>
                  <Link className="community-open-link" to={`/community/complaints/${complaint.id}`}>View discussion →</Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function CommunityComplaintDetailsPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/community/complaints/${id}`);
      setComplaint(response.data);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load this community complaint.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadComplaint(); }, [loadComplaint]);

  const support = async () => {
    setSaving(true);
    setError('');
    try {
      const response = complaint.supportedByCurrentUser
        ? await api.delete(`/community/complaints/${id}/support`)
        : await api.post(`/community/complaints/${id}/support`);
      setComplaint(response.data);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not update your support.');
    } finally {
      setSaving(false);
    }
  };

  const addComment = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await api.post(`/community/complaints/${id}/comments`, { text: commentText });
      setCommentText('');
      await loadComplaint();
      setNotice('Your comment was added.');
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not add your comment.');
    } finally {
      setSaving(false);
    }
  };

  const reportComment = async (commentId) => {
    try {
      await api.post(`/community/comments/${commentId}/report`);
      setNotice('Comment reported to community moderators.');
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not report this comment.');
    }
  };

  const deleteComment = async (commentId) => {
    setError('');
    try {
      await api.delete(`/community/comments/${commentId}`);
      await loadComplaint();
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not remove your comment.');
    }
  };

  if (loading) return <section className="page-section"><p className="panel community-state">Loading complaint discussion…</p></section>;
  if (error && !complaint) {
    return <section className="page-section"><Link className="back-link" to="/community">← Community complaints</Link><div className="panel community-state community-error" role="alert"><p>{error}</p><button className="secondary-btn" type="button" onClick={loadComplaint}>Retry</button></div></section>;
  }
  if (!complaint) return null;

  return (
    <section className="page-section community-detail-page">
      <Link className="back-link" to="/community">← Community complaints</Link>
      {error && <p className="error-message" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
      <article className="community-detail-card panel">
        <div className="community-card-top">
          <span className={`badge ${String(complaint.status || '').toLowerCase()}`}>{formatValue(complaint.status)}</span>
          <span className="community-date">Reported {formatDate(complaint.createdAt)}</span>
        </div>
        <h1>{complaint.title}</h1>
        <p className="community-detail-description">{complaint.description}</p>
        <div className="community-card-meta">
          <span>{complaint.category || 'Uncategorized'}</span>
          {complaint.area && <span>{complaint.area}</span>}
          {complaint.priority && <span>Priority: {complaint.priority}</span>}
          {complaint.updatedAt && <span>Updated {formatDate(complaint.updatedAt)}</span>}
        </div>
        <div className="community-support-action">
          <button className={complaint.supportedByCurrentUser ? 'secondary-btn' : 'primary-btn'} type="button" onClick={support} disabled={saving}>
            {complaint.supportedByCurrentUser ? '✓ You support this' : 'Me too — support this'}
          </button>
          <strong>{complaint.supportCount} {complaint.supportCount === 1 ? 'person supports' : 'people support'} this report</strong>
        </div>
      </article>

      <section className="community-discussion panel" aria-labelledby="community-discussion-title">
        <div className="community-discussion-heading">
          <div><h2 id="community-discussion-title">Community discussion</h2><p>{complaint.commentCount} public {complaint.commentCount === 1 ? 'comment' : 'comments'}</p></div>
        </div>
        <form className="community-comment-form" onSubmit={addComment}>
          <label htmlFor="community-comment">Add a comment</label>
          <textarea id="community-comment" value={commentText} onChange={(event) => setCommentText(event.target.value)} maxLength={2000} rows={3} placeholder="Share a helpful update or observation…" required />
          <div className="community-comment-submit"><small>{commentText.length}/2000</small><button className="primary-btn" type="submit" disabled={saving || !commentText.trim()}>{saving ? 'Posting…' : 'Post comment'}</button></div>
        </form>
        <div className="community-comment-list">
          {complaint.comments.map((comment) => (
            <article className="community-comment" key={comment.id}>
              <div className="community-comment-avatar" aria-hidden="true">{comment.authorName?.trim()?.charAt(0)?.toUpperCase() || 'U'}</div>
              <div className="community-comment-content">
                <div className="community-comment-author"><strong>{comment.authorName}</strong><time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time></div>
                <p>{comment.text}</p>
                <div className="community-comment-actions">
                  <button type="button" onClick={() => reportComment(comment.id)}>Report</button>
                  {comment.ownComment && <button type="button" onClick={() => deleteComment(comment.id)}>Delete</button>}
                </div>
              </div>
            </article>
          ))}
          {complaint.comments.length === 0 && <p className="community-no-comments">No comments yet. Start the discussion.</p>}
        </div>
      </section>
    </section>
  );
}

function formatValue(value) {
  return value?.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Unknown';
}

function mergeOptions(existing, incoming) {
  return [...new Set([...existing, ...incoming.filter(Boolean)])].sort((first, second) => first.localeCompare(second));
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}
