import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/Toast';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr);
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 30) return `${d} days ago`;
  return `${Math.floor(d/30)} months ago`;
}

export default function PostPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/feed/${id}`).then(setPost).catch(() => navigate('/')).finally(() => setLoading(false));
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    await api.delete(`/feed/${id}`);
    toast('Post deleted');
    navigate('/');
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!post) return null;

  return (
    <div className="container-narrow page">
      <Link to="/" className="btn btn-ghost" style={{ paddingLeft: 0, marginBottom: '2rem', display: 'inline-flex' }}>← Back to feed</Link>

      <article>
        <div className="post-card-meta" style={{ marginBottom: '1rem' }}>
          <Link to={`/profile/${post.author_id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'inherit' }}>
            <div className="avatar" style={{ background: post.avatar_color, width: 28, height: 28, fontSize: '0.65rem' }}>
              {post.username[0].toUpperCase()}
            </div>
            {post.username}
          </Link>
          <span>·</span>
          <span>{timeAgo(post.created_at)}</span>
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 300, marginBottom: '2rem', lineHeight: 1.2 }}>
          {post.title}
        </h1>

        <div className="divider-ornament">✦ ✦ ✦</div>

        <div className="prose" style={{ marginTop: '2rem' }}>
          {post.content.split('\n').map((para, i) => para.trim() ? <p key={i}>{para}</p> : <br key={i} />)}
        </div>
      </article>

      {user?.id === post.author_id && (
        <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid var(--border)' }}>
          <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete post</button>
        </div>
      )}
    </div>
  );
}
