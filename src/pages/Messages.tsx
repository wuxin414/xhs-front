import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSessions, getNotificationUnread, getImageUrl } from '../api'
import type { ChatSession, NotificationUnread } from '../types'
import Toast from '../components/Toast'
import NotificationList from './NotificationList'
import type { NotificationType } from '../types'

// 消息分类图标
const LikeHeartIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#ff4757" stroke="#ff4757" strokeWidth="0.5">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
)

const FollowUserIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#1890ff" strokeWidth="1.8">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="19" y1="8" x2="19" y2="14" />
    <line x1="22" y1="11" x2="16" y2="11" />
  </svg>
)

const CommentIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#52c41a" strokeWidth="1.8">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
)

// 聊天图标
const ChatIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#722ed1" strokeWidth="1.8">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
)

// 通知分类配置
const NOTIFY_CATEGORIES = [
  { type: 1 as NotificationType, label: '赞和收藏', iconBg: '#fff0f0', Icon: LikeHeartIcon },
  { type: 2 as NotificationType, label: '新增关注', iconBg: '#e8f3ff', Icon: FollowUserIcon },
  { type: 3 as NotificationType, label: '评论和@', iconBg: '#f0ffe5', Icon: CommentIcon },
]

export default function Messages() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')

  // 通知相关状态
  const [notifyUnread, setNotifyUnread] = useState<NotificationUnread>({
    likeCount: 0, followCount: 0, commentCount: 0, totalCount: 0,
  })
  // 当前打开的通知子页面（null = 消息首页）
  const [activeNotify, setActiveNotify] = useState<{ type: NotificationType; title: string } | null>(null)

  const token = localStorage.getItem('token')

  // 加载未读通知数量
  const loadNotifyUnread = () => {
    if (!token) return
    getNotificationUnread()
      .then(res => {
        if (res.data.data) {
          setNotifyUnread(res.data.data)
        }
      })
      .catch(() => {})
  }

  const loadSessions = () => {
    if (!token) return
    setLoading(true)
    getSessions()
      .then(res => {
        const list = res.data.data || []
        setSessions(list)
      })
      .catch(() => {
        setToast('加载失败')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadSessions()
    loadNotifyUnread()
  }, [token])

  // 监听刷新事件
  useEffect(() => {
    const handleRefresh = () => loadNotifyUnread()
    window.addEventListener('refresh-unread', handleRefresh)
    return () => window.removeEventListener('refresh-unread', handleRefresh)
  }, [token])

  // 获取指定类型的未读数
  const getUnreadCount = (type: NotificationType) => {
    switch (type) {
      case 1: return notifyUnread.likeCount
      case 2: return notifyUnread.followCount
      case 3: return notifyUnread.commentCount
    }
  }

  // 格式化时间
  const formatTime = (timeStr: string) => {
    if (!timeStr) return ''
    const date = new Date(timeStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / 86400000)
    if (days === 0) {
      const hours = Math.floor(diff / 3600000)
      if (hours === 0) {
        const minutes = Math.floor(diff / 60000)
        return minutes < 1 ? '刚刚' : `${minutes}分钟前`
      }
      return `${hours}小时前`
    }
    if (days === 1) return '昨天'
    if (days < 7) return `${days}天前`
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }

  // 如果打开了通知子页面
  if (activeNotify) {
    return (
      <NotificationList
        type={activeNotify.type}
        title={activeNotify.title}
        onBack={() => {
          setActiveNotify(null)
          loadNotifyUnread()
        }}
      />
    )
  }

  if (!token) {
    return (
      <div className="auth-page">
        {toast && <Toast message={toast} onClose={() => setToast('')} />}
        <div style={{ textAlign: 'center', paddingTop: 40 }}>
          <p style={{ fontSize: 16, color: 'var(--text)', marginBottom: 6 }}>登录后可查看消息</p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 32 }}>登录后与朋友互动聊天</p>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/login')}>登录 / 注册</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: 'var(--body-bg)', minHeight: '100%' }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* ===== 消息分类 ===== */}
      <div className="msg-category-grid">
        {NOTIFY_CATEGORIES.map(cat => {
          const unread = getUnreadCount(cat.type)
          const { Icon } = cat
          return (
            <div
              key={cat.type}
              className="msg-category-item"
              onClick={() => setActiveNotify({ type: cat.type, title: cat.label })}
            >
              <div className="msg-category-icon" style={{ background: cat.iconBg, position: 'relative' }}>
                <Icon />
                {unread > 0 && <span className="msg-category-dot" />}
              </div>
              <span className="msg-category-label">
                {cat.label}
                {unread > 0 && (
                  <span style={{
                    marginLeft: 4, fontSize: 11, fontWeight: 600,
                    color: 'var(--primary)', verticalAlign: 'middle',
                  }}>
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>

      {/* ===== 私信会话列表 ===== */}
      <div className="msg-section-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ChatIcon />
          私信
        </span>
      </div>

      <div className="msg-list" style={{ paddingBottom: 80 }}>
        {loading ? (
          <div className="loading-spinner" style={{ padding: 40 }}>
            <div className="spinner" />
          </div>
        ) : sessions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-secondary)', fontSize: 14 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
            <div>暂无聊天消息</div>
            <div style={{ fontSize: 12, marginTop: 6, color: 'var(--text-light)' }}>去浏览笔记，与其他用户互动吧</div>
          </div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.userId}
              className="msg-list-item"
              onClick={() => navigate(`/chat/${session.userId}`, { state: { nickname: session.nickname, avatar: session.avatar } })}
            >
              <div className="msg-avatar" style={{ overflow: 'hidden', padding: 0 }}>
                {session.avatar ? (
                  <img
                    src={getImageUrl(session.avatar)}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                      const parent = (e.target as HTMLImageElement).parentElement
                      if (parent) {
                        parent.style.display = 'flex'
                        parent.style.alignItems = 'center'
                        parent.style.justifyContent = 'center'
                        parent.style.fontSize = '15px'
                        parent.style.color = 'var(--text-secondary)'
                        parent.style.fontWeight = '600'
                        parent.style.background = 'var(--border)'
                        parent.textContent = session.nickname?.charAt(0)?.toUpperCase() || 'U'
                      }
                    }}
                  />
                ) : (
                  session.nickname?.charAt(0)?.toUpperCase() || 'U'
                )}
              </div>
              <div className="msg-body">
                <div className="msg-user-row">
                  <span className="msg-username">{session.nickname || `用户${session.userId}`}</span>
                  <span className="msg-time">{formatTime(session.lastTime)}</span>
                </div>
                <div className="msg-preview">{session.lastMessage || '(无消息)'}</div>
              </div>
              {session.unreadCount > 0 && (
                <div style={{
                  minWidth: 18, height: 18, borderRadius: 9,
                  background: 'var(--primary)', color: '#fff',
                  fontSize: 11, fontWeight: 600,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 5px',
                  flexShrink: 0,
                }}>
                  {session.unreadCount > 99 ? '99+' : session.unreadCount}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
