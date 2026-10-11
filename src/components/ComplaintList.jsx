export default function ComplaintList({ complaints }) {
  if (!complaints || complaints.length === 0) {
    return <p className="empty-state">No complaints yet.</p>;
  }

  return (
    <div className="complaint-list">
      {complaints.map((complaint) => (
        <article className="complaint-card" key={complaint.id}>
          <div className="complaint-header">
            <h4>{complaint.title}</h4>
            <span className={`badge ${(complaint.status || 'submitted').toLowerCase()}`}>{complaint.status || 'SUBMITTED'}</span>
          </div>
          <p className="meta">{complaint.category || 'Category pending'} · Severity: {complaint.severity || 'Not assessed'} · Priority: {complaint.priority || 'Not assessed'}</p>
          <p>{complaint.description}</p>
        </article>
      ))}
    </div>
  );
}
