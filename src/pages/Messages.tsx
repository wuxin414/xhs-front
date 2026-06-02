import { useState } from 'react'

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

// 活动消息图标
const ActivityIcon = () => (
  <div style={{
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    background: '#e8f3ff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }}>
    <svg viewBox="0 0 24 24" width="22" height="22" fill="#1890ff" stroke="none">
      <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" opacity="0"/>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="#1890ff" />
      <text x="12" y="17" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="600">活</text>
    </svg>
  </div>
)

// 模拟数据
const notifications = [
  {
    id: 1,
    username: '活动消息',
    preview: '来杭州甜番站划船逛水市，尝点甜头！',
    time: '2025-10-07',
    unread: true,
    isActivity: true,
  },
  {
    id: 2,
    username: 'ZS1236',
    preview: '我们已相互关注，开始聊天吧 🐱',
    time: '2025-08-14',
    unread: false,
    isActivity: false,
  },
  {
    id: 3,
    username: '葉',
    preview: '[链接]冒险者@葉请求与你同行！',
    time: '2025-07-18',
    unread: false,
    isActivity: false,
  },
]

const recommendUsers = [
  { name: '1.', desc: '1个共同好友' },
  { name: '彼岸之声', desc: '1个共同好友' },
  { name: '佐罗', desc: '你可能认识' },
  { name: '小C有点平', desc: '你常看的人' },
  { name: '煜漫社', desc: '你常看的人' },
  { name: '李佳琦Austin', desc: '', verified: true },
]

const colors = [
  ['#ffecd2', '#fcb69f'],
  ['#a1c4fd', '#c2e9fb'],
  ['#d299c2', '#fef9d7'],
  ['#89f7fe', '#66a6ff'],
  ['#fbc2eb', '#a6c1ee'],
  ['#84fab0', '#8fd3f4'],
]

export default function Messages() {
  const [showRecs, setShowRecs] = useState(true)

  return (
    <div style={{ background: 'var(--body-bg)', minHeight: '100%' }}>
      {/* ===== 消息分类 ===== */}
      <div className="msg-category-grid">
        <div className="msg-category-item">
          <div className="msg-category-icon" style={{ background: '#fff0f0' }}>
            <LikeHeartIcon />
          </div>
          <span className="msg-category-label">赞和收藏</span>
        </div>

        <div className="msg-category-item">
          <div className="msg-category-icon" style={{ background: '#e8f3ff' }}>
            <FollowUserIcon />
          </div>
          <span className="msg-category-label">新增关注</span>
        </div>

        <div className="msg-category-item">
          <div className="msg-category-icon" style={{ background: '#f0ffe5' }}>
            <CommentIcon />
          </div>
          <span className="msg-category-label">评论和@</span>
        </div>
      </div>

      {/* ===== 通知列表 ===== */}
      <div className="msg-list">
        {notifications.map((item) => (
          <div key={item.id} className="msg-list-item">
            <div className="msg-avatar" style={{
              background: item.isActivity ? undefined : undefined,
              color: item.isActivity ? undefined : undefined,
              padding: 0,
            }}>
              {item.isActivity ? (
                <ActivityIcon />
              ) : (
                (item.username)[0]
              )}
            </div>
            <div className="msg-body">
              <div className="msg-user-row">
                <span className="msg-username">{item.username}</span>
                <span className="msg-time">{item.time}</span>
              </div>
              <div className="msg-preview">{item.preview}</div>
            </div>
            {item.unread && <div className="msg-unread-dot" />}
          </div>
        ))}
      </div>

      {/* ===== 推荐关注 ===== */}
      {showRecs && (
        <>
          <div className="msg-section-header">
            <span>你可能感兴趣的人 ⓘ</span>
            <span className="msg-close-link" onClick={() => setShowRecs(false)}>关闭</span>
          </div>

          <div style={{ background: 'var(--white)', paddingBottom: 80 }}>
            {recommendUsers.map((user, i) => (
              <div key={i} className="recommend-item">
                <div className="msg-avatar" style={{
                  background: `linear-gradient(${colors[i % colors.length].join(',')})`,
                }}>
                  {(user.name)[0]}
                </div>
                <div className="recommend-info">
                  <div className="recommend-rank">
                    {user.name}
                    {user.verified && (
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="#1890ff" stroke="none" style={{ marginLeft: 2 }}>
                        <circle cx="12" cy="12" r="11" fill="#1890ff"/>
                        <polyline points="8,12 11,15 16,8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <div className="recommend-desc">{user.desc}</div>
                </div>
                <button className="follow-btn">关注</button>
                <span className="follow-dismiss">×</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
