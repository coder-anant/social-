import React, { useState, useEffect, useRef } from 'react';
import { postsAPI } from './api';

export default function Feed({ user, onLogout, theme, toggleTheme }) {
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('feed'); // 'feed' or 'profile'
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [postContent, setPostContent] = useState('');
  const [postImage, setPostImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [openCommentsPostId, setOpenCommentsPostId] = useState(null);
  const [commentTexts, setCommentTexts] = useState({}); // { [postId]: 'comment text' }
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const data = await postsAPI.getAll();
      setPosts(data);
    } catch (err) {
      console.error('Error fetching posts:', err);
    }
  };

  const handleLike = async (postId) => {
    try {
      const updatedPost = await postsAPI.like(postId);
      setPosts(posts.map((p) => (p._id === postId ? updatedPost : p)));
    } catch (err) {
      console.error('Error liking post:', err);
    }
  };

  const handleCommentSubmit = async (e, postId) => {
    e.preventDefault();
    const text = commentTexts[postId];
    if (!text || !text.trim()) return;

    try {
      const updatedPost = await postsAPI.comment(postId, text);
      setPosts(posts.map((p) => (p._id === postId ? updatedPost : p)));
      setCommentTexts({ ...commentTexts, [postId]: '' });
    } catch (err) {
      console.error('Error adding comment:', err);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPostImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeSelectedImage = () => {
    setPostImage(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!postContent.trim() && !postImage) {
      setCreateError('Please write some content or choose an image.');
      return;
    }

    setCreateLoading(true);
    const formData = new FormData();
    if (postContent.trim()) formData.append('content', postContent);
    if (postImage) formData.append('image', postImage);

    try {
      const newPost = await postsAPI.create(formData);
      setPosts([newPost, ...posts]);
      setPostContent('');
      setPostImage(null);
      setImagePreview('');
      setIsCreateModalOpen(false);
      setActiveTab('feed'); // Go back to feed
    } catch (err) {
      console.error(err);
      setCreateError(err.response?.data?.error || 'Failed to create post. Try again.');
    } finally {
      setCreateLoading(false);
    }
  };

  const formatRelativeTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const API_STATIC_URL = import.meta.env.VITE_API_STATIC_URL || 'http://localhost:5000';

  return (
    <div style={{ paddingBottom: '80px', display: 'flex', flexDirection: 'column', flex: 1 }}>
      
      {/* Header */}
      <header className="feed-header">
        <h1 className="feed-title">TaskPlanet Social</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button 
            onClick={toggleTheme} 
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '1.2rem',
              padding: '6px'
            }}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {activeTab === 'profile' && (
            <button 
              onClick={onLogout}
              style={{
                background: 'var(--danger-bg)',
                border: 'none',
                color: 'var(--danger-color)',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Log out
            </button>
          )}
        </div>
      </header>

      {/* Main Panel Content */}
      <main style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'feed' ? (
          <div>
            {posts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>No posts yet</p>
                <p style={{ fontSize: '0.85rem' }}>Be the first to share something with the community!</p>
              </div>
            ) : (
              posts.map((post) => {
                const hasLiked = post.likes.includes(user.username);
                const isCommentsOpen = openCommentsPostId === post._id;

                return (
                  <div key={post._id} className="post-card glass-panel animate-fade-in">
                    {/* Post Header */}
                    <div className="post-header">
                      <div className="avatar">
                        {post.username.charAt(0)}
                      </div>
                      <div className="post-meta">
                        <span className="post-username">{post.username}</span>
                        <span className="post-time">{formatRelativeTime(post.createdAt)}</span>
                      </div>
                    </div>

                    {/* Post Content */}
                    {post.content && (
                      <p className="post-content">{post.content}</p>
                    )}

                    {/* Post Image */}
                    {post.image && (
                      <div className="post-image-container">
                        <img 
                          src={`${API_STATIC_URL}${post.image}`} 
                          alt="Post upload" 
                          className="post-image"
                        />
                      </div>
                    )}

                    {/* Post Actions */}
                    <div className="post-actions">
                      <button 
                        className={`action-btn ${hasLiked ? 'liked' : ''}`}
                        onClick={() => handleLike(post._id)}
                      >
                        <span style={{ fontSize: '1.1rem' }}>{hasLiked ? '❤️' : '🤍'}</span>
                        <span style={{ fontWeight: 600 }}>{post.likes.length}</span>
                      </button>
                      <button 
                        className="action-btn"
                        onClick={() => setOpenCommentsPostId(isCommentsOpen ? null : post._id)}
                      >
                        <span style={{ fontSize: '1.1rem' }}>💬</span>
                        <span style={{ fontWeight: 600 }}>{post.comments.length}</span>
                      </button>
                    </div>

                    {/* Comments section */}
                    {isCommentsOpen && (
                      <div className="animate-fade-in" style={{ width: '100%' }}>
                        <div className="comments-container">
                          {post.comments.length === 0 ? (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
                              No comments yet. Write the first comment!
                            </p>
                          ) : (
                            post.comments.map((comment, index) => (
                              <div key={comment._id || index} className="comment-item">
                                <div className="comment-user">
                                  {comment.username}
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '8px', fontWeight: 400 }}>
                                    {formatRelativeTime(comment.createdAt)}
                                  </span>
                                </div>
                                <div className="comment-text">{comment.text}</div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Comment Input */}
                        <form 
                          onSubmit={(e) => handleCommentSubmit(e, post._id)}
                          className="comment-input-area"
                        >
                          <input
                            type="text"
                            placeholder="Write a comment..."
                            className="premium-input"
                            style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', fontSize: '0.85rem' }}
                            value={commentTexts[post._id] || ''}
                            onChange={(e) => setCommentTexts({ ...commentTexts, [post._id]: e.target.value })}
                          />
                          <button 
                            type="submit" 
                            className="btn-primary" 
                            style={{ padding: '8px 14px', borderRadius: '8px', fontSize: '0.85rem', minWidth: '60px' }}
                          >
                            Send
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* Profile view */
          <div style={{ padding: '24px' }}>
            <div className="glass-panel animate-fade-in" style={{ padding: '32px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <div className="avatar" style={{ width: '80px', height: '80px', fontSize: '2.5rem', borderRadius: '40px', boxShadow: 'var(--shadow-glow)' }}>
                {user.username.charAt(0)}
              </div>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>{user.username}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{user.email}</p>
              </div>

              <div style={{ width: '100%', height: '1px', background: 'var(--card-border)', margin: '12px 0' }} />

              <div style={{ width: '100%', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Status</span>
                  <span style={{ color: 'var(--success-color)', fontWeight: 600 }}>Active Member</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Account ID</span>
                  <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{user.id}</span>
                </div>
              </div>

              <button 
                onClick={onLogout}
                className="btn-primary"
                style={{ background: 'var(--danger-bg)', color: 'var(--danger-color)', width: '100%', marginTop: '16px', boxShadow: 'none', border: '1px solid rgba(255, 77, 109, 0.2)' }}
              >
                Log Out of Account
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button 
          onClick={() => setActiveTab('feed')} 
          className={`nav-item ${activeTab === 'feed' ? 'active' : ''}`}
        >
          <span className="nav-icon" style={{ fontSize: '1.4rem' }}>🏠</span>
          <span>Feed</span>
        </button>

        <button 
          onClick={() => setIsCreateModalOpen(true)} 
          className="nav-item"
        >
          <span className="nav-create-btn">➕</span>
        </button>

        <button 
          onClick={() => setActiveTab('profile')} 
          className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
        >
          <span className="nav-icon" style={{ fontSize: '1.4rem' }}>👤</span>
          <span>Profile</span>
        </button>
      </nav>

      {/* Create Post Modal */}
      {isCreateModalOpen && (
        <div className="modal-overlay animate-fade-in" onClick={() => setIsCreateModalOpen(false)}>
          <div 
            className="modal-content glass-panel" 
            onClick={(e) => e.stopPropagation()}
            style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Create New Post</h2>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}
              >
                ✕
              </button>
            </div>

            {createError && (
              <div style={{
                background: 'var(--danger-bg)',
                color: 'var(--danger-color)',
                padding: '10px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                border: '1px solid rgba(255, 77, 109, 0.2)'
              }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <textarea
                placeholder="What's on your mind?"
                className="premium-input"
                rows="4"
                style={{ resize: 'none', width: '100%' }}
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
              />

              <div 
                className="image-preview-box" 
                onClick={() => fileInputRef.current?.click()}
              >
                {imagePreview ? (
                  <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                    <img src={imagePreview} alt="Selected preview" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSelectedImage();
                      }}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'rgba(0, 0, 0, 0.6)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.8rem' }}>🖼️</span>
                    <span style={{ fontSize: '0.8rem' }}>Select post image (optional)</span>
                  </div>
                )}
              </div>

              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleImageChange}
              />

              <button 
                type="submit" 
                className="btn-primary" 
                disabled={createLoading}
                style={{ marginTop: '8px' }}
              >
                {createLoading ? (
                  <span style={{ display: 'inline-block', width: '20px', height: '20px', border: '2.5px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                ) : (
                  'Share Post'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(30px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
