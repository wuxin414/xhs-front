import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchNotes, searchUsers, getImageUrl } from '../api'
import type { Note, User } from '../types'

const HeartIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
)

// 热门搜索关键词
const hotKeywords = ['穿搭', '美食', '旅行', '护肤', '健身', '摄影', '读书', '家居']

// 搜索历史（localStorage）
const HISTORY_KEY = 'search_history'
const MAX_HISTORY = 10

function getHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch {
    return []
  }
}

function addHistory(keyword: string) {
  const list = getHistory().filter((k) => k !== keyword)
  list.unshift(keyword)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)))
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY)
}

type SearchTab = 'notes' | 'users'

export default function Search() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [keyword, setKeyword] = useState('')
  const [searchTab, setSearchTab] = useState<SearchTab>('notes')
  // 笔记结果
  const [results, setResults] = useState<Note[]>([])
  const [total, setTotal] = useState(0)
  // 用户结果
  const [userResults, setUserResults] = useState<User[]>([])
  const [userTotal, setUserTotal] = useState(0)
  // 通用状态
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [searched, setSearched] = useState(false)
  const [history, setHistory] = useState<string[]>(getHistory())
  const [showHistory, setShowHistory] = useState(true)
  const loadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // 执行搜索
  const doSearch = useCallback(async (kw: string, p: number = 1) => {
    if (!kw.trim()) return

    if (p === 1) setLoading(true)
    else setLoadingMore(true)

    try {
      if (searchTab === 'notes') {
        const res = await searchNotes(kw.trim(), p, 10)
        const { total: t, list } = res.data.data
        setTotal(t)
        if (p === 1) {
          setResults(list)
        } else {
          setResults((prev) => [...prev, ...list])
        }
        setHasMore(p * 10 < t)
      } else {
        const res = await searchUsers(kw.trim(), p, 10)
        const { total: t, list } = res.data.data
        setUserTotal(t)
        if (p === 1) {
          setUserResults(list)
        } else {
          setUserResults((prev) => [...prev, ...list])
        }
        setHasMore(p * 10 < t)
      }
      setSearched(true)
      setShowHistory(false)
      if (p === 1) {
        addHistory(kw.trim())
        setHistory(getHistory())
      }
    } catch {
      // 静默
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [searchTab])

  // 切换 Tab 时重新搜索
  useEffect(() => {
    if (searched && keyword.trim()) {
      setPage(1)
      setLoadingMore(false)
      doSearch(keyword.trim(), 1)
    }
  }, [searchTab])

  // 无限滚动
  useEffect(() => {
    if (!searched || !hasMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          const nextPage = page + 1
          setPage(nextPage)
          doSearch(keyword, nextPage)
        }
      },
      { threshold: 0.1 }
    )
    const el = loadRef.current
    if (el) observer.observe(el)
    return () => {
      if (el) observer.unobserve(el)
    }
  }, [hasMore, loadingMore, page, searched, keyword, doSearch])

  // 提交搜索
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    doSearch(keyword, 1)
  }

  // 点击热门关键词
  const handleHotClick = (kw: string) => {
    setKeyword(kw)
    setPage(1)
    doSearch(kw, 1)
  }

  // 点击历史
  const handleHistoryClick = (kw: string) => {
    setKeyword(kw)
    setPage(1)
    doSearch(kw, 1)
  }

  // 清除搜索
  const handleClear = () => {
    setKeyword('')
    setResults([])
    setUserResults([])
    setSearched(false)
    setShowHistory(true)
    setTotal(0)
    setUserTotal(0)
    inputRef.current?.focus()
  }

  // 切换搜索 Tab
  const handleTabChange = (tab: SearchTab) => {
    if (tab === searchTab) return
    setSearchTab(tab)
  }

  // 解析图片列表
  const getImages = (images: string): string[] => {
    if (!images) return []
    return images.split(',').filter(Boolean)
  }

  // 判断是否是自己的用户
  const isSelf = (userId: number) => {
    try {
      const me = JSON.parse(localStorage.getItem('user') || '{}')
      return me.id === userId
    } catch {
      return false
    }
  }

  return (
    <div style={{ background: 'var(--white)', minHeight: '100vh' }}>
      {/* 顶部搜索栏 */}
      <div style={{
        position: 'sticky',
        top: 'var(--nav-height)',
        zIndex: 10,
        background: 'var(--white)',
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        <div
          onClick={() => navigate(-1)}
          style={{
            width: 34, height: 34,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', flexShrink: 0,
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--text)" strokeWidth="2.5">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>

        <form onSubmit={handleSubmit} style={{ flex: 1, position: 'relative' }}>
          <input
            ref={inputRef}
            type="text"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value)
              if (!e.target.value && searched) {
                setSearched(false)
                setShowHistory(true)
              }
            }}
            placeholder="搜索小红书"
            style={{
              width: '100%',
              height: 34,
              padding: '0 36px 0 14px',
              border: 'none',
              borderRadius: 17,
              background: 'var(--body-bg)',
              fontSize: 14,
              color: 'var(--text)',
              outline: 'none',
            }}
          />
          {keyword && (
            <div
              onClick={handleClear}
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 20, height: 20,
                borderRadius: '50%',
                background: 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" strokeWidth="3">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </div>
          )}
        </form>

        <span
          onClick={() => keyword.trim() && doSearch(keyword.trim(), 1)}
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: keyword.trim() ? 'var(--primary)' : 'var(--text-secondary)',
            cursor: keyword.trim() ? 'pointer' : 'default',
            flexShrink: 0,
          }}
        >
          搜索
        </span>
      </div>

      {/* 搜索结果时显示笔记/用户 Tab */}
      {searched && (
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          background: 'var(--white)',
        }}>
          <div
            onClick={() => handleTabChange('notes')}
            style={{
              flex: 1,
              textAlign: 'center',
              padding: '10px 0',
              fontSize: 14,
              fontWeight: searchTab === 'notes' ? 600 : 400,
              color: searchTab === 'notes' ? 'var(--text)' : 'var(--text-secondary)',
              cursor: 'pointer',
              borderBottom: searchTab === 'notes' ? '2px solid var(--text)' : '2px solid transparent',
              transition: 'all 0.15s',
            }}
          >
            笔记 {total > 0 && <span style={{ color: 'var(--primary)', fontWeight: 500 }}>({total})</span>}
          </div>
          <div
            onClick={() => handleTabChange('users')}
            style={{
              flex: 1,
              textAlign: 'center',
              padding: '10px 0',
              fontSize: 14,
              fontWeight: searchTab === 'users' ? 600 : 400,
              color: searchTab === 'users' ? 'var(--text)' : 'var(--text-secondary)',
              cursor: 'pointer',
              borderBottom: searchTab === 'users' ? '2px solid var(--text)' : '2px solid transparent',
              transition: 'all 0.15s',
            }}
          >
            用户 {userTotal > 0 && <span style={{ color: 'var(--primary)', fontWeight: 500 }}>({userTotal})</span>}
          </div>
        </div>
      )}

      {/* 搜索前：显示热门和历史 */}
      {!searched && showHistory && (
        <div style={{ padding: '0 16px' }}>
          {/* 搜索历史 */}
          {history.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                marginBottom: 14,
              }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>搜索历史</span>
                <span
                  onClick={() => { clearHistory(); setHistory([]) }}
                  style={{ fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" style={{ verticalAlign: -2, marginRight: 2 }}>
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                  </svg>
                  清除
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {history.map((kw, i) => (
                  <span
                    key={i}
                    onClick={() => handleHistoryClick(kw)}
                    style={{
                      padding: '6px 16px',
                      background: 'var(--border)',
                      borderRadius: 16,
                      fontSize: 13,
                      color: 'var(--text-light)',
                      cursor: 'pointer',
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 热门搜索 */}
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 14 }}>
              热门搜索
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {hotKeywords.map((kw, i) => (
                <span
                  key={i}
                  onClick={() => handleHotClick(kw)}
                  style={{
                    padding: '6px 16px',
                    background: 'var(--border)',
                    borderRadius: 16,
                    fontSize: 13,
                    color: i < 3 ? 'var(--primary)' : 'var(--text-light)',
                    fontWeight: i < 3 ? 600 : 400,
                    cursor: 'pointer',
                  }}
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 加载中 */}
      {loading && (
        <div className="loading-spinner" style={{ paddingTop: 60 }}>
          <div className="spinner" />
        </div>
      )}

      {/* ===== 笔记搜索结果 ===== */}
      {searched && searchTab === 'notes' && !loading && results.length === 0 && (
        <div className="empty-state" style={{ paddingTop: 60 }}>
          <svg viewBox="0 0 120 100" width="80" height="80">
            <circle cx="60" cy="40" r="25" fill="#f0f0f0" />
            <circle cx="45" cy="35" r="4" fill="#e0e0e0" />
            <circle cx="70" cy="35" r="4" fill="#e0e0e0" />
            <path d="M45 50 Q60 60 75 50" fill="none" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
            <line x1="60" y1="72" x2="60" y2="82" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
            <line x1="52" y1="88" x2="68" y2="88" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <p style={{ marginTop: 8 }}>暂无相关笔记</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>换个关键词试试吧</p>
        </div>
      )}

      {searched && searchTab === 'notes' && results.length > 0 && (
        <div style={{ padding: '0 2px 6px' }}>
          {/* 瀑布流 */}
          <div style={masonryGrid}>
            {results.map((note) => {
              const images = getImages(note.images)
              const aspectRatio = images.length > 0
                ? (note.id % 3 === 0 ? '140%' : note.id % 3 === 1 ? '125%' : '150%')
                : '130%'

              return (
                <div
                  key={note.id}
                  className="note-card"
                  onClick={() => navigate(`/note/${note.id}`)}
                >
                  <div className="note-card-img-wrap" style={{ paddingTop: aspectRatio }}>
                    {images.length > 0 ? (
                      <>
                        <img
                          src={getImageUrl(images[0])}
                          alt={note.title}
                          style={{
                            position: 'absolute', top: 0, left: 0,
                            width: '100%', height: '100%', objectFit: 'cover',
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none'
                          }}
                        />
                        {images.length > 1 && (
                          <span style={{
                            position: 'absolute', top: 8, right: 8,
                            color: '#fff', fontSize: 11,
                            display: 'flex', alignItems: 'center', gap: 3,
                            textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                          }}>
                            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                              <rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(0,0,0,0.35)" />
                              <rect x="6" y="6" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)" />
                              <rect x="12" y="12" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)" />
                            </svg>
                          </span>
                        )}
                        <div className="note-card-title-overlay">
                          {note.title}
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{
                          position: 'absolute', top: 0, left: 0,
                          width: '100%', height: '100%',
                          background: `linear-gradient(${[
                            '#ffecd2,#fcb69f', '#a1c4fd,#c2e9fb',
                            '#d299c2,#fef9d7', '#89f7fe,#66a6ff',
                          ][note.id % 4]})`,
                        }} />
                        <div className="note-card-title-overlay">
                          {note.title || '(无标题)'}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="note-card-info">
                    <div className="note-card-user">
                      <div className="note-card-avatar-xs">
                        {(note.nickname || '?')[0]}
                      </div>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {note.nickname || `用户${note.userId}`}
                      </span>
                    </div>
                    <div className="note-card-likes">
                      <HeartIcon />
                      <span>{note.likeCount || 0}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 加载更多 */}
          <div ref={loadRef} style={{ paddingBottom: 12 }}>
            {loadingMore && (
              <div className="loading-spinner" style={{ padding: 16 }}>
                <div className="spinner" />
              </div>
            )}
            {!hasMore && results.length > 0 && (
              <div className="load-more">— 已经到底了 —</div>
            )}
          </div>
        </div>
      )}

      {/* ===== 用户搜索结果 ===== */}
      {searched && searchTab === 'users' && !loading && userResults.length === 0 && (
        <div className="empty-state" style={{ paddingTop: 60 }}>
          <svg viewBox="0 0 120 100" width="80" height="80">
            <circle cx="60" cy="40" r="25" fill="#f0f0f0" />
            <circle cx="45" cy="35" r="4" fill="#e0e0e0" />
            <circle cx="70" cy="35" r="4" fill="#e0e0e0" />
            <path d="M45 50 Q60 60 75 50" fill="none" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
            <line x1="60" y1="72" x2="60" y2="82" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
            <line x1="52" y1="88" x2="68" y2="88" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <p style={{ marginTop: 8 }}>暂无相关用户</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>换个关键词试试吧</p>
        </div>
      )}

      {searched && searchTab === 'users' && userResults.length > 0 && (
        <div>
          {userResults.map((user) => (
            <div
              key={user.id}
              onClick={() => {
                if (isSelf(user.id)) {
                  navigate('/profile')
                } else {
                  navigate(`/profile/${user.id}`)
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '14px 16px',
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
                fontSize: 20,
                fontWeight: 600,
                color: 'var(--text-secondary)',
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
                        const fb = parent.querySelector('.su-fallback') as HTMLElement
                        if (fb) fb.style.display = 'flex'
                      }
                    }}
                  />
                ) : null}
                <span
                  className="su-fallback"
                  style={{ display: user.avatar ? 'none' : 'flex' }}
                >
                  {user.nickname ? user.nickname[0].toUpperCase() : 'U'}
                </span>
              </div>

              {/* 用户信息 */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)', marginBottom: 2 }}>
                  {user.nickname}
                  {isSelf(user.id) && (
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginLeft: 6, fontWeight: 400 }}>
                      (我)
                    </span>
                  )}
                </div>
                <div style={{
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {user.bio || '这个人很懒，什么都没写'}
                </div>
              </div>

              {/* 箭头 */}
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="var(--text-secondary)" strokeWidth="2" style={{ flexShrink: 0 }}>
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          ))}

          {/* 加载更多 */}
          <div ref={loadRef} style={{ paddingBottom: 12 }}>
            {loadingMore && (
              <div className="loading-spinner" style={{ padding: 16 }}>
                <div className="spinner" />
              </div>
            )}
            {!hasMore && userResults.length > 0 && (
              <div className="load-more">— 已经到底了 —</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const masonryGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: 6,
}
