import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function CommunityModerationPage() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/community/comments/reported');
      setComments(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not load reported comments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReports(); }, [loadReports]);

  const removeComment = async (id) => {
    if (!window.confirm('Remove this comment from the community discussion?')) return;
    try {
      await api.delete(`/admin/community/comments/${id}`);
      setComments((current) => current.filter((comment) => comment.id !== id));
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not moderate this comment.');
    }
  };

  return (
    <section className="page-section community-moderation-page">
      <div className="page-heading">
        <div><p className="eyebrow">ADMINISTRATION</p><h1>Community moderation</h1><p>Review comments reported by community members.</p></div>
      </div>
      {error && <div className="error-message" role="alert"><span>{error}</span><button className="secondary-btn" type="button" onClick={loadReports}>Retry</button></div>}
      {loading ? <p className="panel community-state" role="status">Loading reports…</p> : !error && comments.length === 0 ? (
        <div className="panel community-state"><h2>No reported comments</h2><p>Newly reported community comments will be listed here for review.</p></div>
      ) : !error && (
        <div className="community-reported-list">
          {comments.map((comment) => (
            <article className="community-reported-comment panel" key={comment.id}>
              <div><p className="eyebrow">REPORTED COMMENT</p><p className="community-reported-text">{comment.text}</p>
                <small>By {comment.authorName} · {formatDate(comment.createdAt)}</small>
                <Link to={`/community/complaints/${comment.complaintId}`}>Complaint: {comment.complaintTitle}</Link>
              </div>
              <button className="secondary-btn community-moderate-button" type="button" onClick={() => removeComment(comment.id)}>Remove comment</button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}
