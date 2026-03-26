import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'reader' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setLoading(true);
    try {
      await register(form.username, form.email, form.password, form.role);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '0.5rem' }}>
            Join Ink<span style={{ color: 'var(--gold)' }}>well</span>
          </div>
          <p style={{ color: 'var(--ink-faint)', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Create your account
          </p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" value={form.username} onChange={set('username')} required placeholder="yourname" minLength={3} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email} onChange={set('email')} required placeholder="your@email.com" />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={form.password} onChange={set('password')} required placeholder="Min 6 characters" />
            </div>

            <div className="form-group">
              <label className="form-label">I am joining as a…</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginTop: '0.5rem' }}>
                {[
                  { value: 'reader', icon: '📖', label: 'Reader', desc: 'Follow writers and read their works' },
                  { value: 'writer', icon: '✍', label: 'Writer', desc: 'Publish posts and original works' },
                  { value: 'both', icon: '🌟', label: 'Both', desc: 'Read and write on the platform' },
                ].map(({ value, icon, label, desc }) => (
                  <label
                    key={value}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      padding: '1rem',
                      border: `2px solid ${form.role === value ? 'var(--gold)' : 'var(--border)'}`,
                      borderRadius: 'var(--radius)',
                      cursor: 'pointer',
                      background: form.role === value ? 'var(--parchment)' : 'var(--white)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <input type="radio" name="role" value={value} checked={form.role === value} onChange={set('role')} style={{ display: 'none' }} />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 500 }}>
                      {icon} {label}
                    </span>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-faint)' }}>{desc}</span>
                  </label>
                ))}
              </div>
            </div>

            {error && <p className="form-error" style={{ marginBottom: '1rem' }}>{error}</p>}
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '0.75rem' }} type="submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--ink-faint)', fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--gold-dark)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
