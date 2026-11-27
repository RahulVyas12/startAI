import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import '../../styles/components.css';
import './Auth.css';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'Founder' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!form.email) e.email = 'Email is required.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.password) e.password = 'Password is required.';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match.';
    if (!form.role) e.role = 'Please select a role.';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);

    try {
      const res = await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      });
      login(res.data.token, res.data.user);
      toast.success('Registration successful! Welcome to StartAI.');
      const dashMap = { Founder: '/founder/dashboard', Mentor: '/mentor/dashboard', Investor: '/investor/dashboard' };
      navigate(dashMap[res.data.user.role] || '/');
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Registration failed.';
      toast.error(msg);
      if (msg.toLowerCase().includes('email')) setErrors({ email: msg });
    } finally {
      setLoading(false);
    }
  };

  const f = (field) => ({
    value: form[field],
    onChange: (e) => setForm({ ...form, [field]: e.target.value }),
    className: `form-control ${errors[field] ? 'error' : ''}`,
  });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="auth-logo__icon">✦</span>
          <span className="auth-logo__name">StartAI</span>
        </div>

        <h2 className="auth-title">Create your account</h2>
        <p className="auth-sub">Join StartAI as a founder, mentor or investor</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">Full Name</label>
            <input type="text" placeholder="Rahul Patel" {...f('name')} />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">E-mail Address</label>
            <input type="email" placeholder="rahul@example.com" {...f('email')} />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">Password <span className="text-muted">(min. 8 characters)</span></label>
            <input type="password" placeholder="••••••••" {...f('password')} />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">Confirm Password</label>
            <input type="password" placeholder="••••••••" {...f('confirmPassword')} />
            {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
          </div>

          <div className="form-group" style={{ marginBottom: 24 }}>
            <label className="form-label">Register as</label>
            <select {...f('role')}>
              <option value="Founder">Founder</option>
              <option value="Mentor">Mentor</option>
              <option value="Investor">Investor</option>
            </select>
            {errors.role && <span className="form-error">{errors.role}</span>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account…' : 'Register'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
