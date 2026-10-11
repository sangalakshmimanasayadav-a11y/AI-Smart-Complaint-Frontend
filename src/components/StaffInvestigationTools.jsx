import { useEffect, useState } from 'react';
import api from '../services/api';

const checklistItems = [
  'Review the complaint details',
  'Verify the reported issue',
  'Investigate the likely cause',
  'Record actions taken',
  'Verify whether the issue is resolved',
  'Record the final resolution'
];

export default function StaffInvestigationTools({ complaint, onHistoryUpdated }) {
  const [completedSteps, setCompletedSteps] = useState({});
  const [notes, setNotes] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [outcome, setOutcome] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);
  const [suggestionsError, setSuggestionsError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [savingNotes, setSavingNotes] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSuggestionsLoading(true);
    setSuggestionsError('');
    setSuggestions(null);

    api.get(`/staff/complaints/${complaint.id}/resolution-suggestions`)
      .then((response) => {
        if (!cancelled) setSuggestions(response.data);
      })
      .catch((requestError) => {
        console.error(requestError);
        if (!cancelled) {
          const status = requestError.response?.status;
          setSuggestionsError(status
            ? `Suggestions could not be loaded (HTTP ${status}).`
            : 'Suggestions could not be loaded. Check your connection and try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setSuggestionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [complaint.id, retryCount]);

  const saveRemark = async (remark, clearForm) => {
    setSaveError('');
    setMessage('');
    try {
      await api.put(`/staff/complaints/${complaint.id}/remarks`, { remarks: remark });
      clearForm();
      setMessage('Saved to this complaint’s status history.');
    } catch (requestError) {
      console.error(requestError);
      setSaveError(requestError.response?.data?.message || 'The note could not be saved.');
      return;
    }

    try {
      await onHistoryUpdated();
    } catch (requestError) {
      console.error(requestError);
      setMessage('Saved to status history, but the displayed history could not be refreshed. Reload the complaint to view it.');
    }
  };

  const submitNotes = async (event) => {
    event.preventDefault();
    setSavingNotes(true);
    await saveRemark(`Investigation notes: ${notes.trim()}`, () => setNotes(''));
    setSavingNotes(false);
  };

  const submitAction = async (event) => {
    event.preventDefault();
    setSavingAction(true);
    const outcomeLabel = {
      helped: 'Helped',
      'did-not-help': 'Did not help',
      unknown: 'Outcome not yet known'
    }[outcome];
    await saveRemark(`Action taken: ${actionTaken.trim()}\nOutcome: ${outcomeLabel}`, () => {
      setActionTaken('');
      setOutcome('');
    });
    setSavingAction(false);
  };

  return (
    <section className="staff-investigation-grid" aria-label="Staff investigation tools">
      <section className="panel staff-investigation-panel">
        <div className="staff-investigation-heading">
          <div>
            <h2>Investigation checklist</h2>
            <p>Use these steps to guide your review of this complaint.</p>
          </div>
          <span className="staff-temporary-badge">Temporary on this page</span>
        </div>
        <p className="staff-persistence-note">
          Checklist completion resets when you leave or reload. Investigation notes and action outcomes are saved only when submitted to complaint history.
        </p>
        <ul className="staff-investigation-checklist">
          {checklistItems.map((item, index) => (
            <li key={item}>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(completedSteps[index])}
                  onChange={(event) => setCompletedSteps((current) => ({ ...current, [index]: event.target.checked }))}
                />
                <span>{item}</span>
              </label>
            </li>
          ))}
        </ul>

        <form className="staff-investigation-form" onSubmit={submitNotes}>
          <label>
            Investigation notes
            <textarea
              rows="4"
              maxLength="970"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Record observations, verification, likely cause, or final resolution…"
              required
            />
          </label>
          <div className="staff-investigation-form-footer">
            <small>{notes.length}/970 characters</small>
            <button className="primary-btn" type="submit" disabled={savingNotes || !notes.trim()}>
              {savingNotes ? 'Saving…' : 'Save notes to history'}
            </button>
          </div>
        </form>

        <form className="staff-investigation-form" onSubmit={submitAction}>
          <h3>Record an action and outcome</h3>
          <label>
            Action taken
            <textarea
              rows="3"
              maxLength="850"
              value={actionTaken}
              onChange={(event) => setActionTaken(event.target.value)}
              placeholder="Describe the action you took…"
              required
            />
          </label>
          <label>
            Did it help?
            <select value={outcome} onChange={(event) => setOutcome(event.target.value)} required>
              <option value="">Select an outcome</option>
              <option value="helped">Yes, it helped</option>
              <option value="did-not-help">No, it did not help</option>
              <option value="unknown">Not known yet</option>
            </select>
          </label>
          <div className="staff-investigation-form-footer">
            <small>{actionTaken.length}/850 characters</small>
            <button className="secondary-btn" type="submit" disabled={savingAction || !actionTaken.trim() || !outcome}>
              {savingAction ? 'Saving…' : 'Save action and outcome'}
            </button>
          </div>
        </form>
        {saveError && <p className="error-message" role="alert">{saveError}</p>}
        {message && <p className="success-message" role="status">{message}</p>}
      </section>

      <section className="panel staff-suggestions-panel" aria-labelledby="staff-suggestions-heading">
        <div className="staff-investigation-heading">
          <div>
            <h2 id="staff-suggestions-heading">AI-assisted resolution suggestions</h2>
            <p>Based on this complaint’s title, description, and {complaint.category || 'available category'} category.</p>
          </div>
          <span className="staff-ai-badge">Local guidance</span>
        </div>
        <p className="staff-suggestion-disclaimer">
          Suggestions are AI-assisted, potentially incomplete, and for staff review only. They do not execute actions or confirm a cause.
        </p>
        {suggestionsLoading ? (
          <p className="muted" role="status">Preparing suggestions…</p>
        ) : suggestionsError ? (
          <div className="similar-complaints-error" role="alert">
            <p>{suggestionsError}</p>
            <button className="secondary-btn" type="button" onClick={() => setRetryCount((count) => count + 1)}>
              Retry
            </button>
          </div>
        ) : (
          <>
            {suggestions?.pastResolutions?.length > 0 && (
              <div className="staff-past-resolution-list">
                <h3>Recorded resolutions from your assigned cases</h3>
                {suggestions.pastResolutions.map((example) => (
                  <article className="staff-past-resolution" key={example.complaintId}>
                    <p className="staff-past-resolution-source">
                      Complaint #{example.complaintId} · {example.category || 'Uncategorized'} · {example.title}
                    </p>
                    <p>{example.resolution}</p>
                  </article>
                ))}
              </div>
            )}
            {suggestions?.guidance?.length > 0 && (
              <div className="staff-category-guidance">
                <h3>Category-based checks: {complaint.category || 'Other'}</h3>
                <ol>{suggestions.guidance.map((step) => <li key={step}>{step}</li>)}</ol>
              </div>
            )}
            {!suggestions?.pastResolutions?.length && !suggestions?.guidance?.length && (
              <p className="empty-state">No suitable recorded resolution or category guidance is available.</p>
            )}
          </>
        )}
        <p className="staff-suggestion-feedback">
          Review these options against the complaint and applicable procedures before deciding what to do.
        </p>
      </section>
    </section>
  );
}
