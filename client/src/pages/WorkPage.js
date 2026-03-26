import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/Toast';

export default function WorkPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [work, setWork] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [followStatus, setFollowStatus] = useState({ followsUser: false, followedWorkIds: [] });
  const [loading, setLoading] = useState(true);
  const [chaptersError, setChaptersError] = useState(null);

  const isOwner = user && work && user.id === work.author_id;
  const followsWork = followStatus.followedWorkIds.includes(Number(id));
  const canRead = isOwner || (followStatus.followsUser && followsWork);

  const loadWork = useCallback(async () => {
    const w = await api.get(`/works/${id}`);
    setWork(w);
    return w;
  }, [id]);

  const loadChapters = useCallback(async () => {
    if (!user) return;
    try {
      const chs = await api.get(`/works/${id}/chapters`);
      setChapters(chs);
      setChaptersError(null);
    } catch (err) {
      if (err.message.includes('Follow')) setChaptersError('follow_required');
    }
  }, [id, user]);

  const loadFollowStatus = useCallback(async () => {
    if (!user || !work) return;
    try {
      const fs = await api.get(`/users/${work.author_id}/follow-status`);
      setFollowStatus(fs);
    } catch {}
  }, [user, work]);

  useEffect(() => {
    setLoading(true);
    loadWork().catch(() => navigate('/library')).finally(() => setLoading(false));
  }, [id, loadWork, navigate]);

  useEffect(() => { if (work) loadFollowStatus(); }, [work, loadFollowStatus]);
  useEffect(() => { if (work && user) loadChapters(); }, [work, user, followStatus, loadChapters]);

  const toggleFollowUser = async () => {
    if (!user) return navigate('/login');
    try {
      if (followStatus.followsUser) {
        await api.delete(`/users/${work.author_id}/follow`);
        toast(`Unfollowed ${work.username}`);
        setFollowStatus(s => ({ ...s, followsUser: false }));
      } else {
        await api.post(`/users/${work.author_id}/follow`);
        toast(`Following ${work.username}!`);
        setFollowStatus(s => ({ ...s, followsUser: true }));
      }
    } catch (err) { toast(err.message); }
  };

  const toggleFollowWork = async () => {
    if (!user) return navigate('/login');
    try {
      if (followsWork) {
        await api.delete(`/users/works/${id}/follow`);
        toast('Unfollowed this work');
        setFollowStatus(s => ({ ...s, followedWorkIds: s.followedWorkIds.filter(i => i !== Number(id)) }));
      } else {
        await api.post(`/users/works/${id}/follow`);
        toast('Now following this work!');
        setFollowStatus(s => ({ ...s, followedWorkIds: [...s.followedWorkIds, Number(id)] }));
      }
    } catch (err) { toast(err.message); }
    loadChapters();
  };

  if (loading) return <div className="loading">Opening the book...</div>;
  if (!work) return null;

  return (
    <div className="container page">
      <Link to="/library" className="btn btn-ghost" style={{ paddingLeft: 0, marginBottom: '2rem', display: 'inline-flex' }}>← Library</Link>

      {/* Work header */}
      <div className="card" style={{ marginBottom: '2.5rem', overflow: 'hidden', padding: 0 }}>
        <div style={{ height: 8, background: work.cover_color || 'var(--gold)' }} />
        <div style={{ padding: '2.5rem', display: 'flex', gap: '2rem', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: '0.75rem' }}>
              {work.genre && <span className="tag" style={{ marginRight: '0.5rem' }}>{work.genre}</span>}
              <span className={`badge badge-${work.status}`}>{work.status}</span>
            </div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '0.5rem' }}>{work.title}</h1>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-faint)', marginBottom: '1rem', letterSpacing: '0.06em' }}>
              by <Link to={`/profile/${work.author_id}`} style={{ color: 'var(--ink)' }}>{work.username}</Link>
              &nbsp;· {work.chapter_count} chapters · {work.follower_count} readers
            </div>
            {work.description && <p style={{ color: 'var(--ink-soft)', lineHeight: 1.7 }}>{work.description}</p>}
          </div>

          {!isOwner && user && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignSelf: 'flex-start', minWidth: 180 }}>
              <button
                className={`btn ${followStatus.followsUser ? 'btn-outline' : 'btn-primary'}`}
                onClick={toggleFollowUser}
              >
                {followStatus.followsUser ? '✓ Following author' : `Follow ${work.username}`}
              </button>
              <button
                className={`btn ${followsWork ? 'btn-outline' : 'btn-gold'}`}
                onClick={toggleFollowWork}
              >
                {followsWork ? '✓ Following work' : 'Follow this work'}
              </button>
              {!followStatus.followsUser || !followsWork ? (
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-faint)', letterSpacing: '0.05em', textAlign: 'center' }}>
                  Follow both to unlock chapters
                </p>
              ) : null}
            </div>
          )}
          {!user && (
            <div style={{ alignSelf: 'flex-start' }}>
              <Link to="/login" className="btn btn-primary">Sign in to follow & read</Link>
            </div>
          )}
          {isOwner && (
            <Link to={`/dashboard`} className="btn btn-outline" style={{ alignSelf: 'flex-start' }}>Manage work →</Link>
          )}
        </div>
      </div>

      {/* Chapters */}
      <div className="section-header">
        <h2 className="section-title">Chapters</h2>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--ink-faint)' }}>{work.chapter_count} chapters</span>
      </div>

      {!user && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', background: 'var(--parchment)' }}>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '1rem' }}>Sign in to read</p>
          <p style={{ color: 'var(--ink-faint)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>Create an account to follow writers and access their works.</p>
          <Link to="/register" className="btn btn-primary">Join Inkwell</Link>
        </div>
      )}

      {user && !canRead && !isOwner && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', background: 'var(--parchment)', border: '1px dashed var(--gold-light)' }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔒</div>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontStyle: 'italic', marginBottom: '0.75rem' }}>
            This library is members-only
          </p>
          <p style={{ color: 'var(--ink-faint)', fontSize: '0.95rem' }}>
            To read <em>{work.title}</em>, follow <strong>{work.username}</strong> and follow this work using the buttons above.
          </p>
          <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.5rem', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--ink-faint)' }}>
            <span>{followStatus.followsUser ? '✓' : '○'} Following author</span>
            <span>·</span>
            <span>{followsWork ? '✓' : '○'} Following work</span>
          </div>
        </div>
      )}

      {(canRead || isOwner) && (
        <div className="stack">
          {chapters.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">📄</div>
              <div className="empty-state-title">No chapters yet</div>
              <p className="empty-state-text">The author hasn't posted any chapters yet.</p>
            </div>
          )}
          {chapters.map(ch => (
            <div key={ch.id} className="chapter-item" onClick={() => navigate(`/works/${id}/chapters/${ch.id}`)}>
              <div>
                <div className="chapter-num">Chapter {ch.chapter_number}</div>
                <div className="chapter-title-text">{ch.title}</div>
              </div>
              <span style={{ color: 'var(--gold)', fontSize: '1.2rem' }}>→</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
