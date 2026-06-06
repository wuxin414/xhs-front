import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { getFollowingList, getFollowerList, toggleFollow, getImageUrl } from '../api'
import type { FollowUser } from '../types'
import Toast from '../components/Toast'

export default function FollowList() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const type = searchParams.get('type') || 'following' // 'following' | 'followers'
  const isFollowing = type === 'following'
  // 从 state 中获取目标用户 id（查看他人主页时传入），没有则表示查看自己的
  const targetUserId = (location.state as { userId?: number })?.userId

  const [list, setList] = useState<FollowUser[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')

  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) {
      navigate('/login')
      return
    }
    loadList()
  }, [type, token])

  const loadList = async () => {
    setLoading(true)
    try {
      const res = isFollowing
        ? await getFollowingList(targetUserId)
        : await getFollowerList(targetUserId)
      setList(res.data.data || [])
    } catch {
      setToast('加载失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  // 关注/取消关注
  const handleToggleFollow = async (targetUserId: number, index: number) => {
    try {
      const res = await toggleFollow(targetUserId)
      const newFollowed = res.data.data.followed
      setList(prev => {
        const next = [...prev]
        next[index] = { ...next[index], followed: newFollowed }
        return next
      })
    } catch {
      setToast('操作失败')
    }
  }

  // 点击用户跳转到个人主页
  const handleUserClick = (userId: number) => {
    navigate(`/profile/${userId}`)
  }

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading-spinner" style={{ paddingTop: 60 }}>
          <div className="spinner" />
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* 顶部导航栏 */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'var(--white)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        height: 50,
        padding: '0 4px',
      }}>
        <div
          onClick={() => navigate(-1)}
          style={{
            width: 44,
            height: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span style={{ fontSize: 17, fontWeight: 600, color: 'var(--text)', flex: 1, textAlign: 'center', marginRight: 44 }}>
          {targetUserId ? (isFollowing ? 'TA的关注' : 'TA的粉丝') : (isFollowing ? '我的关注' : '我的粉丝')}
        </span>
      </div>

      {/* 列表内容 */}
      <div style={{ background: 'var(--white)', minHeight: 'calc(100vh - 50px)' }}>
        {list.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 100,
            color: 'var(--text-secondary)',
          }}>
            <svg viewBox="0 0 120 110" width="100" height="90" style={{ marginBottom: 16 }}>
              <circle cx="60" cy="40" r="24" fill="var(--border)" stroke="var(--border)" strokeWidth="1" />
              <path d="M30 85c0-16.5 13.5-30 30-30s30 13.5 30 30" fill="var(--border)" stroke="var(--border)" strokeWidth="1" />
            </svg>
            <div style={{ fontSize: 15, marginBottom: 4 }}>
              {isFollowing ? '还没有关注任何人' : '还没有粉丝'}
            </div>
            <div style={{ fontSize: 13 }}>
              {isFollowing ? '去发现感兴趣的人吧' : '发布笔记吸引更多关注吧'}
            </div>
          </div>
        ) : (
          list.map((user, index) => (
            <div
              key={user.id}
              onClick={() => handleUserClick(user.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                cursor: 'pointer',
              }}
            >
              {/* 头像 */}
              <div style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                overflow: 'hidden',
                flexShrink: 0,
                marginRight: 12,
                background: 'var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {user.avatar ? (
                  <img
                    src={getImageUrl(user.avatar)}
                    alt={user.nickname}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                      const parent = (e.target as HTMLImageElement).parentElement
                      if (parent) {
                        const fb = parent.querySelector('.fl-fallback') as HTMLElement
                        if (fb) fb.style.display = 'flex'
                      }
                    }}
                  />
                ) : null}
                <div
                  className="fl-fallback"
                  style={{
                    display: user.avatar ? 'none' : 'flex',
                    width: '100%',
                    height: '100%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {(user.nickname || 'U')[0].toUpperCase()}
                </div>
              </div>

              {/* 用户信息 */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)', marginBottom: 2 }}>
                  {user.nickname}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.bio || '这个人很懒，什么都没写'}
                </div>
              </div>

              {/* 关注按钮 + 私信按钮 */}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0, marginLeft: 12 }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/chat/${user.id}`, { state: { nickname: user.nickname, avatar: user.avatar } })
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 18,
                    border: '1px solid var(--border)',
                    background: 'var(--white)',
                    color: 'var(--text)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  私信
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleToggleFollow(user.id, index)
                  }}
                  style={{
                    padding: '6px 18px',
                    borderRadius: 18,
                    border: user.followed ? '1px solid var(--border)' : 'none',
                    background: user.followed ? 'var(--white)' : 'var(--primary)',
                    color: user.followed ? 'var(--text-secondary)' : '#fff',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user.followed ? (isFollowing ? '已关注' : '回关') : '关注'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
