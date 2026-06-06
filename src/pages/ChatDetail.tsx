import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { getChatMessages, sendMessage, markMessagesRead, getImageUrl } from '../api'
import type { MessageItem } from '../types'
import Toast from '../components/Toast'

// 返回箭头
const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="15 18 9 12 15 6" />
  </svg>
)

// 发送图标
const SendIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
)

export default function ChatDetail() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const partnerId = Number(userId)

  // 从路由state获取对方信息
  const partnerInfo = (location.state as { nickname?: string; avatar?: string | null }) || {}

  const [messages, setMessages] = useState<MessageItem[]>([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState('')

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const token = localStorage.getItem('token')

  // 获取当前用户
  const currentUser = (() => {
    try {
      const stored = localStorage.getItem('user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })()

  const currentUserId = currentUser?.id || 0

  const loadMessages = () => {
    if (!token || !partnerId) return
    getChatMessages(partnerId)
      .then(res => {
        const list = res.data.data || []
        setMessages(list)
      })
      .catch(() => setToast('加载消息失败'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!token) return
    setLoading(true)
    loadMessages()

    // 标记已读
    markMessagesRead(partnerId)
      .then(() => window.dispatchEvent(new CustomEvent('refresh-unread')))
      .catch(() => {})
  }, [partnerId, token])

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 定时轮询新消息（每5秒）
  useEffect(() => {
    if (!token || !partnerId) return
    const timer = setInterval(() => {
      getChatMessages(partnerId)
        .then(res => {
          const list = res.data.data || []
          setMessages(list)
          markMessagesRead(partnerId)
            .then(() => window.dispatchEvent(new CustomEvent('refresh-unread')))
            .catch(() => {})
        })
        .catch(() => {})
    }, 5000)
    return () => clearInterval(timer)
  }, [partnerId, token])

  const handleSend = async () => {
    if (!text.trim() || sending) return
    setSending(true)
    try {
      const res = await sendMessage({ receiverId: partnerId, content: text.trim() })
      const newMsg = res.data.data
      setMessages(prev => [...prev, newMsg])
      setText('')
    } catch {
      setToast('发送失败')
    } finally {
      setSending(false)
    }
  }

  const formatTime = (timeStr: string) => {
    if (!timeStr) return ''
    const date = new Date(timeStr)
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (timeStr: string) => {
    if (!timeStr) return ''
    const date = new Date(timeStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / 86400000)
    if (days === 0) return '今天'
    if (days === 1) return '昨天'
    return date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
  }

  // 按日期分组消息
  const groupedMessages = messages.reduce<{ date: string; messages: MessageItem[] }[]>((groups, msg) => {
    const dateLabel = formatDate(msg.createTimeRaw || msg.createTime)
    const last = groups[groups.length - 1]
    if (last && last.date === dateLabel) {
      last.messages.push(msg)
    } else {
      groups.push({ date: dateLabel, messages: [msg] })
    }
    return groups
  }, [])

  if (!token) {
    return (
      <div className="auth-page">
        {toast && <Toast message={toast} onClose={() => setToast('')} />}
        <div style={{ textAlign: 'center', paddingTop: 40 }}>
          <p style={{ fontSize: 16, color: 'var(--text)', marginBottom: 6 }}>请先登录</p>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/login')}>去登录</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--body-bg)' }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* 顶部栏 */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 12px', background: 'var(--white)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <div onClick={() => navigate(-1)} style={{ cursor: 'pointer', display: 'flex', padding: 4 }}>
          <BackIcon />
        </div>
        {partnerInfo.avatar ? (
          <img
            src={getImageUrl(partnerInfo.avatar)}
            alt=""
            style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        ) : (
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            background: 'var(--border)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)',
          }}>
            {partnerInfo.nickname?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        )}
        <span style={{ fontSize: 16, fontWeight: 600 }}>
          {partnerInfo.nickname || `用户${partnerId}`}
        </span>
      </div>

      {/* 消息列表 */}
      <div
        ref={listRef}
        style={{
          flex: 1, overflowY: 'auto',
          padding: '12px 14px',
          display: 'flex', flexDirection: 'column',
          gap: 4,
        }}
      >
        {loading ? (
          <div className="loading-spinner" style={{ padding: 60 }}>
            <div className="spinner" />
          </div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)', fontSize: 14 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
            <div>开始你们的第一次对话吧</div>
          </div>
        ) : (
          groupedMessages.map((group) => (
            <div key={group.date}>
              {/* 日期分隔 */}
              <div style={{ textAlign: 'center', margin: '10px 0' }}>
                <span style={{
                  fontSize: 12, color: 'var(--text-secondary)', background: 'var(--border)',
                  padding: '2px 10px', borderRadius: 10,
                }}>
                  {group.date}
                </span>
              </div>
              {group.messages.map((msg) => {
                const isMe = msg.senderId === currentUserId
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: 'flex',
                      flexDirection: isMe ? 'row-reverse' : 'row',
                      alignItems: 'flex-start',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    {/* 头像 */}
                    <div style={{
                      width: 34, height: 34, borderRadius: '50%',
                      flexShrink: 0, overflow: 'hidden',
                      background: 'var(--border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)',
                    }}>
                      {isMe ? (
                        currentUser?.avatar ? (
                          <img
                            src={getImageUrl(currentUser.avatar)}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                              const p = (e.target as HTMLImageElement).parentElement
                              if (p) { p.textContent = currentUser?.nickname?.charAt(0)?.toUpperCase() || 'U' }
                            }}
                          />
                        ) : (currentUser?.nickname?.charAt(0)?.toUpperCase() || 'U')
                      ) : (
                        partnerInfo.avatar ? (
                          <img
                            src={getImageUrl(partnerInfo.avatar)}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                              const p = (e.target as HTMLImageElement).parentElement
                              if (p) { p.textContent = partnerInfo.nickname?.charAt(0)?.toUpperCase() || 'U' }
                            }}
                          />
                        ) : (partnerInfo.nickname?.charAt(0)?.toUpperCase() || 'U')
                      )}
                    </div>

                    {/* 消息气泡 */}
                    <div style={{
                      maxWidth: '70%',
                      padding: '10px 14px',
                      borderRadius: isMe ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                      background: isMe ? 'var(--primary)' : 'var(--white)',
                      color: isMe ? '#fff' : 'var(--text)',
                      fontSize: 15,
                      lineHeight: 1.6,
                      wordBreak: 'break-word',
                      whiteSpace: 'pre-wrap',
                      boxShadow: isMe ? 'none' : '0 1px 2px rgba(0,0,0,0.06)',
                    }}>
                      {msg.content}
                    </div>

                    {/* 时间戳 */}
                    <div style={{
                      fontSize: 10, color: 'var(--text-secondary)',
                      alignSelf: 'flex-end',
                      flexShrink: 0,
                      marginBottom: 2,
                    }}>
                      {formatTime(msg.createTimeRaw || msg.createTime)}
                    </div>
                  </div>
                )
              })}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 底部输入框 */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 12px', background: 'var(--white)',
        borderTop: '1px solid var(--border)',
        paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
      }}>
        <input
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
          placeholder="输入消息..."
          style={{
            flex: 1,
            padding: '10px 16px',
            border: '1px solid var(--border)',
            borderRadius: 20,
            fontSize: 14,
            outline: 'none',
            background: 'var(--body-bg)',
            color: 'var(--text)',
          }}
        />
        <button
          onClick={handleSend}
          disabled={sending || !text.trim()}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            border: 'none',
            background: text.trim() ? 'var(--primary)' : 'var(--border)',
            color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: text.trim() ? 'pointer' : 'default',
            flexShrink: 0,
            transition: 'background 0.2s',
          }}
        >
          <SendIcon />
        </button>
      </div>
    </div>
  )
}
