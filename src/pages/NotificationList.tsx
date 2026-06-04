import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotificationList, markNotificationsRead, getImageUrl } from '../api'
import type { NotificationItem, NotificationType } from '../types'
import Toast from '../components/Toast'

interface Props {
  /** 通知分类: 1=赞和收藏, 2=新增关注, 3=评论和@ */
  type: NotificationType
  /** 标题 */
  title: string
  /** 返回回调 */
  onBack: () => void
}

export default function NotificationList({ type, title, onBack }: Props) {
  const navigate = useNavigate()
  const [list, setList] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')

  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return
    setLoading(true)
    getNotificationList(type)
      .then(res => {
        setList(res.data.data || [])
        // 标记为已读，完成后再刷新红点
        markNotificationsRead(type)
          .then(() => window.dispatchEvent(new CustomEvent('refresh-unread')))
          .catch(() => {})
      })
      .catch(() => setToast('加载失败'))
      .finally(() => setLoading(false))
  }, [type, token])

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

  // 点击通知跳转
  const handleClick = (item: NotificationItem) => {
    if (item.targetId) {
      // 跳转到笔记详情
      navigate(`/note/${item.targetId}`)
    } else if (item.type === 2) {
      // 新增关注 -> 跳转到对方个人页
      navigate(`/profile/${item.senderId}`)
    }
  }

  return (
    <div style={{ background: 'var(--body-bg)', minHeight: '100%' }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* 顶部导航 */}
      <div className="notification-nav">
        <button className="notification-back" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15,18 9,12 15,6" />
          </svg>
        </button>
        <span className="notification-title">{title}</span>
        <div style={{ width: 22 }} />
      </div>

      {/* 通知列表 */}
      <div className="notification-list">
        {loading ? (
          <div className="loading-spinner" style={{ padding: 40 }}>
            <div className="spinner" />
          </div>
        ) : list.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 16px', color: 'var(--text-secondary)', fontSize: 14 }}>
            <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.5 }}>🔔</div>
            <div>暂无{title}通知</div>
          </div>
        ) : (
          list.map(item => (
            <div
              key={item.id}
              className={`notification-item ${item.isRead === 0 ? 'notification-unread' : ''}`}
              onClick={() => handleClick(item)}
            >
              <div className="notification-avatar">
                {item.senderAvatar ? (
                  <img
                    src={getImageUrl(item.senderAvatar)}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                ) : (
                  item.senderNickname?.charAt(0)?.toUpperCase() || 'U'
                )}
              </div>
              <div className="notification-body">
                <div className="notification-content">
                  <span className="notification-name">{item.senderNickname}</span>
                  <span className="notification-text">{item.content}</span>
                </div>
                <span className="notification-time">{formatTime(item.createTime)}</span>
              </div>
              {item.isRead === 0 && <span className="notification-dot" />}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
