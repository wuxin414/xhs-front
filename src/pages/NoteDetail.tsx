import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  getNoteDetail,
  getCommentList,
  publishComment,
  deleteComment,
  toggleLike,
  getLikeStatus,
  getImageUrl,
  toggleFavorite,
  getFavoriteStatus,
  recordHistory,
  toggleFollow,
  getFollowStatus,
} from '../api'
import type { Note, Comment } from '../types'
import Toast from '../components/Toast'

export default function NoteDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const noteId = Number(id)

  const [note, setNote] = useState<Note | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [favorited, setFavorited] = useState(false)
  const [followed, setFollowed] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  // 评论输入
  const [commentText, setCommentText] = useState('')
  const [replyTo, setReplyTo] = useState<{ id: number; nickname: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isLoggedIn = !!localStorage.getItem('token')

  // 加载评论列表
  const loadComments = async () => {
    try {
      const commentRes = await getCommentList(noteId)
      setComments(commentRes.data.data)
    } catch {
      // 静默
    }
  }

  useEffect(() => {
    let cancelled = false

    const loadAll = async () => {
      try {
        // 加载笔记详情
        const noteRes = await getNoteDetail(noteId)
        if (cancelled) return
        const noteData = noteRes.data.data
        setNote(noteData)
        setLikeCount(noteData.likeCount || 0)

        // 加载关注状态
        if (noteData.userId && isLoggedIn) {
          getFollowStatus(noteData.userId)
            .then(res => { if (!cancelled) setFollowed(res.data.data.followed) })
            .catch(() => {})
        }

        // 加载点赞状态
        if (isLoggedIn) {
          getLikeStatus(noteId)
            .then(res => { if (!cancelled) setLiked(res.data.data.liked) })
            .catch(() => {})
        }

        // 加载收藏状态
        if (isLoggedIn) {
          getFavoriteStatus(noteId)
            .then(res => { if (!cancelled) setFavorited(res.data.data.favorited) })
            .catch(() => {})
        }
      } catch (err) {
        if (!cancelled) {
          console.error('加载笔记详情失败:', err)
          setError('加载失败，请检查网络或刷新重试')
        }
      }

      // 加载评论
      try {
        if (!cancelled) await loadComments()
      } catch {
        // 静默
      }

      if (!cancelled) setLoading(false)
    }

    setLoading(true)
    setError('')
    setNote(null)
    setComments([])
    loadAll()

    return () => { cancelled = true }
  }, [noteId, isLoggedIn])

  // 记录浏览历史（独立 effect，在 noteId 变化时触发，实时检查登录状态）
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return
    recordHistory(noteId).catch(() => {})
  }, [noteId])

  // 点赞/取消点赞
  const handleToggleLike = async () => {
    if (!isLoggedIn) {
      setToast('请先登录')
      setTimeout(() => navigate('/login'), 1000)
      return
    }
    try {
      const res = await toggleLike(noteId)
      const newLiked = res.data.data.liked
      setLiked(newLiked)
      setLikeCount((prev) => (newLiked ? prev + 1 : prev - 1))
    } catch {
      setToast('操作失败')
    }
  }

  // 收藏/取消收藏
  const handleToggleFavorite = async () => {
    if (!isLoggedIn) {
      setToast('请先登录')
      setTimeout(() => navigate('/login'), 1000)
      return
    }
    try {
      const res = await toggleFavorite(noteId)
      const newFavorited = res.data.data.favorited
      setFavorited(newFavorited)
      setToast(newFavorited ? '已收藏' : '已取消收藏')
    } catch {
      setToast('操作失败')
    }
  }

  // 关注/取消关注
  const handleToggleFollow = async () => {
    if (!isLoggedIn) {
      setToast('请先登录')
      setTimeout(() => navigate('/login'), 1000)
      return
    }
    if (!note?.userId) return
    try {
      const res = await toggleFollow(note.userId)
      const newFollowed = res.data.data.followed
      setFollowed(newFollowed)
      setToast(newFollowed ? '已关注' : '已取消关注')
    } catch {
      setToast('操作失败')
    }
  }

  // 发布评论 / 回复
  const handleSubmitComment = async () => {
    if (!isLoggedIn) {
      setToast('请先登录')
      setTimeout(() => navigate('/login'), 1000)
      return
    }
    if (!commentText.trim()) {
      setToast('请输入评论内容')
      return
    }

    setSubmitting(true)
    try {
      await publishComment({
        noteId,
        content: commentText.trim(),
        parentId: replyTo ? replyTo.id : 0,
      })
      setCommentText('')
      setReplyTo(null)
      setToast(replyTo ? '回复成功' : '评论成功')
      loadComments()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '评论失败'
      setToast(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // 删除评论
  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('确定删除这条评论吗？')) return
    try {
      await deleteComment(commentId)
      setToast('已删除')
      loadComments()
    } catch {
      setToast('删除失败')
    }
  }

  // 格式化时间
  const formatTime = (timeStr: string) => {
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
    if (days < 7) return `${days}天前`
    return date.toLocaleDateString('zh-CN')
  }

  // 解析图片
  const getImages = (images: string): string[] => {
    if (!images) return []
    return images.split(',').filter(Boolean)
  }

  // 当前用户
  const currentUser = (() => {
    try {
      const stored = localStorage.getItem('user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })()

  if (loading) {
    return (
      <div className="loading-spinner" style={{ paddingTop: 60 }}>
        <div className="spinner" />
      </div>
    )
  }

  if (!note) {
    return (
      <div className="empty-state" style={{ paddingTop: 80 }}>
        {error ? (
          <>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>{error}</p>
            <button
              className="btn btn-primary"
              onClick={() => { setError(''); setLoading(true); window.location.reload() }}
            >
              重新加载
            </button>
          </>
        ) : (
          <p>笔记不存在</p>
        )}
      </div>
    )
  }

  const images = getImages(note.images)

  return (
    <div style={{ background: 'var(--white)', minHeight: '100vh', paddingBottom: 80 }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* 图片轮播 */}
      {images.length > 0 && (
        <div
          style={{
            display: 'flex',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            WebkitOverflowScrolling: 'touch',
            gap: 0,
          }}
        >
          {images.map((img, idx) => (
            <div
              key={idx}
              style={{
                minWidth: '100%',
                scrollSnapAlign: 'start',
                background: '#f0f0f0',
              }}
            >
              <img
                src={getImageUrl(img)}
                alt={`${note.title} ${idx + 1}`}
                style={{
                  width: '100%',
                  maxHeight: '60vh',
                  objectFit: 'contain',
                }}
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect fill="%23f0f0f0" width="400" height="300"/><text x="200" y="150" text-anchor="middle" fill="%23999" font-size="16">图片加载失败</text></svg>'
                }}
              />
            </div>
          ))}
          {images.length > 1 && (
            <div
              style={{
                position: 'absolute',
                top: 60,
                right: 16,
                background: 'rgba(0,0,0,0.4)',
                color: '#fff',
                fontSize: 12,
                padding: '2px 8px',
                borderRadius: 10,
              }}
            >
              1 / {images.length}
            </div>
          )}
        </div>
      )}

      {/* 笔记内容 */}
      <div style={{ padding: '16px' }}>
        {/* 发布者信息 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <div
            onClick={() => note.userId && navigate(`/profile/${note.userId}`)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, cursor: note.userId ? 'pointer' : 'default' }}
          >
          {note.avatar ? (
            <img
              src={getImageUrl(note.avatar)}
              alt=""
              style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          ) : (
            <div className="navbar-avatar-placeholder" style={{ width: 36, height: 36, fontSize: 15 }}>
              {note.nickname?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          )}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              {note.nickname || '匿名用户'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {formatTime(note.createTime)}
            </div>
          </div>
          </div>
          {/* 关注按钮 + 发私信 - 不显示给自己 */}
          {isLoggedIn && currentUser && currentUser.id !== note.userId && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
              <button
                onClick={() => navigate(`/chat/${note.userId}`, { state: { nickname: note.nickname, avatar: note.avatar } })}
                style={{
                  padding: '5px 12px',
                  borderRadius: 16,
                  fontSize: 13,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--text)',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                私信
              </button>
              <button
                onClick={handleToggleFollow}
                className={followed ? 'follow-btn followed' : 'follow-btn'}
                style={{
                  padding: '5px 16px',
                  borderRadius: 16,
                  fontSize: 13,
                  cursor: 'pointer',
                  border: followed ? '1px solid var(--border)' : '1px solid var(--primary)',
                  background: followed ? 'transparent' : 'var(--primary)',
                  color: followed ? 'var(--text-secondary)' : '#fff',
                  whiteSpace: 'nowrap',
                }}
              >
                {followed ? '已关注' : '+ 关注'}
              </button>
            </div>
          )}
        </div>

        {/* 标题 */}
        <h2
          style={{
            fontSize: 18,
            fontWeight: 700,
            marginBottom: 12,
            lineHeight: 1.5,
          }}
        >
          {note.title}
        </h2>

        {/* 正文 */}
        {note.content && (
          <div
            style={{
              fontSize: 15,
              lineHeight: 1.8,
              color: 'var(--text)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {note.content}
          </div>
        )}

        {/* 点赞 + 收藏按钮 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginTop: 24,
            paddingTop: 16,
            borderTop: '1px solid var(--border)',
          }}
        >
          <button
            onClick={handleToggleLike}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'none',
              padding: '8px 16px',
              borderRadius: 20,
              border: liked ? '1px solid var(--primary)' : '1px solid var(--border)',
              color: liked ? 'var(--primary)' : 'var(--text-secondary)',
              fontSize: 14,
              transition: 'all 0.2s',
              cursor: 'pointer',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill={liked ? 'var(--primary)' : 'none'}
              stroke={liked ? 'var(--primary)' : 'currentColor'}
              strokeWidth="2"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <span>{liked ? '已点赞' : '点赞'}</span>
            <span style={{ fontWeight: 600 }}>{likeCount}</span>
          </button>

          <button
            onClick={handleToggleFavorite}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'none',
              padding: '8px 16px',
              borderRadius: 20,
              border: favorited ? '1px solid #f5a623' : '1px solid var(--border)',
              color: favorited ? '#f5a623' : 'var(--text-secondary)',
              fontSize: 14,
              transition: 'all 0.2s',
              cursor: 'pointer',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill={favorited ? '#f5a623' : 'none'}
              stroke={favorited ? '#f5a623' : 'currentColor'}
              strokeWidth="2"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span>{favorited ? '已收藏' : '收藏'}</span>
          </button>
        </div>
      </div>

      {/* 评论区 */}
      <div style={{ padding: '0 16px 16px', borderTop: '8px solid var(--bg)' }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, padding: '16px 0 8px' }}>
          评论 {comments.length > 0 && `(${comments.length})`}
        </h3>

        {comments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-secondary)', fontSize: 14 }}>
            暂无评论，来说点什么吧
          </div>
        ) : (
          <div>
            {comments.map((comment) => (
              <div key={comment.id} style={{ marginBottom: 16 }}>
                {/* 一级评论 */}
                <div style={{ display: 'flex', gap: 10 }}>
                  <img
                    src={getImageUrl(comment.avatar)}
                    alt=""
                    style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, cursor: comment.userId ? 'pointer' : 'default' }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    onClick={() => comment.userId && navigate(`/profile/${comment.userId}`)}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span
                        style={{ fontSize: 13, fontWeight: 600, cursor: comment.userId ? 'pointer' : 'default' }}
                        onClick={() => comment.userId && navigate(`/profile/${comment.userId}`)}
                      >
                        {comment.nickname || '匿名'}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {formatTime(comment.createTime)}
                      </span>
                    </div>
                    <div style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 6 }}>
                      {comment.content}
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      <button
                        className="btn-text"
                        onClick={() =>
                          setReplyTo({
                            id: comment.id,
                            nickname: comment.nickname || '匿名',
                          })
                        }
                      >
                        回复
                      </button>
                      {currentUser && currentUser.id === comment.userId && (
                        <button
                          className="btn-text"
                          style={{ color: 'var(--primary)' }}
                          onClick={() => handleDeleteComment(comment.id)}
                        >
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 子回复 */}
                {comment.replies && comment.replies.length > 0 && (
                  <div
                    style={{
                      marginLeft: 42,
                      marginTop: 8,
                      paddingLeft: 12,
                      borderLeft: '2px solid var(--border)',
                    }}
                  >
                    {comment.replies.map((reply) => (
                      <div
                        key={reply.id}
                        style={{ display: 'flex', gap: 8, marginBottom: 12 }}
                      >
                        {reply.avatar ? (
                          <img
                            src={getImageUrl(reply.avatar)}
                            alt=""
                            style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, cursor: reply.userId ? 'pointer' : 'default' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                            onClick={() => reply.userId && navigate(`/profile/${reply.userId}`)}
                          />
                        ) : (
                          <div
                            className="navbar-avatar-placeholder"
                            style={{ width: 24, height: 24, fontSize: 11, flexShrink: 0 }}
                          >
                            {reply.nickname?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                        )}
                        <div style={{ flex: 1 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 2,
                            }}
                          >
                            <span
                              style={{ fontSize: 12, fontWeight: 600, cursor: reply.userId ? 'pointer' : 'default' }}
                              onClick={() => reply.userId && navigate(`/profile/${reply.userId}`)}
                            >
                              {reply.nickname || '匿名'}
                            </span>
                            <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                              {formatTime(reply.createTime)}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 4 }}>
                            <span style={{ color: 'var(--primary)' }}>
                              @{comment.nickname || '匿名'}
                            </span>{' '}
                            {reply.content}
                          </div>
                          <div style={{ display: 'flex', gap: 12, fontSize: 11 }}>
                            <button
                              className="btn-text"
                              onClick={() =>
                                setReplyTo({
                                  id: comment.id,
                                  nickname: reply.nickname || '匿名',
                                })
                              }
                            >
                              回复
                            </button>
                            {currentUser && currentUser.id === reply.userId && (
                              <button
                                className="btn-text"
                                style={{ color: 'var(--primary)' }}
                                onClick={() => handleDeleteComment(reply.id)}
                              >
                                删除
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 底部评论输入框 */}
      <div
        style={{
          position: 'fixed',
          bottom: 'var(--bottom-bar-height)',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 'var(--max-width)',
          background: 'var(--white)',
          borderTop: '1px solid var(--border)',
          padding: '10px 16px',
          display: 'flex',
          gap: 10,
          alignItems: 'center',
          zIndex: 50,
        }}
      >
        {replyTo && (
          <div
            style={{
              position: 'absolute',
              top: -30,
              left: 16,
              right: 16,
              fontSize: 12,
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>
              回复 <span style={{ color: 'var(--primary)' }}>@{replyTo.nickname}</span>
            </span>
            <button
              className="btn-text"
              onClick={() => setReplyTo(null)}
              style={{ fontSize: 12 }}
            >
              取消
            </button>
          </div>
        )}
        <input
          className="input-field"
          style={{ flex: 1, margin: 0 }}
          placeholder={replyTo ? `回复 @${replyTo.nickname}` : '说点什么...'}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSubmitComment()
            }
          }}
        />
        <button
          className="btn btn-primary"
          style={{ padding: '8px 20px', fontSize: 14, flexShrink: 0 }}
          disabled={submitting || !commentText.trim()}
          onClick={handleSubmitComment}
        >
          {submitting ? '...' : '发送'}
        </button>
      </div>
    </div>
  )
}
