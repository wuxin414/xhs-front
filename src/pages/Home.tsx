import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNoteList, getImageUrl } from '../api'
import type { Note } from '../types'

// 点赞心形图标
const HeartIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
)

export default function Home() {
  const navigate = useNavigate()
  const [notes, setNotes] = useState<Note[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const loadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchNotes(1)
  }, [])

  const fetchNotes = async (p: number) => {
    try {
      const res = await getNoteList(p, 10)
      const { total: t, list } = res.data.data
      setTotal(t)
      if (p === 1) {
        setNotes(list)
      } else {
        setNotes((prev) => [...prev, ...list])
      }
      setHasMore(p * 10 < t)
    } catch {
      // 静默
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  // 无限滚动
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          setLoadingMore(true)
          const nextPage = page + 1
          setPage(nextPage)
          fetchNotes(nextPage)
        }
      },
      { threshold: 0.1 }
    )

    const el = loadRef.current
    if (el) observer.observe(el)
    return () => {
      if (el) observer.unobserve(el)
    }
  }, [hasMore, loadingMore, page])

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
        <p>还没有笔记，快来发布第一篇吧！</p>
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

              {/* 底部信息：用户名 + 点赞 */}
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
