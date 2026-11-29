import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { authApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { ErrorState, LoadingSpinner } from '../../components/common/StatusStates.jsx';

function SignupPage() {
  const { signup, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { data: setup, loading: checking, error: setupError, refetch } = useApi(
    () => authApi.getSetupStatus()
  );
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (isAuthenticated) return <Navigate to="/admin" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must be at most 72 UTF-8 bytes.');
      return;
    }
    setSaving(true);
    try {
      await signup(email, password, displayName);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Could not create the administrator account.');
      await refetch();
    } finally {
      setSaving(false);
    }
  };

  if (checking) return <LoadingSpinner message="Checking administrator setup..." />;
  if (setupError) return <ErrorState message={setupError} onRetry={refetch} />;

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)',
    }}>
      <div style={{ width: '100%', maxWidth: '440px', padding: 'var(--space-lg)' }}>
        <div className="card" style={{ padding: 'var(--space-xl)' }}>
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-xl)' }}>
            <div style={{
              width: 60, height: 60, borderRadius: '50%', background: 'var(--color-primary)',
              color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto var(--space-md)',
            }}>
              <Lock size={28} />
            </div>
            <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-primary)' }}>
              Initial Admin Sign Up
            </h1>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginTop: 'var(--space-xs)' }}>
              Set up the first authority account for this database.
            </p>
          </div>

          {!setup?.signup_available ? (
            <div className="alert alert-info" role="status">
              Initial setup is complete. Ask an existing administrator to create your account.
            </div>
          ) : (
            <>
              <div className="alert alert-info" role="note">
                This one-time setup creates an admin account only. Register buses from Bus Management after signing in.
              </div>
              {error && <div className="alert alert-danger" role="alert">{error}</div>}
              <form onSubmit={submit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="signup-name">Name</label>
                  <input id="signup-name" className="form-input" value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)} required maxLength={100} autoComplete="name" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="signup-email">Email</label>
                  <input id="signup-email" type="email" className="form-input" value={email}
                    onChange={(event) => setEmail(event.target.value)} required maxLength={255} autoComplete="email" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="signup-password">Password</label>
                  <input id="signup-password" type="password" className="form-input" value={password}
                    onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" />
                  <small>At least 8 characters.</small>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="signup-confirm">Confirm password</label>
                  <input id="signup-confirm" type="password" className="form-input" value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} autoComplete="new-password" />
                </div>
                <button type="submit" className="btn btn-primary" disabled={saving || !setup?.signup_available}
                  style={{ width: '100%', justifyContent: 'center', marginTop: 'var(--space-md)' }}>
                  {saving ? 'Creating account...' : 'Create Admin Account'}
                </button>
              </form>
            </>
          )}
          <p style={{ textAlign: 'center', fontSize: 'var(--text-sm)', marginTop: 'var(--space-lg)' }}>
            <Link to="/admin/login">Back to admin login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
