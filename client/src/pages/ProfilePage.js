import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/Toast';

export default function ProfilePage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [works, setWorks] = useState([]);
  const [posts, setPosts] = useState([]);
  const [followStatus, setFollowStatus] = useState({ followsUser: false, followedWorkIds: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');

  const isOwn = currentUser && currentUser.id === parseInt(id);

  const loadData = useCallback(async () => {
    const [prof, ws, fp] = await Promise.all([
      api.get(`/users/${id}`),
      api.get(`/works?author_id=${id}`),
      api.get('/feed'),
    ]);
    setProfile(prof);
    setWorks(ws);
    setPosts(fp.filter(p => p.author_id === parseInt(id)));

    if (currentUser && !isOwn) {
      try {
        const fs = await api.get(`/users/${id}/follow-status`);
        setFollowStatus(fs);
      } catch {}
    }
  }, [id, currentUser, isOwn]);

  useEffect(() => {
    setLoading(true);
    loadData().catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [id, loadData, navigate]);

  const toggleFollow = async () => {
    if (!currentUser) return navigate('/login');
    try {
      if (followStatus.followsUser) {
        await api.delete(`/users/${id}/follow`);
        toast(`Unfollowed ${profile.username}`);
        setFollowStatus(s => ({ ...s, followsUser: false }));
        setProfile(p => ({ ...p, follower_count: p.follower_count - 1 }));
      } else {
        await api.post(`/users/${id}/follow`);
        toast(`Following ${profile.username}!`);
        setFollowStatus(s => ({ ...s, followsUser: true }));
        setProfile(p => ({ ...p, follower_count: p.follower_count + 1 }));
      }
    } catch (err) { toast(err.message); }
  };

  if (loading) return <div className="loading">Loading profile...</div>;
  if (!profile) return null;

  return (
    <div className="container page">
      {/* Profile header */}
      <div className="profile-header">
        <div className="avatar avatar-lg" style={{ background: profile.avatar_color, width: 72, height: 72, fontSize: '1.4rem' }}>
          {profile.username[0].toUpperCase()}
        </div>
        <div className="profile-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.25rem' }}>
            <h1 className="profile-name">{profile.username}</h1>
            <span className={`badge badge-${profile.role}`}>{profile.role}</span>
          </div>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          <div className="profile-stats" style={{ marginTop: '1rem' }}>
            <div className="profile-stat">
              <span className="profile-stat-num">{profile.follower_count}</span>
              <span className="profile-stat-label">followers</span>
            </div>
            {profile.role === 'writer' && <>
              <div className="profile-stat">
                <span className="profile-stat-num">{profile.work_count}</span>
                <span className="profile-stat-label">works</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat-num">{profile.post_count}</span>
                <span className="profile-stat-label">posts</span>
              </div>
            </>}
          </div>
        </div>
        <div>
          {isOwn ? (
            <Link to="/dashboard" className="btn btn-outline">Edit profile</Link>
          ) : currentUser ? (
            <button className={`btn ${followStatus.followsUser ? 'btn-outline' : 'btn-primary'}`} onClick={toggleFollow}>
              {followStatus.followsUser ? '✓ Following' : 'Follow'}
            </button>
          ) : (
            <Link to="/login" className="btn btn-primary">Follow</Link>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border)', marginBottom: '2rem' }}>
        {['posts', 'works'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0.75rem 1.5rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: activeTab === tab ? 'var(--ink)' : 'var(--ink-faint)',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid var(--gold)' : '2px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {tab === 'posts' ? `Posts (${posts.length})` : `Works (${works.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'posts' && (
        <div style={{ maxWidth: 720 }}>
          {posts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">✍</div>
              <div className="empty-state-title">No posts yet</div>
            </div>
          ) : (
            <div className="stack-lg">
              {posts.map(post => (
                <article key={post.id} className="post-card" style={{ cursor: 'pointer' }} onClick={() => navigate(`/post/${post.id}`)}>
                  <h3 className="post-card-title">{post.title}</h3>
                  <p className="post-card-excerpt">{post.excerpt || post.content.slice(0, 200)}{post.content.length > 200 ? '…' : ''}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'works' && (
        <div className="grid-3">
          {works.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1' }}>
              <div className="empty-state-icon">📚</div>
              <div className="empty-state-title">No works yet</div>
            </div>
          ) : works.map(work => (
            <div key={work.id} className="work-card" onClick={() => navigate(`/works/${work.id}`)}>
              <div className="work-card-spine" style={{ background: work.cover_color || 'var(--gold)' }} />
              <div className="work-card-body">
                <div className="work-card-meta">{work.genre}</div>
                <h3 className="work-card-title">{work.title}</h3>
                <p className="work-card-desc">{work.description?.slice(0, 100)}{work.description?.length > 100 ? '…' : ''}</p>
              </div>
              <div className="work-card-footer">
                <span className={`badge badge-${work.status}`}>{work.status}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-faint)' }}>{work.chapter_count} ch.</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
