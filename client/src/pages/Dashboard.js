import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/Toast';
import { isWriter } from '../components/Navbar';

const COVER_COLORS = ['#c9a96e','#7e9e8a','#8a7eb5','#b57e7e','#7e9eb5','#2c2c3e','#3e2c2c','#2c3e2c'];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Persist active tab across reloads
  const [tab, setTab] = useState(() => {
    return location.state?.tab || localStorage.getItem('inkwell_dash_tab') || 'overview';
  });

  const [works, setWorks] = useState([]);
  const [posts, setPosts] = useState([]);
  const [bio, setBio] = useState(user?.bio || '');
  const [newPost, setNewPost] = useState({ title: '', content: '', excerpt: '' });
  const [newWork, setNewWork] = useState({ title: '', description: '', genre: '', cover_color: COVER_COLORS[0], status: 'ongoing' });
  const [newChapter, setNewChapter] = useState({ title: '', content: '', work_id: '' });
  const [loading, setLoading] = useState(false);

  const changeTab = (t) => {
    setTab(t);
    localStorage.setItem('inkwell_dash_tab', t);
  };

  const loadData = useCallback(async () => {
    if (isWriter(user)) {
      const [ws, fp] = await Promise.all([api.get(`/works?author_id=${user.id}`), api.get('/feed')]);
      setWorks(ws);
      setPosts(fp.filter(p => p.author_id === user.id));
    }
  }, [user]);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    loadData();
  }, [user, loadData, navigate]);

  const handlePostSubmit = async () => {
    if (!newPost.title || !newPost.content) return toast('Title and content required');
    setLoading(true);
    try {
      await api.post('/feed', newPost);
      toast('✓ Post published successfully!');
      setNewPost({ title: '', content: '', excerpt: '' });
      changeTab('posts');
      loadData();
    } catch (err) { toast('Error: ' + err.message); }
    finally { setLoading(false); }
  };

  const handleWorkSubmit = async () => {
    if (!newWork.title) return toast('Title required');
    setLoading(true);
    try {
      await api.post('/works', newWork);
      toast('✓ Work created successfully!');
      setNewWork({ title: '', description: '', genre: '', cover_color: COVER_COLORS[0], status: 'ongoing' });
      changeTab('works');
      loadData();
    } catch (err) { toast('Error: ' + err.message); }
    finally { setLoading(false); }
  };

  const handleChapterSubmit = async () => {
    if (!newChapter.work_id || !newChapter.title || !newChapter.content) return toast('All fields required');
    setLoading(true);
    try {
      await api.post(`/works/${newChapter.work_id}/chapters`, { title: newChapter.title, content: newChapter.content });
      toast('✓ Chapter published successfully!');
      setNewChapter(c => ({ ...c, title: '', content: '' }));
      changeTab('works');
      loadData();
    } catch (err) { toast('Error: ' + err.message); }
    finally { setLoading(false); }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm('Delete this post?')) return;
    await api.delete(`/feed/${id}`);
    toast('Post deleted');
    loadData();
  };

  const handleDeleteWork = async (id) => {
    if (!window.confirm('Delete this work and all its chapters?')) return;
    await api.delete(`/works/${id}`);
    toast('Work deleted');
    loadData();
  };

  const handleSaveBio = async () => {
    await api.put('/users/me/profile', { bio });
    toast('✓ Profile updated!');
  };

  const writerNavItems = [
    { key: 'overview',     label: '◈ Overview' },
    { key: 'new-post',     label: '+ New Post' },
    { key: 'posts',        label: '✦ My Posts' },
    { key: 'new-work',     label: '+ New Work' },
    { key: 'new-chapter',  label: '+ New Chapter' },
    { key: 'works',        label: '📚 My Works' },
    { key: 'profile',      label: '○ Profile' },
  ];
  const readerNavItems = [
    { key: 'profile', label: '○ Profile' },
  ];
  const navItems = isWriter(user) ? writerNavItems : readerNavItems;

  // If current tab not valid for role, reset
  const validKeys = navItems.map(n => n.key);
  const activeTab = validKeys.includes(tab) ? tab : navItems[0].key;

  return (
    <div className="container page">
      <div className="section-header" style={{ marginBottom: '2rem' }}>
        <h1 className="page-title" style={{ fontSize: '2rem' }}>Dashboard</h1>
        <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
      </div>

      <div className="dashboard">
        <nav className="dashboard-nav">
          {navItems.map(item => (
            <button key={item.key} className={`dashboard-nav-item ${activeTab === item.key ? 'active' : ''}`} onClick={() => changeTab(item.key)}>
              {item.label}
            </button>
          ))}
        </nav>

        <div>
          {/* Overview */}
          {activeTab === 'overview' && isWriter(user) && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '1.5rem' }}>
                Welcome back, {user.username}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                {[
                  { label: 'Posts', value: posts.length },
                  { label: 'Works', value: works.length },
                  { label: 'Total Chapters', value: works.reduce((s, w) => s + (w.chapter_count || 0), 0) },
                ].map(stat => (
                  <div key={stat.label} className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 300 }}>{stat.value}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' }}>{stat.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <button className="btn btn-gold" onClick={() => changeTab('new-post')}>+ Write a post</button>
                <button className="btn btn-primary" onClick={() => changeTab('new-work')}>+ New work</button>
                {works.length > 0 && <button className="btn btn-outline" onClick={() => changeTab('new-chapter')}>+ Add chapter</button>}
              </div>
            </div>
          )}

          {/* New Post */}
          {activeTab === 'new-post' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '2rem' }}>New Post</h2>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={newPost.title} onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))} placeholder="What's on your mind?" />
              </div>
              <div className="form-group">
                <label className="form-label">Content</label>
                <textarea className="form-textarea" style={{ minHeight: 280 }} value={newPost.content} onChange={e => setNewPost(p => ({ ...p, content: e.target.value }))} placeholder="Write your post..." />
              </div>
              <div className="form-group">
                <label className="form-label">Excerpt (optional — auto-generated if blank)</label>
                <input className="form-input" value={newPost.excerpt} onChange={e => setNewPost(p => ({ ...p, excerpt: e.target.value }))} placeholder="A short preview shown on the feed..." />
              </div>
              <button className="btn btn-gold" onClick={handlePostSubmit} disabled={loading}>
                {loading ? 'Publishing...' : 'Publish post'}
              </button>
            </div>
          )}

          {/* My Posts */}
          {activeTab === 'posts' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '2rem' }}>My Posts</h2>
              {posts.length === 0 && <div className="empty-state"><div className="empty-state-icon">✍</div><div className="empty-state-title">No posts yet</div></div>}
              <div className="stack">
                {posts.map(post => (
                  <div key={post.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: '0.25rem' }}>{post.title}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-faint)' }}>{new Date(post.created_at).toLocaleDateString()}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/post/${post.id}`)}>View</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeletePost(post.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Work */}
          {activeTab === 'new-work' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '2rem' }}>New Work</h2>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={newWork.title} onChange={e => setNewWork(w => ({ ...w, title: e.target.value }))} placeholder="The title of your work" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" style={{ minHeight: 120 }} value={newWork.description} onChange={e => setNewWork(w => ({ ...w, description: e.target.value }))} placeholder="A short synopsis..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Genre</label>
                  <input className="form-input" value={newWork.genre} onChange={e => setNewWork(w => ({ ...w, genre: e.target.value }))} placeholder="Fantasy, Literary Fiction..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={newWork.status} onChange={e => setNewWork(w => ({ ...w, status: e.target.value }))}>
                    <option value="ongoing">Ongoing</option>
                    <option value="complete">Complete</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Cover accent colour</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                  {COVER_COLORS.map(c => (
                    <div key={c} onClick={() => setNewWork(w => ({ ...w, cover_color: c }))}
                      style={{ width: 28, height: 28, borderRadius: '50%', background: c, cursor: 'pointer', border: newWork.cover_color === c ? '3px solid var(--ink)' : '3px solid transparent', transition: 'border 0.15s' }} />
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleWorkSubmit} disabled={loading}>
                {loading ? 'Creating...' : 'Create work'}
              </button>
            </div>
          )}

          {/* New Chapter */}
          {activeTab === 'new-chapter' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '2rem' }}>New Chapter</h2>
              {works.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                  <p>You need to create a work first.</p>
                  <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => changeTab('new-work')}>Create a work</button>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Work</label>
                    <select className="form-select" value={newChapter.work_id} onChange={e => setNewChapter(c => ({ ...c, work_id: e.target.value }))}>
                      <option value="">Select a work...</option>
                      {works.map(w => <option key={w.id} value={w.id}>{w.title}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Chapter title</label>
                    <input className="form-input" value={newChapter.title} onChange={e => setNewChapter(c => ({ ...c, title: e.target.value }))} placeholder="Chapter title" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Content</label>
                    <textarea className="form-textarea" style={{ minHeight: 400 }} value={newChapter.content} onChange={e => setNewChapter(c => ({ ...c, content: e.target.value }))} placeholder="Write your chapter here..." />
                  </div>
                  <button className="btn btn-primary" onClick={handleChapterSubmit} disabled={loading}>
                    {loading ? 'Publishing...' : 'Publish chapter'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* My Works */}
          {activeTab === 'works' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '2rem' }}>My Works</h2>
              {works.length === 0 && <div className="empty-state"><div className="empty-state-icon">📚</div><div className="empty-state-title">No works yet</div></div>}
              <div className="stack">
                {works.map(work => (
                  <div key={work.id} className="card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderLeft: `4px solid ${work.cover_color}` }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontStyle: 'italic', marginBottom: '0.2rem' }}>{work.title}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-faint)', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {work.chapter_count} chapters · {work.follower_count} readers · <span className={`badge badge-${work.status}`}>{work.status}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/works/${work.id}`)}>View</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setNewChapter(c => ({ ...c, work_id: String(work.id) })); changeTab('new-chapter'); }}>+ Chapter</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteWork(work.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Profile */}
          {activeTab === 'profile' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, fontStyle: 'italic', marginBottom: '2rem' }}>Edit Profile</h2>
              <div className="card">
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input className="form-input" value={user?.username} disabled style={{ opacity: 0.6 }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" value={user?.email} disabled style={{ opacity: 0.6 }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <input className="form-input" value={user?.role === 'both' ? 'Reader & Writer' : user?.role} disabled style={{ opacity: 0.6, textTransform: 'capitalize' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bio</label>
                  <textarea className="form-textarea" style={{ minHeight: 120 }} value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell readers about yourself..." />
                </div>
                <button className="btn btn-primary" onClick={handleSaveBio}>Save changes</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
