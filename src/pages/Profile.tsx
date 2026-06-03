import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUserInfo, getUserStats, getImageUrl } from '../api'
import type { User, UserStats } from '../types'
import Toast from '../components/Toast'

// 编辑图标
const EditIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
)

export default function Profile() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<UserStats>({ followingCount: 0, followerCount: 0, likedCount: 0 })
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')
  const [activeTab, setActiveTab] = useState<'notes' | 'favorites' | 'likes'>('notes')
  const [showSettings, setShowSettings] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)

  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    Promise.all([getUserInfo(), getUserStats()])
      .then(([userRes, statsRes]) => {
        const u = userRes.data.data
        setUser(u)
        localStorage.setItem('user', JSON.stringify(u))
        setStats(statsRes.data.data)
      })
      .catch(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [token])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setToast('已退出登录')
    setTimeout(() => navigate('/'), 800)
  }

  // 点击头像放大预览
  const handleAvatarClick = () => {
    if (!user?.avatar) return
    setAvatarPreview(getImageUrl(user.avatar))
  }

  if (loading) {
    return (
      <div className="loading-spinner" style={{ paddingTop: 60 }}>
        <div className="spinner" />
      </div>
    )
  }

  // 未登录
  if (!user) {
    return (
      <div className="auth-page">
        {toast && <Toast message={toast} onClose={() => setToast('')} />}

        <div style={{ textAlign: 'center', paddingTop: 40 }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: '#e8e8e8',
              margin: '0 auto 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserPlaceholder />
          </div>
          <p style={{ fontSize: 16, color: 'var(--text)', marginBottom: 6 }}>登录后查看个人主页</p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 32 }}>
            记录你的精彩生活
          </p>
          <button
            className="btn btn-primary btn-block"
            onClick={() => navigate('/login')}
          >
            登录 / 注册
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* ===== 深色头部区域 ===== */}
      <div className="profile-header">
        {/* 顶部导航栏：设置(左) + 编辑主页/扫码/分享(右) */}
        <div className="profile-top-nav">
          {/* 左上角设置图标 */}
          <div className="profile-nav-icon" onClick={() => setShowSettings(!showSettings)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </div>
          <div className="profile-top-nav-right">
            <button
              className="profile-edit-home-btn"
              onClick={() => navigate('/edit-profile')}
            >
              <EditIcon />
              <span>编辑主页</span>
            </button>
            <div className="profile-nav-icon">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.6">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="3" height="3"/>
              </svg>
            </div>
            <div className="profile-nav-icon">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8">
                <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
            </div>
          </div>
        </div>

        {/* 左头像 + 右信息（昵称、小红书号） */}
        <div className="profile-info-row">
          <div
            className="profile-avatar-wrap"
            onClick={handleAvatarClick}
            style={{ cursor: user?.avatar ? 'pointer' : 'default' }}
          >
            {user.avatar ? (
              <img
                src={getImageUrl(user.avatar)}
                alt="头像"
                className="profile-avatar-img"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                  const parent = (e.target as HTMLImageElement).parentElement
                  if (parent) {
                    const fallback = parent.querySelector('.avatar-fallback') as HTMLElement
                    if (fallback) fallback.style.display = 'flex'
                  }
                }}
              />
            ) : null}
            <div
              className={`profile-avatar avatar-fallback`}
              style={{ display: user.avatar ? 'none' : 'flex' }}
            >
              {user.nickname?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>

          {/* 右侧：昵称 + 编辑 + 小红书号 */}
          <div className="profile-info-right">
            <div className="profile-name-row">
              <span className="profile-name">{user.nickname}</span>
              <div className="profile-edit-icon" onClick={() => navigate('/edit-profile')}>
                <EditIcon />
              </div>
            </div>
            <div className="profile-id">
              小红书号：{String(user.id).padStart(9, '0')}
              <span className="profile-id-phone">📱</span>
            </div>
          </div>
        </div>

        {/* 统计数据 - 左对齐 */}
        <div className="profile-stats profile-stats-left">
          <div className="profile-stat-item">
            <span className="profile-stat-num">{stats.followingCount}</span>关注
          </div>
          <div className="profile-stat-item">
            <span className="profile-stat-num">{stats.followerCount}</span>粉丝
          </div>
          <div className="profile-stat-item">
            <span className="profile-stat-num">{stats.likedCount}</span>获赞与收藏
          </div>
        </div>

        {/* 简介 - 左对齐 */}
        <div className="profile-bio profile-bio-left" onClick={() => navigate('/edit-profile')}>
          {user.bio || '点击这里，填写简介'}
        </div>
      </div>

      {/* 头像放大预览弹窗 */}
      {avatarPreview && (
        <>
          <div
            className="avatar-preview-overlay"
            onClick={() => setAvatarPreview(null)}
          />
          <div className="avatar-preview-box">
            <img src={avatarPreview} alt="头像预览" className="avatar-preview-img" />
          </div>
        </>
      )}

      {/* ===== 功能标签卡片 ===== */}
      <div className="profile-tags">
        <div className="profile-tag-card" onClick={() => navigate('/')}>
          <div className="profile-tag-label">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#666" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            浏览记录
          </div>
          <div className="profile-tag-desc">看过的笔记</div>
        </div>

        <div className="profile-tag-card">
          <div className="profile-tag-label">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#666" strokeWidth="1.8">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            RED创作大赛
          </div>
          <div className="profile-tag-desc">为新生代好作品助力</div>
        </div>

        <div className="profile-tag-card">
          <div className="profile-tag-label">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#666" strokeWidth="1.8">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            钱包
          </div>
          <div className="profile-tag-desc">查看详情</div>
        </div>
      </div>



      {/* ===== 设置弹出面板 ===== */}
      {showSettings && (
        <>
          <div
            style={{
              position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
              background: 'rgba(0,0,0,0.4)', zIndex: 998,
            }}
            onClick={() => setShowSettings(false)}
          />
          <div style={{
            position: 'fixed', top: 50, right: 14, width: 260,
            background: '#fff', borderRadius: 12,
            boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
            zIndex: 999, overflow: 'hidden',
          }}>
            <div className="profile-menu-item" onClick={() => { navigate('/edit-profile'); setShowSettings(false) }} style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="profile-menu-left">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#666" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                <span>编辑资料</span>
              </div>
              <svg className="profile-menu-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
            </div>
            <div className="profile-menu-item" onClick={() => { handleLogout(); setShowSettings(false) }}>
              <div className="profile-menu-left" style={{ color: 'var(--primary)' }}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                <span>退出登录</span>
              </div>
              <svg className="profile-menu-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="var(--primary)" strokeWidth="2" style={{ opacity: 0.6 }}><polyline points="9 18 15 12 9 6" /></svg>
            </div>
          </div>
        </>
      )}

      {/* ===== 内容 Tab 栏 ===== */}
      <div className="content-tabs">
        <div
          className={`content-tab ${activeTab === 'notes' ? 'active' : ''}`}
          onClick={() => setActiveTab('notes')}
        >笔记</div>
        <div
          className={`content-tab ${activeTab === 'favorites' ? 'active' : ''}`}
          onClick={() => setActiveTab('favorites')}
        >收藏</div>
        <div
          className={`content-tab ${activeTab === 'likes' ? 'active' : ''}`}
          onClick={() => setActiveTab('likes')}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          赞过
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ cursor: 'pointer' }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
      </div>

      {/* 笔记计数 */}
      <div style={{
        padding: '10px 16px',
        fontSize: 13,
        color: 'var(--text-secondary)',
        borderBottom: '1px solid var(--border)',
        background: 'var(--white)',
      }}>
        公开 0 &nbsp;&nbsp; 私密 0 &nbsp;&nbsp; 合集 0
      </div>

      {/* 空状态 */}
      <div className="profile-empty-notes">
        <svg className="profile-empty-illus" viewBox="0 0 120 110">
          <rect x="25" y="10" width="70" height="55" rx="8" fill="#f0f0f0" stroke="#ddd" strokeWidth="1"/>
          <rect x="32" y="17" width="26" height="30" rx="3" fill="#e8e8e8" />
          <rect x="62" y="19" width="27" height="28" rx="3" fill="#e8e8e8" />
          <rect x="35" y="75" width="50" height="8" rx="4" fill="#eee" />
          <rect x="45" y="90" width="30" height="6" rx="3" fill="#f5f5f5" />
          <polyline points="50,48 54,52 62,42" fill="none" stroke="#ccc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <div className="profile-empty-text">是时候发笔记了</div>
        <button
          className="profile-empty-btn"
          onClick={() => navigate('/publish')}
        >
          去发布
        </button>
      </div>
    </div>
  )
}

// 用户头像占位符
function UserPlaceholder() {
  return (
    <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#bbb" strokeWidth="1.2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}
