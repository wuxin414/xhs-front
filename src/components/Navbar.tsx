import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import type { User } from '../types'
import { getImageUrl } from '../api'

// 搜索图标
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="11" cy="11" r="7.5" />
    <line x1="17" y1="17" x2="21" y2="21" />
  </svg>
)

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [user, setUser] = useState<User | null>(null)

  // 首页才显示搜索栏和Tab，其他页面不显示
  const isHomePage = location.pathname === '/'
  // 从 URL 参数读取当前 tab，默认 discover
  const activeTab = searchParams.get('tab') || 'discover'

  useEffect(() => {
    const stored = localStorage.getItem('user')
    if (stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('user')
      }
    }
  }, [])

  useEffect(() => {
    const handleStorage = () => {
      const stored = localStorage.getItem('user')
      setUser(stored ? JSON.parse(stored) : null)
    }
    window.addEventListener('storage', handleStorage)

    // 同标签页内登录/登出时也会触发（如编辑资料、切换账号等）
    const handleUserChanged = () => {
      const stored = localStorage.getItem('user')
      setUser(stored ? JSON.parse(stored) : null)
    }
    window.addEventListener('userChanged', handleUserChanged)

    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('userChanged', handleUserChanged)
    }
  }, [])

  return (
    <>
      <nav className={`navbar ${!isHomePage ? 'navbar-simple' : ''}`}>
        {/* 首页：左侧菜单 + 搜索栏 + 右侧操作 */}
        {isHomePage && (
          <>
            <div
              style={{
                width: 34,
                height: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
              onClick={() => {}}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#333" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="15" y2="12" />
                <line x1="3" y1="18" x2="18" y2="18" />
              </svg>
            </div>

            <div className="navbar-search" onClick={() => navigate('/search')}>
              <SearchIcon />
              <span>搜索小红书</span>
            </div>

            <div className="navbar-actions">
              <div
                style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                onClick={() => navigate('/search')}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#333" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              {user ? (
                user.avatar ? (
                  <img
                    src={getImageUrl(user.avatar)}
                    alt={user.nickname}
                    onClick={() => navigate('/profile')}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                ) : (
                  <div
                    className="navbar-avatar-placeholder"
                    onClick={() => navigate('/profile')}
                    title={user.nickname}
                    style={{ background: '#ccc' }}
                  >
                    {user.nickname?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )
              ) : (
                <button
                  style={{
                    padding: '5px 14px',
                    borderRadius: 18,
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#fff',
                    background: 'var(--primary)',
                    whiteSpace: 'nowrap',
                  }}
                  onClick={() => navigate('/login')}
                >
                  登录
                </button>
              )}
            </div>
          </>
        )}

        {/* 其他页面：返回 + 标题 */}
        {!isHomePage && (
          <>
            <div
              style={{
                width: 36,
                height: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              onClick={() => navigate(-1)}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#333" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </div>
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>
              {location.pathname.startsWith('/note') ? '笔记详情'
                : location.pathname.startsWith('/search') ? '搜索'
                : location.pathname === '/login' ? '登录'
                  : location.pathname === '/register' ? '注册'
                    : location.pathname === '/publish' ? '发布笔记'
                    : location.pathname === '/profile' ? '个人中心'
                      : location.pathname === '/messages' ? '消息'
                        : location.pathname === '/market' ? '市集'
                          : ''
                }
            </span>
            <div style={{ width: 36 }} />
          </>
        )}
      </nav>

      {/* 首页 Tab 栏：关注 / 发现 */}
      {isHomePage && (
        <div
          className="tab-nav"
          style={{
            overflowX: 'auto',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            background: 'var(--bg)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', width: 'fit-content', margin: '0 auto' }}>
            <div
              className="tab-item"
              onClick={() => navigate('/?tab=following')}
              style={{
                flexShrink: 0,
                padding: '10px 16px',
                fontSize: '0.933rem',
                cursor: 'pointer',
                color: activeTab === 'following' ? 'var(--text)' : 'var(--text-secondary)',
                fontWeight: activeTab === 'following' ? 600 : 400,
                borderBottom: activeTab === 'following' ? '2px solid var(--primary)' : '2px solid transparent',
              }}
            >
              关注
            </div>
            <div
              className="tab-item"
              onClick={() => navigate('/?tab=discover')}
              style={{
                flexShrink: 0,
                padding: '10px 16px',
                fontSize: '0.933rem',
                cursor: 'pointer',
                color: activeTab === 'discover' ? 'var(--text)' : 'var(--text-secondary)',
                fontWeight: activeTab === 'discover' ? 600 : 400,
                borderBottom: activeTab === 'discover' ? '2px solid var(--primary)' : '2px solid transparent',
              }}
            >
              发现
            </div>
          </div>
        </div>
      )}
    </>
  )
}