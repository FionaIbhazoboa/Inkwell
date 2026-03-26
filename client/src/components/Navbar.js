import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function isWriter(user) {
  return user && (user.role === 'writer' || user.role === 'both');
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');
  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link to="/" className="nav-logo">Ink<span>well</span></Link>
        <div className="nav-links">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Feed</Link>
          <Link to="/library" className={`nav-link ${isActive('/library') ? 'active' : ''}`}>Library</Link>
          {user && <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</Link>}
          {user ? (
            <>
              <Link to={`/profile/${user.id}`} className="nav-link">
                <div className="avatar" style={{ background: user.avatar_color }}>
                  {user.username[0].toUpperCase()}
                </div>
              </Link>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Sign in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Join</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
