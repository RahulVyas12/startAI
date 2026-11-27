import { Link } from 'react-router-dom';
import '../styles/components.css';
import './Home.css';

const features = [
  { icon: '✨', title: 'AI Idea Analysis', desc: 'Get instant feedback on your startup idea with AI-generated strengths, weaknesses, risks, and a readiness score.' },
  { icon: '📊', title: 'SWOT & BMC', desc: 'Automatically generate Business Model Canvas and SWOT analysis tailored to your startup.' },
  { icon: '🎓', title: 'Mentorship', desc: 'Connect with experienced mentors who provide structured guidance and feedback on your journey.' },
  { icon: '💰', title: 'Investor Reach', desc: 'Get discovered by investors actively browsing startups in your industry and stage.' },
];

const stats = [
  { value: '250+', label: 'Startups' },
  { value: '40+', label: 'Mentors' },
  { value: '35+', label: 'Investors' },
  { value: '1,200+', label: 'AI Reports' },
];

export default function Home() {
  return (
    <div className="home">
      {/* Navbar */}
      <nav className="home-nav">
        <div className="home-nav__brand">
          <span className="home-nav__icon">✦</span>
          <span className="home-nav__name">StartAI</span>
        </div>
        <div className="home-nav__links">
          <a href="#features">Features</a>
          <a href="#about">About</a>
          <Link to="/login" className="home-nav__login">Login</Link>
          <Link to="/register" className="btn btn-primary btn-lg home-nav__register ">Get Started Free</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="home-hero">
        <div className="home-hero__content">
          <span className="home-hero__pill">AI-powered startup incubation platform</span>
          <h1 className="home-hero__title">
            Turn your startup idea<br />into a validated business
          </h1>
          <p className="home-hero__sub">
            Get instant AI analysis, SWOT and Business Model Canvas, connect with
            mentors and reach investors — all in one place.
          </p>
          <div className="home-hero__cta">
            <Link to="/register" className="btn btn-primary btn-lg">Get Started Free</Link>
            <Link to="/login" className="btn btn-secondary btn-lg">Login</Link>
          </div>
        </div>

        <div className="home-hero__card">
          <div className="home-hero__score-label">Readiness Score</div>
          <div className="home-hero__score">78<span>/100</span></div>
          <div className="home-hero__startup-name">EcoCart — Sustainable grocery delivery</div>
          <div className="home-hero__tags">
            <span className="badge badge-success">Good Potential</span>
            <span className="badge badge-primary">E-Commerce</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="home-features" id="features">
        <h2 className="home-section-title">Everything a young startup needs</h2>
        <p className="home-section-sub">One platform for founders, mentors and investors</p>
        <div className="home-features__grid">
          {features.map((f) => (
            <div className="home-feature-card" key={f.title}>
              <div className="home-feature-card__icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="home-stats">
        {stats.map((s) => (
          <div key={s.label} className="home-stat">
            <div className="home-stat__value">{s.value}</div>
            <div className="home-stat__label">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <p>© 2026 StartAI — University Incubation Centre</p>
      </footer>
    </div>
  );
}
