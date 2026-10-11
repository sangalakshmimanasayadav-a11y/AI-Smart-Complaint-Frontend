import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';

export default function HomePage() {
  return (
    <div className="page home-page">
      <div className="hero-box">
        <div className="home-brand">
          <BrandLogo tagline />
        </div>
        <p>
          Manage public complaints, track issues, and monitor complaint priorities in one simple system.
        </p>
        <div className="button-row">
          <Link to="/login" className="primary-btn">Login</Link>
          <Link to="/register" className="secondary-btn">Register</Link>
        </div>
      </div>
    </div>
  );
}
