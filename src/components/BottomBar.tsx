import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { getSessions, getNotificationUnread } from '../api'

// ========== 图标组件（统一风格：激活时填充实色，非激活时描边） ==========
const HomeIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

const ShopIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" width="22" height="22">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)

const MsgIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
)

const UserIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

// ========== 底部导航栏 ==========
export default function BottomBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const path = location.pathname

  const token = localStorage.getItem('token')
  const [unreadCount, setUnreadCount] = useState(0)

  // 获取未读消息总数（私信未读 + 通知未读）
  const fetchUnreadCount = useCallback(() => {
    if (!token) return
    Promise.all([
      getSessions().then(res => {
        const sessions = res.data.data || []
        return sessions.reduce((sum, s) => sum + (s.unreadCount || 0), 0)
      }),
      getNotificationUnread().then(res => {
        return res.data.data?.totalCount || 0
      }).catch(() => 0),
    ]).then(([msgUnread, notifyUnread]) => {
      setUnreadCount(msgUnread + notifyUnread)
    }).catch(() => {})
  }, [token])

  useEffect(() => {
    fetchUnreadCount()
  }, [fetchUnreadCount])

  // 监听自定义事件，当其他组件（如 ChatDetail）标记已读后刷新红点状态
  useEffect(() => {
    const handleRefresh = () => fetchUnreadCount()
    window.addEventListener('refresh-unread', handleRefresh)
    return () => window.removeEventListener('refresh-unread', handleRefresh)
  }, [fetchUnreadCount])

  const tabs = [
    { path: '/', label: '首页', Icon: HomeIcon },
    { path: '/market', label: '市集', Icon: ShopIcon },
    { path: '/publish', label: '', isPublish: true },
    { path: '/messages', label: '消息', Icon: MsgIcon, badge: unreadCount },
    { path: '/profile', label: '我', Icon: UserIcon },
  ]

  return (
    <div className="bottom-bar">
      {tabs.map((tab) => {
        if (tab.isPublish) {
          return (
            <div
              key="publish"
              className="bottom-bar-publish"
              onClick={() => navigate('/publish')}
            >
              <PlusIcon />
            </div>
          )
        }

        const isActive =
          tab.path === '/'
            ? path === '/'
            : tab.path === '/profile'
              ? path === '/profile'  // 只有精确匹配自己的主页才高亮"我"
              : path.startsWith(tab.path)

        const Icon = tab.Icon!

        return (
          <div
            key={tab.path}
            className={`bottom-bar-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <Icon active={isActive} />
              {(tab.badge !== undefined && tab.badge > 0) && (
                <span className="bottom-bar-badge">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </div>
            <span>{tab.label}</span>
          </div>
        )
      })}
    </div>
  )
}
