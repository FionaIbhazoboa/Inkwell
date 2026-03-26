import React, { useEffect, useState, useCallback } from 'react';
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
  return `${Math.floor(d / 30)} months ago`;
}

export default function ChapterPage() {
  const { workId, chapterId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chapter, setChapter] = useState(null);
  const [work, setWork] = useState(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadChapter = useCallback(async () => {
    const [w, ch] = await Promise.all([
      api.get(`/works/${workId}`),
      api.get(`/works/${workId}/chapters/${chapterId}`)
    ]);
    setWork(w);
    setChapter(ch);
  }, [workId, chapterId]);

  useEffect(() => {
    loadChapter().catch(() => navigate(`/works/${workId}`)).finally(() => setLoading(false));
  }, [loadChapter, navigate, workId]);

  const submitComment = async () => {
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const newComment = await api.post(`/works/${workId}/chapters/${chapterId}/comments`, { content: comment });
      setChapter(ch => ({ ...ch, comments: [...(ch.comments || []), newComment] }));
      setComment('');
      toast('Comment posted!');
    } catch (err) {
      toast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Turning the page...</div>;
  if (!chapter) return null;

  return (
    <div className="container-narrow page">
      {/* Breadcrumb */}
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '2.5rem', fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--ink-faint)', letterSpacing: '0.06em' }}>
        <Link to="/library" style={{ color: 'inherit' }}>Library</Link>
        <span>›</span>
        <Link to={`/works/${workId}`} style={{ color: 'inherit' }}>{work?.title}</Link>
        <span>›</span>
        <span style={{ color: 'var(--ink)' }}>Chapter {chapter.chapter_number}</span>
      </div>

      {/* Chapter header */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.75rem' }}>
          Chapter {chapter.chapter_number}
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 300, fontStyle: 'italic' }}>{chapter.title}</h1>
      </div>

      <div className="divider-ornament">✦</div>

      {/* Content */}
      <div className="chapter-content" style={{ marginTop: '2.5rem', marginBottom: '4rem' }}>
        {chapter.content.split('\n').map((para, i) =>
          para.trim() ? <p key={i}>{para}</p> : <br key={i} />
        )}
      </div>

      <div className="divider-ornament">✦ ✦ ✦</div>

      {/* Navigation */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem', marginBottom: '3rem' }}>
        <Link to={`/works/${workId}`} className="btn btn-outline">← Back to chapters</Link>
      </div>

      {/* Comments */}
      <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid var(--border)' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '1.5rem' }}>
          Reader notes <span style={{ color: 'var(--ink-faint)', fontSize: '1rem' }}>({chapter.comments?.length || 0})</span>
        </h3>

        {chapter.comments?.length === 0 && (
          <p style={{ color: 'var(--ink-faint)', fontStyle: 'italic', marginBottom: '1.5rem' }}>No notes yet. Be the first to leave a thought.</p>
        )}

        <div style={{ marginBottom: '2rem' }}>
          {chapter.comments?.map(c => (
            <div key={c.id} className="comment">
              <div className="avatar" style={{ background: c.avatar_color, flexShrink: 0 }}>
                {c.username[0].toUpperCase()}
              </div>
              <div className="comment-body">
                <div className="comment-author">{c.username} · {timeAgo(c.created_at)}</div>
                <div className="comment-text">{c.content}</div>
              </div>
            </div>
          ))}
        </div>

        {user ? (
          <div>
            <div className="form-group">
              <label className="form-label">Leave a note</label>
              <textarea
                className="form-textarea"
                style={{ minHeight: 100 }}
                placeholder="Share your thoughts on this chapter..."
                value={comment}
                onChange={e => setComment(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" onClick={submitComment} disabled={submitting || !comment.trim()}>
              {submitting ? 'Posting...' : 'Post note'}
            </button>
          </div>
        ) : (
          <div style={{ padding: '1.5rem', background: 'var(--parchment)', borderRadius: 'var(--radius)', textAlign: 'center' }}>
            <Link to="/login" className="btn btn-outline">Sign in to comment</Link>
          </div>
        )}
      </div>
    </div>
  );
}
