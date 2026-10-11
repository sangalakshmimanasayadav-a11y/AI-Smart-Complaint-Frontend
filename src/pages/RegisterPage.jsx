import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import BrandLogo from '../components/BrandLogo';

export default function RegisterPage() {
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await api.post('/auth/register', formData);
      const response = await api.post('/auth/login', {
        email: formData.email,
        password: formData.password
      });
      login(response.data);
      navigate(getDashboardPath(response.data.role));
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="page auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <Link className="auth-brand" to="/">
          <BrandLogo tagline />
        </Link>
        <h2>Register</h2>
        {error && <p className="error-message">{error}</p>}

        <label>
          Full Name
          <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required />
        </label>

        <label>
          Email
          <input type="email" name="email" value={formData.email} onChange={handleChange} required />
        </label>

        <label>
          Password
          <PasswordInput
            name="password"
            value={formData.password}
            onChange={handleChange}
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>

        <button type="submit" className="primary-btn full-width">Create Account</button>

        <p className="switch-text">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </form>
    </div>
  );
}
