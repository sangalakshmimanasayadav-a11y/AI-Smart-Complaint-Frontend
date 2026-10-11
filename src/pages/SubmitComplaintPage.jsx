import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const predictionCategories = ['TECHNICAL', 'BILLING', 'SERVICE', 'SECURITY', 'FACILITY', 'ACADEMIC', 'OTHER'];
const predictionPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export default function SubmitComplaintPage() {
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    communityArea: '',
    communityVisible: false,
    category: '',
    severity: '',
    priority: ''
  });
  const [error, setError] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [predictionError, setPredictionError] = useState('');
  const [predicting, setPredicting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [similarComplaints, setSimilarComplaints] = useState([]);
  const [similarError, setSimilarError] = useState('');
  const [checkingSimilar, setCheckingSimilar] = useState(false);
  const [similarChecked, setSimilarChecked] = useState(false);
  const [similarCheckRequest, setSimilarCheckRequest] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const title = form.title.trim();
    const description = form.description.trim();
    if (!title || !description) {
      setCheckingSimilar(false);
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCheckingSimilar(true);
      setSimilarError('');
      try {
        const response = await api.post('/community/similar', {
          title,
          description,
          category: form.category || prediction?.category || null
        });
        if (!cancelled) {
          setSimilarComplaints(Array.isArray(response.data) ? response.data : []);
          setSimilarChecked(true);
        }
      } catch (requestError) {
        console.error(requestError);
        if (!cancelled) setSimilarError(requestError.response?.data?.message || 'Could not check community reports right now.');
      } finally {
        if (!cancelled) setCheckingSimilar(false);
      }
    }, similarCheckRequest === 0 ? 550 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [form.title, form.description, form.category, prediction?.category, similarCheckRequest]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === 'title' || name === 'description') {
      setPrediction(null);
      setPredictionError('');
      setSimilarComplaints([]);
      setSimilarError('');
      setSimilarChecked(false);
    }
  };

  const checkSimilar = async () => {
    setSimilarError('');
    setSimilarComplaints([]);
    setSimilarChecked(false);
    if (!form.title.trim() || !form.description.trim()) {
      setSimilarError('Enter a title and description to check for related community reports.');
      return;
    }
    setCheckingSimilar(true);
    setSimilarCheckRequest((count) => count + 1);
  };

  const predict = async () => {
    setPrediction(null);
    setPredictionError('');
    if (!form.title.trim() || !form.description.trim()) {
      setPredictionError('Enter both a title and description before requesting a prediction.');
      return;
    }

    setPredicting(true);
    try {
      const response = await api.post('/ai/predict', {
        title: form.title.trim(),
        description: form.description.trim()
      }, { timeout: 45000 });
      const result = response.data;
      if (!result
        || !predictionCategories.includes(result.category)
        || !predictionPriorities.includes(result.priority)
        || typeof result.confidence !== 'number'
        || !Number.isFinite(result.confidence)
        || result.confidence < 0
        || result.confidence > 1) {
        throw new Error('The prediction service returned an invalid response. Please try again.');
      }
      setPrediction(result);
    } catch (requestError) {
      console.error(requestError);
      if (!requestError.isAxiosError && requestError.message) {
        setPredictionError(requestError.message);
      } else if (requestError.code === 'ECONNABORTED' || requestError.code === 'ETIMEDOUT') {
        setPredictionError('The prediction request timed out. Please try again.');
      } else if (!requestError.response) {
        setPredictionError('Could not reach the prediction service. Make sure the backend is running and try again.');
      } else if (requestError.response.status === 401 || requestError.response.status === 403) {
        setPredictionError('Your session is not authorized. Please sign in again and retry.');
      } else {
        setPredictionError(requestError.response.data?.message || requestError.message
          || 'Prediction failed. Please try again.');
      }
    } finally {
      setPredicting(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { priority, ...complaintFields } = form;
      const payload = {
        ...complaintFields,
        communityArea: form.communityArea.trim() || null,
        communityVisible: form.communityVisible,
        category: form.category || null,
        severity: form.severity || null
      };
      if (priority) payload.priority = priority;
      const response = await api.post('/complaints', {
        ...payload
      });
      navigate(`/complaints/${response.data.id}`);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || 'Could not submit the complaint.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page-section narrow-section">
      <Link className="back-link" to="/user">← Dashboard</Link>
      <div className="page-heading compact-heading">
        <div><p className="eyebrow">NEW REQUEST</p><h1>Submit a complaint</h1><p>Category and severity are optional and can be updated by your service team.</p></div>
      </div>
      <form className="form-card" onSubmit={submit}>
        {error && <p className="error-message" role="alert">{error}</p>}
        <label>Title<input name="title" value={form.title} onChange={update} maxLength="200" required /></label>
        <label>Service location (private)<input name="location" value={form.location} onChange={update} maxLength="255" placeholder="Optional detail for the responsible team; not shared with the community" /></label>
        <label>Community area / locality
          <input name="communityArea" value={form.communityArea} onChange={update} maxLength="160" placeholder="Neighborhood, campus, or locality (no exact address)" />
          <small className="field-help">Only shown to the community if you choose to share this complaint.</small>
        </label>
        <label className="community-opt-in">
          <input
            type="checkbox"
            name="communityVisible"
            checked={form.communityVisible}
            onChange={(event) => setForm((current) => ({ ...current, communityVisible: event.target.checked }))}
          />
          <span><strong>Share this complaint with the community</strong><small>Title, description, selected area, category, status, support, and public comments will be visible. Your account contact details and exact location are not shared.</small></span>
        </label>
        <label>Category
          <select name="category" value={form.category} onChange={update}>
            <option value="">Not sure / not specified</option>
            {prediction && !['Water Supply', 'Electricity', 'Roads and Transport', 'Sanitation', 'Other'].includes(prediction.category)
              && <option value={prediction.category}>{prediction.category} (AI suggestion)</option>}
            <option>Water Supply</option><option>Electricity</option><option>Roads and Transport</option><option>Sanitation</option><option>Other</option>
          </select>
        </label>
        <label>Severity
          <select name="severity" value={form.severity} onChange={update}>
            <option value="">Not assessed</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option>
          </select>
        </label>
        <label>Description<textarea name="description" value={form.description} onChange={update} rows="6" required /></label>
        <section className="community-duplicate-check" aria-label="Check for similar community complaints">
          <div>
            <h2>Check for a similar report</h2>
            <p>Find existing community-visible reports before you submit.</p>
          </div>
          <button className="secondary-btn" type="button" onClick={checkSimilar} disabled={checkingSimilar || saving}>
            {checkingSimilar ? 'Checking…' : 'Find similar complaints'}
          </button>
          {similarError && <p className="error-message" role="alert">{similarError}</p>}
          {similarChecked && !checkingSimilar && similarComplaints.length === 0 && !similarError && (
            <p className="community-similar-empty" role="status">No matching community complaints found.</p>
          )}
          {similarComplaints.length > 0 && (
            <div className="community-similar-results" role="status">
              <p>These reports may be related. Similarity is based on text and does not confirm a shared cause.</p>
              {similarComplaints.map((similar) => (
                <article key={similar.id}>
                  <div><strong>{similar.title}</strong><span>{similar.category || 'Uncategorized'} · {similar.status?.replaceAll('_', ' ') || 'Unknown'} · {similar.similarityPercentage}% similar</span></div>
                  <Link to={`/community/complaints/${similar.id}`}>Review and support</Link>
                </article>
              ))}
            </div>
          )}
        </section>
        <div className="ai-prediction-controls">
          <button className="secondary-btn" type="button" onClick={predict} disabled={predicting || saving}>
            {predicting ? 'Predicting…' : 'Predict Category & Priority'}
          </button>
          {predicting && <span className="muted" role="status">Analyzing your complaint…</span>}
        </div>
        {predictionError && <p className="error-message" role="alert">{predictionError}</p>}
        {prediction && (
          <section className="ai-prediction" aria-live="polite" aria-label="AI prediction">
            <div className="ai-prediction-heading">
              <h2>AI Prediction</h2>
              <span className="badge medium">{Math.round(prediction.confidence * 100)}% confidence</span>
            </div>
            <dl className="ai-prediction-values">
              <div><dt>Category</dt><dd>{prediction.category}</dd></div>
              <div><dt>Priority</dt><dd>{prediction.priority}</dd></div>
            </dl>
            {form.priority === prediction.priority && form.category === prediction.category && (
              <p className="success-message" role="status">Both AI suggestions have been applied and will be submitted.</p>
            )}
            <button
              className="secondary-btn"
              type="button"
              onClick={() => setForm((current) => ({
                ...current,
                category: prediction.category,
                priority: prediction.priority
              }))}
            >
              Use both suggestions
            </button>
          </section>
        )}
        <div className="form-actions"><Link className="secondary-btn" to="/my-complaints">Cancel</Link><button className="primary-btn" type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit complaint'}</button></div>
      </form>
    </section>
  );
}
