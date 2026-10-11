import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const PAGE_SIZE = 10;
const priorityRank = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

export default function ComplaintTable({ complaints, detailPath, showComplainant = false }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [severity, setSeverity] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(0);

  const options = useMemo(() => ({
    status: uniqueValues(complaints, 'status'),
    category: uniqueValues(complaints, 'category'),
    priority: uniqueValues(complaints, 'priority'),
    severity: uniqueValues(complaints, 'severity')
  }), [complaints]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const rows = complaints.filter((complaint) => {
      const fields = [complaint.id, complaint.title, complaint.description, complaint.category];
      if (showComplainant) fields.push(complaint.userName);
      const matchesQuery = !query || fields.some((value) => String(value ?? '').toLocaleLowerCase().includes(query));
      const date = localDateInput(complaint.createdAt);
      return matchesQuery
        && (!status || complaint.status === status)
        && (!category || complaint.category === category)
        && (!priority || complaint.priority === priority)
        && (!severity || complaint.severity === severity)
        && (!fromDate || (date && date >= fromDate))
        && (!toDate || (date && date <= toDate));
    });

    rows.sort((first, second) => {
      if (sort === 'priority') {
        const difference = (priorityRank[String(second.priority || '').toUpperCase()] || 0)
          - (priorityRank[String(first.priority || '').toUpperCase()] || 0);
        if (difference) return difference;
      }
      const firstDate = sort === 'waiting'
        ? getTime(first.updatedAt || first.createdAt)
        : getTime(first.createdAt);
      const secondDate = sort === 'waiting'
        ? getTime(second.updatedAt || second.createdAt)
        : getTime(second.createdAt);
      return sort === 'oldest' || sort === 'waiting' ? firstDate - secondDate : secondDate - firstDate;
    });
    return rows;
  }, [complaints, search, status, category, priority, severity, fromDate, toDate, sort, showComplainant]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const visibleRows = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const reset = () => {
    setSearch('');
    setStatus('');
    setCategory('');
    setPriority('');
    setSeverity('');
    setFromDate('');
    setToDate('');
    setSort('newest');
    setPage(0);
  };

  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(0);
  };

  return (
    <section className="complaint-table-panel panel">
      <div className="complaint-table-toolbar">
        <label className="complaint-table-search">
          <span>Search complaints</span>
          <input
            type="search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(0); }}
            placeholder={showComplainant ? 'ID, title, complainant, description…' : 'ID, title, description, category…'}
          />
        </label>
        <label>
          <span>Sort</span>
          <select value={sort} onChange={(event) => updateFilter(setSort)(event.target.value)}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="priority">Priority</option>
            <option value="waiting">Longest waiting</option>
          </select>
        </label>
        <button className="secondary-btn complaint-table-reset" type="button" onClick={reset}>Clear filters</button>
      </div>
      <div className="complaint-table-filters">
        <Filter label="Status" value={status} options={options.status} onChange={updateFilter(setStatus)} />
        <Filter label="Category" value={category} options={options.category} onChange={updateFilter(setCategory)} />
        <Filter label="Priority" value={priority} options={options.priority} onChange={updateFilter(setPriority)} />
        <Filter label="Severity" value={severity} options={options.severity} onChange={updateFilter(setSeverity)} />
        <label>
          <span>From</span>
          <input type="date" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(0); }} />
        </label>
        <label>
          <span>To</span>
          <input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(0); }} />
        </label>
      </div>
      <div className="complaint-table-result-count" role="status">
        Showing <strong>{filtered.length === 0 ? 0 : currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)}</strong> of <strong>{filtered.length}</strong> matching complaints
      </div>
      <div className="complaint-table-scroll">
        <table className="complaint-management-table">
          <thead>
            <tr>
              <th scope="col">Complaint</th>
              {showComplainant && <th scope="col">Complainant</th>}
              <th scope="col">Status</th>
              <th scope="col">Priority</th>
              <th scope="col">Created</th>
              <th scope="col">Due / SLA</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((complaint) => (
              <tr key={complaint.id}>
                <td>
                  <div className="complaint-table-title">
                    <strong>#{complaint.id} · {complaint.title || 'Untitled complaint'}</strong>
                    <span>{complaint.category || 'Uncategorized'} · {complaint.severity || 'Severity not assessed'}</span>
                    {complaint.description && <small>{complaint.description}</small>}
                    {complaint.ageDays != null && <small>{formatAge(complaint.ageDays)} old</small>}
                  </div>
                </td>
                {showComplainant && <td>{complaint.userName || 'Unavailable'}</td>}
                <td><span className={`badge ${String(complaint.status || '').toLowerCase()}`}>{formatStatus(complaint.status)}</span></td>
                <td>
                  <span className={`badge ${String(complaint.priority || '').toLowerCase()}`}>
                    {complaint.priority || 'Not set'}
                  </span>
                  {String(complaint.priority || '').toUpperCase() === 'URGENT' && <span className="complaint-urgent-badge">Urgent</span>}
                  {complaint.overdue === true && <span className="complaint-overdue-badge">Overdue</span>}
                </td>
                <td>{formatDate(complaint.createdAt)}{complaint.updatedAt && getTime(complaint.updatedAt) !== getTime(complaint.createdAt) && <small className="complaint-table-updated">Updated {formatDate(complaint.updatedAt)}</small>}</td>
                <td>{complaint.overdue === true ? <span className="complaint-overdue-badge">Overdue</span> : 'Not configured'}</td>
                <td><Link className="complaint-table-action" to={`${detailPath}/${complaint.id}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="complaint-table-empty">
            <strong>{complaints.length ? 'No complaints match these filters' : 'No complaints found'}</strong>
            <span>{complaints.length ? 'Clear filters or broaden your search.' : 'Complaints will appear here when available.'}</span>
          </div>
        )}
      </div>
      {pageCount > 1 && (
        <div className="complaint-table-pagination">
          <span>Page {currentPage + 1} of {pageCount}</span>
          <div>
            <button className="secondary-btn" type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0}>Previous</button>
            <button className="secondary-btn" type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount - 1}>Next</button>
          </div>
        </div>
      )}
    </section>
  );
}

function Filter({ label, value, options, onChange }) {
  return (
    <label>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">All</option>
        {options.map((option) => <option key={option} value={option}>{formatStatus(option)}</option>)}
      </select>
    </label>
  );
}

function uniqueValues(complaints, field) {
  return [...new Set(complaints.map((complaint) => complaint[field]).filter((value) => typeof value === 'string' && value.trim()))]
    .sort((first, second) => first.localeCompare(second));
}

function getTime(value) {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
}

function localDateInput(value) {
  const time = getTime(value);
  if (!time) return '';
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatAge(days) {
  return Number(days) === 0 ? 'Today' : `${days} ${Number(days) === 1 ? 'day' : 'days'}`;
}

function formatStatus(value) {
  return value?.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Unknown';
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
}
