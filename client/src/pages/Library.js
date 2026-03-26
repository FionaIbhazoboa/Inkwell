import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function Library() {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/works').then(setWorks).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="container page">
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.75rem' }}>
          ✦ The Library
        </p>
        <h1 className="page-title">All Works</h1>
        <p className="page-subtitle">Follow a writer and their work to begin reading</p>
      </div>

      {loading && <div className="loading">Browsing the shelves...</div>}

      {!loading && works.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📚</div>
          <div className="empty-state-title">The shelves are empty</div>
          <p className="empty-state-text">No works have been published yet.</p>
        </div>
      )}

      <div className="grid-3">
        {works.map(work => (
          <div key={work.id} className="work-card" onClick={() => navigate(`/works/${work.id}`)}>
            <div className="work-card-spine" style={{ background: work.cover_color || 'var(--gold)' }} />
            <div className="work-card-body">
              <div className="work-card-meta">
                by {work.username} {work.genre && `· ${work.genre}`}
              </div>
              <h3 className="work-card-title">{work.title}</h3>
              {work.description && (
                <p className="work-card-desc">
                  {work.description.length > 120 ? work.description.slice(0, 120) + '…' : work.description}
                </p>
              )}
            </div>
            <div className="work-card-footer">
              <span className={`badge badge-${work.status}`}>{work.status}</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-faint)', display: 'flex', gap: '1rem' }}>
                <span>{work.chapter_count} ch.</span>
                <span>{work.follower_count} following</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
