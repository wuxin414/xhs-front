import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getNoteList, getFollowingNotes, getImageUrl, toggleFavorite, getFavoriteStatus, toggleLike, getLikeStatus } from '../api'
import type { Note } from '../types'

// 点赞心形图标
const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill={filled ? 'var(--primary)' : 'none'} stroke={filled ? 'var(--primary)' : 'currentColor'} strokeWidth="2">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
)

// 收藏星形图标
const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill={filled ? '#f5a623' : 'none'} stroke={filled ? '#f5a623' : 'currentColor'} strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

export default function Home() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tab = searchParams.get('tab') || 'discover' // discover | following
  const [notes, setNotes] = useState<Note[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [favoritedIds, setFavoritedIds] = useState<Set<number>>(new Set())
  const [likedIds, setLikedIds] = useState<Set<number>>(new Set())
  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({})
  const loadRef = useRef<HTMLDivElement>(null)
  const isLoggedIn = !!localStorage.getItem('token')

  // 用 ref 保存最新状态，避免 IntersectionObserver 闭包陷阱
  const pageRef = useRef(page)
  const hasMoreRef = useRef(hasMore)
  const loadingMoreRef = useRef(loadingMore)
  const isFetchingRef = useRef(false)
  const tabRef = useRef(tab)

  useEffect(() => { pageRef.current = page }, [page])
  useEffect(() => { hasMoreRef.current = hasMore }, [hasMore])
  useEffect(() => { loadingMoreRef.current = loadingMore }, [loadingMore])
  useEffect(() => { tabRef.current = tab }, [tab])

  useEffect(() => {
    // 未登录点击"关注"标签时，跳转到登录页
    if (tab === 'following' && !isLoggedIn) {
      navigate('/login?from=' + encodeURIComponent('/?tab=following'), { replace: true })
      return
    }
    // tab 切换时重置列表
    setNotes([])
    setPage(1)
    setHasMore(true)
    setLoading(true)
    setLoadingMore(false)
    fetchNotes(1)
  }, [tab])

  const fetchNotes = useCallback(async (p: number) => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    try {
      const isFollowing = tabRef.current === 'following'
      const res = isFollowing ? await getFollowingNotes(p, 10) : await getNoteList(p, 10)
      const { total: t, list } = res.data.data
      setTotal(t)
      if (p === 1) {
        setNotes(list)
        // 首屏加载时批量查询收藏状态和点赞状态
        if (isLoggedIn && list.length > 0) {
          const ids = list.map((n: Note) => n.id)
          loadFavoriteStatuses(ids)
          loadLikeStatuses(ids)
        }
      } else {
        setNotes((prev) => [...prev, ...list])
      }
      setHasMore(p * 10 < t)
    } catch {
      // 静默
    } finally {
      setLoading(false)
      setLoadingMore(false)
      isFetchingRef.current = false
    }
  }, [isLoggedIn])

  // 批量查询收藏状态（增量合并，避免全量替换导致状态丢失）
  const loadFavoriteStatuses = async (noteIds: number[]) => {
    try {
      const results = await Promise.allSettled(
        noteIds.map(id => getFavoriteStatus(id))
      )
      const additions: number[] = []
      const removals: number[] = []
      results.forEach((result, idx) => {
        const id = noteIds[idx]
        if (result.status === 'fulfilled' && result.value.data?.data?.favorited) {
          additions.push(id)
        } else {
          removals.push(id)
        }
      })
      setFavoritedIds(prev => {
        const next = new Set(prev)
        additions.forEach(id => next.add(id))
        removals.forEach(id => next.delete(id))
        return next
      })
    } catch {
      // 静默
    }
  }

  // 批量查询点赞状态（增量合并，避免全量替换导致状态丢失）
  const loadLikeStatuses = async (noteIds: number[]) => {
    try {
      const results = await Promise.allSettled(
        noteIds.map(id => getLikeStatus(id))
      )
      const additions: number[] = []
      const removals: number[] = []
      results.forEach((result, idx) => {
        const id = noteIds[idx]
        if (result.status === 'fulfilled' && result.value.data?.data?.liked) {
          additions.push(id)
        } else {
          removals.push(id)
        }
      })
      setLikedIds(prev => {
        const next = new Set(prev)
        additions.forEach(id => next.add(id))
        removals.forEach(id => next.delete(id))
        return next
      })
    } catch {
      // 静默
    }
  }

  // 点击点赞
  const handleToggleLike = async (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation()
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    try {
      const res = await toggleLike(noteId)
      const liked = res.data.data.liked
      setLikedIds(prev => {
        const next = new Set(prev)
        if (liked) {
          next.add(noteId)
        } else {
          next.delete(noteId)
        }
        return next
      })
      setLikeCounts(prev => ({
        ...prev,
        [noteId]: (prev[noteId] || (notes.find(n => n.id === noteId)?.likeCount || 0)) + (liked ? 1 : -1),
      }))
    } catch {
      // 静默
    }
  }

  // 点击收藏
  const handleToggleFavorite = async (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation()
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    try {
      const res = await toggleFavorite(noteId)
      const favorited = res.data.data.favorited
      setFavoritedIds(prev => {
        const next = new Set(prev)
        if (favorited) {
          next.add(noteId)
        } else {
          next.delete(noteId)
        }
        return next
      })
    } catch {
      // 静默
    }
  }

  // 无限滚动 - 使用 scroll 事件 + IntersectionObserver 双重保障
  const loadMore = useCallback(() => {
    if (!hasMoreRef.current || loadingMoreRef.current || isFetchingRef.current) return
    setLoadingMore(true)
    const nextPage = pageRef.current + 1
    setPage(nextPage)
    fetchNotes(nextPage)
  }, [fetchNotes])

  // IntersectionObserver 监听底部元素
  useEffect(() => {
    const el = loadRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore()
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    )

    observer.observe(el)
    return () => {
      observer.unobserve(el)
      observer.disconnect()
    }
  }, [loadMore, loading]) // loading 变化时重建 observer，确保元素挂载后能正确监听

  // scroll 事件作为兜底：当底部元素已在视口内时，滚动也能触发加载
  useEffect(() => {
    const handleScroll = () => {
      const el = loadRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.top <= window.innerHeight + 100) {
        loadMore()
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    // 初始检查：如果首次加载内容不够一屏，自动触发
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [loadMore, notes.length])

  // 格式化时间
  const formatTime = (timeStr: string) => {
    const date = new Date(timeStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / 86400000)
    if (days === 0) {
      const hours = Math.floor(diff / 3600000)
      return hours <= 1 ? '' : `${hours}h`
    }
    if (days < 30) return `${days}d`
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }

  // 解析图片列表
  const getImages = (images: string): string[] => {
    if (!images) return []
    return images.split(',').filter(Boolean)
  }

  if (loading) {
    return (
      <div className="loading-spinner" style={{ paddingTop: 60 }}>
        <div className="spinner" />
      </div>
    )
  }

  if (notes.length === 0) {
    return (
      <div className="empty-state" style={{ paddingTop: 80 }}>
        <svg viewBox="0 0 120 100">
          <rect x="20" y="15" width="80" height="65" rx="8" fill="#f0f0f0" />
          <rect x="25" y="20" width="35" height="40" rx="4" fill="#e8e8e8" />
          <rect x="63" y="22" width="32" height="38" rx="4" fill="#e8e8e8" />
          <circle cx="42" cy="92" r="3" fill="#ddd" />
          <circle cx="52" cy="92" r="3" fill="#ddd" />
          <circle cx="62" cy="92" r="3" fill="#ddd" />
          <circle cx="72" cy="92" r="3" fill="#ddd" />
          <circle cx="82" cy="92" r="3" fill="#ddd" />
        </svg>
        <p>{tab === 'following' ? '还没有关注笔记，关注你喜欢的创作者吧' : '还没有笔记，快来发布第一篇吧！'}</p>
      </div>
    )
  }

  return (
    <div style={{ padding: '50px 2px 6px', background: 'var(--white)' }}>
      {/* 瀑布流 */}
      <div style={masonryGrid}>
        {notes.map((note) => {
          const images = getImages(note.images)
          // 根据图片数量决定高度比例，模拟真实瀑布流
          const aspectRatio = images.length > 0
            ? (note.id % 3 === 0 ? '140%' : note.id % 3 === 1 ? '125%' : '150%')
            : '130%'

          return (
            <div
              key={note.id}
              className="note-card"
              onClick={() => navigate(`/note/${note.id}`)}
            >
              {/* 封面图区域 */}
              <div className="note-card-img-wrap" style={{ paddingTop: aspectRatio }}>
                {images.length > 0 ? (
                  <>
                    <img
                      src={getImageUrl(images[0])}
                      alt={note.title}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none'
                      }}
                    />
                    {/* 多图标记 */}
                    {images.length > 1 && (
                      <span style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        color: '#fff',
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                        textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                      }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" opacity="0"/>
                          <rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(0,0,0,0.35)" />
                          <rect x="6" y="6" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                          <rect x="12" y="12" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                        </svg>
                      </span>
                    )}
                    {/* 标题覆盖在图片底部 */}
                    <div className="note-card-title-overlay">
                      {note.title}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      background: `linear-gradient(${[
                        '#ffecd2,#fcb69f',
                        '#a1c4fd,#c2e9fb',
                        '#d299c2,#fef9d7',
                        '#89f7fe,#66a6ff',
                      ][note.id % 4]})`,
                      }} />
                    <div className="note-card-title-overlay">
                      {note.title || '(无标题)'}
                    </div>
                  </>
                )}
              </div>

              {/* 底部信息：用户名 + 点赞 + 收藏 */}
              <div className="note-card-info">
                <div className="note-card-user">
                  {note.avatar ? (
                    <img
                      src={getImageUrl(note.avatar)}
                      className="note-card-avatar-xs"
                      style={{ objectFit: 'cover' }}
                      alt=""
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  ) : (
                    <div className="note-card-avatar-xs">
                      {(note.nickname || '?')[0]}
                    </div>
                  )}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {note.nickname || `用户${note.userId}`}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    className="note-card-likes"
                    style={{ gap: 2, cursor: 'pointer' }}
                    onClick={(e) => handleToggleLike(e, note.id)}
                  >
                    <HeartIcon filled={likedIds.has(note.id)} />
                    <span>{likeCounts[note.id] ?? note.likeCount ?? 0}</span>
                  </div>
                  <div
                    className="note-card-likes"
                    style={{ gap: 2, cursor: 'pointer' }}
                    onClick={(e) => handleToggleFavorite(e, note.id)}
                  >
                    <StarIcon filled={favoritedIds.has(note.id)} />
                  </div>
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
        {!hasMore && notes.length > 0 && (
          <div className="load-more">— 已经到底了 —</div>
        )}
      </div>
    </div>
  )
}

// 瀑布流网格样式
const masonryGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: 6,
}
