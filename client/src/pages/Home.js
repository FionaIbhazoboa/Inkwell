import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { isWriter } from '../components/Navbar';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr);
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 30) return `${d} days ago`;
  if (d < 365) return `${Math.floor(d/30)} months ago`;
  return `${Math.floor(d/365)} years ago`;
}

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/feed').then(data => { setPosts(data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="container">
          <p className="hero-eyebrow">✦ A place for stories</p>
          <h1 className="hero-title">Where writers share<br/><em>their world</em></h1>
          <p className="hero-subtitle">Read dispatches from the writing desk. Follow the authors you love. Dive into their works, chapter by chapter.</p>
          {!user && (
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <Link to="/register" className="btn btn-primary">Start reading</Link>
              <Link to="/library" className="btn btn-outline">Browse Library</Link>
            </div>
          )}
        </div>
      </section>

      <div className="container">
        <div style={{ maxWidth: 720, margin: '0 auto', paddingBottom: '5rem' }}>
          <div className="section-header">
            <h2 className="section-title">From the Desk</h2>
            {isWriter(user) && (
              <button className="btn btn-gold btn-sm" onClick={() => navigate('/dashboard', { state: { tab: 'new-post' } })}>
                + New post
              </button>
            )}
          </div>

          {loading && <div className="loading">Loading dispatches...</div>}
          {!loading && posts.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">✍</div>
              <div className="empty-state-title">No posts yet</div>
              <p className="empty-state-text">Writers will appear here once they start posting.</p>
            </div>
          )}

          <div className="stack-lg">
            {posts.map(post => (
              <article key={post.id} className="post-card">
                <div className="post-card-meta">
                  <Link to={`/profile/${post.author_id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'inherit' }}>
                    <div className="avatar" style={{ background: post.avatar_color, width: 24, height: 24, fontSize: '0.6rem' }}>
                      {post.username[0].toUpperCase()}
                    </div>
                    {post.username}
                  </Link>
                  <span>·</span>
                  <span>{timeAgo(post.created_at)}</span>
                </div>
                <h2 className="post-card-title">{post.title}</h2>
                <p className="post-card-excerpt">{post.excerpt || post.content.slice(0, 220)}{post.content.length > 220 ? '…' : ''}</p>
                <div style={{ marginTop: '1.25rem' }}>
                  <Link to={`/post/${post.id}`} className="btn btn-ghost" style={{ paddingLeft: 0, fontSize: '0.72rem' }}>
                    Read on →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
