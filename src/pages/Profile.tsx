import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useLocation, useParams } from 'react-router-dom'
import {
  getUserInfo,
  getUserStats,
  getUserInfoById,
  getUserStatsById,
  getImageUrl,
  getMyNotes,
  getMyNotesByCollection,
  getMyNoteStats,
  setNoteVisibility,
  getMyCollections,
  addNoteToCollection,
  removeNoteFromCollection,
  createCollection,
  getMyFavorites,
  getMyLikes,
  getMyHistory,
  getUserPublicNotes,
  toggleLike,
  getLikeStatus,
  toggleFavorite,
  getFavoriteStatus,
  toggleFollow,
  getFollowStatus,
} from '../api'
import type { User, UserStats, Note, NoteAlbum } from '../types'
import Toast from '../components/Toast'

// 编辑图标
const EditIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
)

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

// 锁图标（私密）
const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
    <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
  </svg>
)

// 返回箭头
const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="15 18 9 12 15 6" />
  </svg>
)

export default function Profile() {
  const navigate = useNavigate()
  const location = useLocation()
  const { userId: profileUserId } = useParams<{ userId?: string }>()
  const me = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  // 是否为查看他人主页模式
  const isOtherUser = !!profileUserId && Number(profileUserId) !== (me?.id ?? -1)
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<UserStats>({ followingCount: 0, followerCount: 0, likedCount: 0 })
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')
  const [activeTab, setActiveTab] = useState<'notes' | 'favorites' | 'likes' | 'history'>('notes')
  const [followed, setFollowed] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)

  // 笔记栏二级菜单：公开 / 私密 / 合集
  const [noteSubTab, setNoteSubTab] = useState<'public' | 'private' | 'collection'>('public')

  // 笔记相关状态
  const [notes, setNotes] = useState<Note[]>([])
  const [publicCount, setPublicCount] = useState(0)
  const [privateCount, setPrivateCount] = useState(0)
  const [collectionCount, setCollectionCount] = useState(0)

  // 操作菜单状态
  const [menuNoteId, setMenuNoteId] = useState<number | null>(null)
  const [showCollectionPicker, setShowCollectionPicker] = useState<number | null>(null)
  const [collections, setCollections] = useState<NoteAlbum[]>([])
  const [newCollectionName, setNewCollectionName] = useState('')

  // 合集详情状态：选中合集后展示该合集下的笔记
  const [selectedCollection, setSelectedCollection] = useState<NoteAlbum | null>(null)

  // 收藏列表状态
  const [favorites, setFavorites] = useState<Note[]>([])
  const [loadingFavorites, setLoadingFavorites] = useState(false)

  // 赞过列表状态
  const [likes, setLikes] = useState<Note[]>([])
  const [loadingLikes, setLoadingLikes] = useState(false)

  // 浏览记录列表状态
  const [history, setHistory] = useState<Note[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  // 点赞/收藏状态（全局共享，所有Tab共用）
  const [likedIds, setLikedIds] = useState<Set<number>>(new Set())
  const [favoritedIds, setFavoritedIds] = useState<Set<number>>(new Set())
  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({})

  const token = localStorage.getItem('token')

  // 根据当前 subTab 加载笔记
  const loadNotes = (subTab: string, colId?: number) => {
    const handleResult = (list: Note[]) => {
      setNotes(list)
      if (list.length > 0) loadStatuses(list.map((n: Note) => n.id))
    }
    if (isOtherUser && profileUserId) {
      getUserPublicNotes(Number(profileUserId), 1, 100)
        .then(res => handleResult(res.data.data.list || [])).catch(() => {})
    } else if (subTab === 'public') {
      getMyNotes(1, 100, 0).then(res => handleResult(res.data.data.list || [])).catch(() => {})
    } else if (subTab === 'private') {
      getMyNotes(1, 100, 1).then(res => handleResult(res.data.data.list || [])).catch(() => {})
    } else if (subTab === 'collection' && colId) {
      getMyNotesByCollection(1, 100, colId).then(res => handleResult(res.data.data.list || [])).catch(() => {})
    }
  }

  useEffect(() => {
    if (!token && !profileUserId) {
      setLoading(false)
      return
    }
    // 查看他人主页（不需要登录）
    if (isOtherUser && profileUserId) {
      const targetUserId = Number(profileUserId)
      Promise.all([getUserInfoById(targetUserId), getUserStatsById(targetUserId), getUserPublicNotes(targetUserId, 1, 100)])
        .then(([userRes, statsRes, notesRes]) => {
          const u = userRes.data.data
          setUser(u)
          setStats(statsRes.data.data)
          setPublicCount(notesRes.data.data.total || notesRes.data.data.list?.length || 0)
          const noteList = notesRes.data.data.list || []
          setNotes(noteList)
          if (noteList.length > 0) loadStatuses(noteList.map((n: Note) => n.id))
        })
        .catch(() => { setUser(null) })
        .finally(() => setLoading(false))
      // 加载关注状态
      if (token) {
        getFollowStatus(targetUserId)
          .then(res => setFollowed(res.data.data.followed))
          .catch(() => {})
      }
      return
    }

    // 自己的主页（需要登录）
    if (!token) return

    Promise.all([getUserInfo(), getUserStats(), getMyNoteStats(), getMyNotes(1, 100, 0)])
      .then(([userRes, statsRes, noteStatsRes, notesRes]) => {
        const u = userRes.data.data
        setUser(u)
        localStorage.setItem('user', JSON.stringify(u))
        setStats(statsRes.data.data)

        const ns = noteStatsRes.data.data
        setPublicCount(ns.publicCount)
        setPrivateCount(ns.privateCount)
        setCollectionCount(ns.collectionCount || 0)

        const noteList = notesRes.data.data.list || []
        setNotes(noteList)

        // 初始化加载点赞/收藏状态
        if (noteList.length > 0) {
          loadStatuses(noteList.map((n: Note) => n.id))
        }

        // 加载合集列表
        getMyCollections().then(res => {
          setCollections(res.data.data || [])
          setCollectionCount(res.data.data?.length || 0)
        }).catch(() => {})
      })
      .catch(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [token, profileUserId])

  // 切换二级菜单时重新加载
  useEffect(() => {
    if (!token || loading) return
    if (activeTab !== 'notes') return
    if (noteSubTab === 'collection') {
      // 合集模式：不清空笔记，等用户点击具体合集
      if (!selectedCollection) {
        setNotes([])
      }
    } else {
      setSelectedCollection(null)
      loadNotes(noteSubTab)
    }
  }, [noteSubTab, activeTab])

  // 切换到收藏/赞过/浏览记录Tab时加载列表
  useEffect(() => {
    if (!token || loading) return
    if (activeTab === 'favorites') {
      loadFavorites()
    } else if (activeTab === 'likes') {
      loadLikes()
    } else if (activeTab === 'history') {
      loadHistory()
    }
  }, [activeTab])

  const handleToggleFollow = async () => {
    if (!token || !profileUserId) {
      setToast('请先登录')
      setTimeout(() => navigate('/login'), 1000)
      return
    }
    try {
      const res = await toggleFollow(Number(profileUserId))
      setFollowed(res.data.data.followed)
      setToast(res.data.data.followed ? '已关注' : '已取消关注')
    } catch { setToast('操作失败') }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.dispatchEvent(new CustomEvent('userChanged'))
    setUser(null)
    setToast('已退出登录')
    setTimeout(() => navigate('/'), 800)
  }

  const handleAvatarClick = () => {
    if (!user?.avatar) return
    setAvatarPreview(getImageUrl(user.avatar))
  }

  // 切换笔记可见性
  const handleToggleVisibility = async (noteId: number, currentVisibility: number) => {
    const newVisibility = currentVisibility === 0 ? 1 : 0
    try {
      await setNoteVisibility(noteId, newVisibility)
      setNotes(prev => prev.map(n => n.id === noteId ? { ...n, visibility: newVisibility } : n))
      if (newVisibility === 1) {
        setPublicCount(c => c - 1)
        setPrivateCount(c => c + 1)
      } else {
        setPublicCount(c => c + 1)
        setPrivateCount(c => c - 1)
      }
      setToast(newVisibility === 1 ? '已设为私密' : '已设为公开')
      setMenuNoteId(null)
    } catch {
      setToast('操作失败')
    }
  }

  // 打开合集选择器
  const handleOpenCollectionPicker = async (noteId: number) => {
    setMenuNoteId(null)
    setShowCollectionPicker(noteId)
    try {
      const res = await getMyCollections()
      setCollections(res.data.data || [])
      setCollectionCount(res.data.data?.length || 0)
    } catch {}
  }

  // 切换笔记在合集中的状态
  const handleToggleCollection = async (noteId: number, collectionId: number, isInCollection: boolean) => {
    try {
      if (isInCollection) {
        await removeNoteFromCollection(noteId, collectionId)
        setToast('已从合集中移除')
      } else {
        await addNoteToCollection(noteId, collectionId)
        setToast('已添加到合集')
      }
      // 刷新笔记列表
      if (noteSubTab === 'collection' && selectedCollection) {
        const res = await getMyNotesByCollection(1, 100, selectedCollection.id)
        setNotes(res.data.data.list || [])
      } else {
        const visibility = noteSubTab === 'public' ? 0 : 1
        const res = await getMyNotes(1, 100, visibility)
        setNotes(res.data.data.list || [])
      }
      // 刷新合集列表
      const colRes = await getMyCollections()
      setCollections(colRes.data.data || [])
      setCollectionCount(colRes.data.data?.length || 0)
    } catch {
      setToast('操作失败')
    }
  }

  // 创建新合集
  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) return
    try {
      const res = await createCollection(newCollectionName.trim())
      setCollections(prev => [...prev, res.data.data])
      setCollectionCount(c => c + 1)
      setNewCollectionName('')
      setToast('合集创建成功')
    } catch {
      setToast('创建失败')
    }
  }

  // 进入合集详情
  const handleEnterCollection = (col: NoteAlbum) => {
    setSelectedCollection(col)
    getMyNotesByCollection(1, 100, col.id).then(res => {
      setNotes(res.data.data.list || [])
    }).catch(() => {})
  }

  // 退出合集详情
  const handleExitCollection = () => {
    setSelectedCollection(null)
    setNotes([])
  }

  // 加载收藏列表
  const loadFavorites = () => {
    setLoadingFavorites(true)
    getMyFavorites(1, 100).then(res => {
      const list = res.data.data.list || []
      setFavorites(list)
      if (list.length > 0) loadStatuses(list.map((n: Note) => n.id))
    }).catch(() => {
      setFavorites([])
    }).finally(() => setLoadingFavorites(false))
  }

  // 加载赞过列表
  const loadLikes = () => {
    setLoadingLikes(true)
    getMyLikes(1, 100).then(res => {
      const list = res.data.data.list || []
      setLikes(list)
      if (list.length > 0) loadStatuses(list.map((n: Note) => n.id))
    }).catch(() => {
      setLikes([])
    }).finally(() => setLoadingLikes(false))
  }

  // 加载浏览记录列表
  const loadHistory = () => {
    setLoadingHistory(true)
    getMyHistory(1, 100).then(res => {
      const list = res.data.data.list || []
      setHistory(list)
      if (list.length > 0) loadStatuses(list.map((n: Note) => n.id))
    }).catch(() => {
      setHistory([])
    }).finally(() => setLoadingHistory(false))
  }

  // 批量查询点赞和收藏状态（增量合并，避免全量替换导致状态丢失）
  const loadStatuses = useCallback(async (noteIds: number[]) => {
    if (!token || noteIds.length === 0) return
    try {
      const [likeResults, favResults] = await Promise.all([
        Promise.allSettled(noteIds.map(id => getLikeStatus(id))),
        Promise.allSettled(noteIds.map(id => getFavoriteStatus(id))),
      ])

      // 收集本次查询到的点赞/收藏状态
      const likedAdditions: number[] = []
      const likedRemovals: number[] = []
      const favAdditions: number[] = []
      const favRemovals: number[] = []

      likeResults.forEach((r, i) => {
        const id = noteIds[i]
        if (r.status === 'fulfilled' && r.value.data?.data?.liked) {
          likedAdditions.push(id)
        } else {
          likedRemovals.push(id)
        }
      })
      favResults.forEach((r, i) => {
        const id = noteIds[i]
        if (r.status === 'fulfilled' && r.value.data?.data?.favorited) {
          favAdditions.push(id)
        } else {
          favRemovals.push(id)
        }
      })

      // 增量更新：合并到已有状态中，避免全量替换
      setLikedIds(prev => {
        const next = new Set(prev)
        likedAdditions.forEach(id => next.add(id))
        likedRemovals.forEach(id => next.delete(id))
        return next
      })
      setFavoritedIds(prev => {
        const next = new Set(prev)
        favAdditions.forEach(id => next.add(id))
        favRemovals.forEach(id => next.delete(id))
        return next
      })
    } catch {}
  }, [token])

  // 当从笔记详情返回时，刷新当前Tab的点赞/收藏状态
  const prevPathRef = useRef(location.pathname)
  useEffect(() => {
    const prevPath = prevPathRef.current
    prevPathRef.current = location.pathname

    // 检测是否从 /note/:id 返回 /profile
    if (location.pathname === '/profile' && prevPath.startsWith('/note/')) {
      const refreshStatuses = () => {
        let currentList: Note[] = []
        if (activeTab === 'notes') {
          currentList = notes
        } else if (activeTab === 'favorites') {
          currentList = favorites
        } else if (activeTab === 'likes') {
          currentList = likes
        } else if (activeTab === 'history') {
          currentList = history
        }
        if (currentList.length > 0) {
          loadStatuses(currentList.map((n: Note) => n.id))
        }
      }
      // 稍微延迟确保 API 端已更新
      const timer = setTimeout(refreshStatuses, 200)
      return () => clearTimeout(timer)
    }
  }, [location.pathname])

  // 点赞切换
  const handleToggleLike = async (e: React.MouseEvent, noteId: number, noteLikeCount: number) => {
    e.stopPropagation()
    if (!token) return
    try {
      const res = await toggleLike(noteId)
      const liked = res.data.data.liked
      setLikedIds(prev => {
        const next = new Set(prev)
        liked ? next.add(noteId) : next.delete(noteId)
        return next
      })
      setLikeCounts(prev => ({
        ...prev,
        [noteId]: (prev[noteId] ?? noteLikeCount) + (liked ? 1 : -1),
      }))
    } catch {}
  }

  // 收藏切换
  const handleToggleFavorite = async (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation()
    if (!token) return
    try {
      const res = await toggleFavorite(noteId)
      const favorited = res.data.data.favorited
      setFavoritedIds(prev => {
        const next = new Set(prev)
        favorited ? next.add(noteId) : next.delete(noteId)
        return next
      })
    } catch {}
  }

  // 格式化时间
  const formatTime = (timeStr: string) => {
    const date = new Date(timeStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / 86400000)
    if (days === 0) return '今天'
    if (days === 1) return '昨天'
    if (days < 30) return `${days}天前`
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

  if (!user) {
    return (
      <div className="auth-page">
        {toast && <Toast message={toast} onClose={() => setToast('')} />}
        <div style={{ textAlign: 'center', paddingTop: 40 }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#e8e8e8', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserPlaceholder />
          </div>
          <p style={{ fontSize: 16, color: 'var(--text)', marginBottom: 6 }}>登录后查看个人主页</p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 32 }}>记录你的精彩生活</p>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/login')}>登录 / 注册</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* ===== 深色头部区域 ===== */}
      <div className="profile-header">
        <div className="profile-top-nav">
          {isOtherUser ? (
            <div className="profile-nav-icon" onClick={() => navigate(-1)}>
              <BackIcon />
            </div>
          ) : (
            <div className="profile-nav-icon" onClick={() => navigate('/settings')}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
            </div>
          )}
          {!isOtherUser && (
            <div className="profile-top-nav-right">
              <button className="profile-edit-home-btn" onClick={() => navigate('/edit-profile')}>
                <EditIcon /><span>编辑主页</span>
              </button>
              <div className="profile-nav-icon">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.6">
                  <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="3" height="3"/>
                </svg>
              </div>
              <div className="profile-nav-icon">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8">
                  <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
                </svg>
              </div>
            </div>
          )}
        </div>

        <div className="profile-info-row">
          <div className="profile-avatar-wrap" onClick={handleAvatarClick} style={{ cursor: user?.avatar ? 'pointer' : 'default' }}>
            {user.avatar ? (
              <img src={getImageUrl(user.avatar)} alt="头像" className="profile-avatar-img"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; const parent = (e.target as HTMLImageElement).parentElement; if (parent) { const fallback = parent.querySelector('.avatar-fallback') as HTMLElement; if (fallback) fallback.style.display = 'flex' } }} />
            ) : null}
            <div className={`profile-avatar avatar-fallback`} style={{ display: user.avatar ? 'none' : 'flex' }}>
              {user.nickname?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
          <div className="profile-info-right">
            <div className="profile-name-row">
              <span className="profile-name">{user.nickname}</span>
              {!isOtherUser && <div className="profile-edit-icon" onClick={() => navigate('/edit-profile')}><EditIcon /></div>}
            </div>
            <div className="profile-id">小红书号：{String(user.id).padStart(9, '0')}<span className="profile-id-phone">📱</span></div>
          </div>
        </div>

        <div className="profile-stats profile-stats-left">
          <div className="profile-stat-item" style={{ cursor: 'pointer' }}
            onClick={() => navigate('/following?type=following', { state: { userId: Number(profileUserId || me.id) } })}>
            <span className="profile-stat-num">{stats.followingCount}</span>关注
          </div>
          <div className="profile-stat-item" style={{ cursor: 'pointer' }}
            onClick={() => navigate('/followers?type=followers', { state: { userId: Number(profileUserId || me.id) } })}>
            <span className="profile-stat-num">{stats.followerCount}</span>粉丝
          </div>
          <div className="profile-stat-item"><span className="profile-stat-num">{stats.likedCount}</span>获赞与收藏</div>
        </div>

        {isOtherUser && token && (() => {
          // 不显示给自己的关注按钮
          if (Number(profileUserId) === me.id) return null
          return (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 10 }}>
              <button
                onClick={() => navigate(`/chat/${profileUserId}`, { state: { nickname: user?.nickname, avatar: user?.avatar } })}
                style={{
                  padding: '6px 20px',
                  borderRadius: 20,
                  fontSize: 14,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: '#fff',
                  color: 'var(--text)',
                  fontWeight: 600,
                }}
              >
                私信
              </button>
              <button
                onClick={handleToggleFollow}
                style={{
                  padding: '6px 20px',
                  borderRadius: 20,
                  fontSize: 14,
                  cursor: 'pointer',
                  border: followed ? '1px solid var(--border)' : 'none',
                  background: followed ? 'transparent' : 'var(--primary)',
                  color: followed ? 'var(--text-secondary)' : '#fff',
                  fontWeight: 600,
                }}
              >
                {followed ? '已关注' : '+ 关注'}
              </button>
            </div>
          )
        })()}

        <div className="profile-bio profile-bio-left"
          style={{ cursor: !isOtherUser ? 'pointer' : 'default' }}
          onClick={!isOtherUser ? () => navigate('/edit-profile') : undefined}>
          {user.bio || (!isOtherUser ? '点击这里，填写简介' : '这个人很懒，什么都没写')}
        </div>
      </div>

      {avatarPreview && (
        <>
          <div className="avatar-preview-overlay" onClick={() => setAvatarPreview(null)} />
          <div className="avatar-preview-box"><img src={avatarPreview} alt="头像预览" className="avatar-preview-img" /></div>
        </>
      )}

      {/* ===== 内容 Tab 栏 ===== */}
      <div className="content-tabs">
        <div className={`content-tab ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => setActiveTab('notes')}>笔记</div>
        {!isOtherUser && (
          <>
            <div className={`content-tab ${activeTab === 'favorites' ? 'active' : ''}`} onClick={() => setActiveTab('favorites')}>收藏</div>
            <div className={`content-tab ${activeTab === 'likes' ? 'active' : ''}`} onClick={() => setActiveTab('likes')}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>赞过
            </div>
            <div className={`content-tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')} style={{ marginLeft: 'auto' }}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>看过
            </div>
          </>
        )}
      </div>

      {/* ===== 笔记二级菜单：公开 / 私密 / 合集（仅自己的主页显示完整） ===== */}
      {activeTab === 'notes' && (
        <div style={{ padding: '10px 16px', background: 'var(--white)', borderBottom: '1px solid var(--border)' }}>
          {isOtherUser ? (
            <div style={{ fontSize: 14, color: 'var(--primary)', fontWeight: 600, paddingBottom: 4, position: 'relative' }}>
              公开 {publicCount}
              <div style={{ position: 'absolute', bottom: -11, left: 0, width: 20, height: 2.5, background: 'var(--primary)', borderRadius: 2 }} />
            </div>
          ) : selectedCollection ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div onClick={handleExitCollection} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <BackIcon />
              </div>
              <span style={{ fontSize: 15, fontWeight: 600 }}>📁 {selectedCollection.name}</span>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>({selectedCollection.noteCount}篇)</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                onClick={() => setNoteSubTab('public')}
                style={{ fontSize: 14, cursor: 'pointer', color: noteSubTab === 'public' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: noteSubTab === 'public' ? 600 : 400, position: 'relative', paddingBottom: 4 }}
              >
                公开 {publicCount}
                {noteSubTab === 'public' && <div style={{ position: 'absolute', bottom: -11, left: '50%', transform: 'translateX(-50%)', width: 20, height: 2.5, background: 'var(--primary)', borderRadius: 2 }} />}
              </div>
              <div
                onClick={() => setNoteSubTab('private')}
                style={{ fontSize: 14, cursor: 'pointer', color: noteSubTab === 'private' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: noteSubTab === 'private' ? 600 : 400, position: 'relative', paddingBottom: 4 }}
              >
                私密 {privateCount}
                {noteSubTab === 'private' && <div style={{ position: 'absolute', bottom: -11, left: '50%', transform: 'translateX(-50%)', width: 20, height: 2.5, background: 'var(--primary)', borderRadius: 2 }} />}
              </div>
              <div
                onClick={() => setNoteSubTab('collection')}
                style={{ fontSize: 14, cursor: 'pointer', color: noteSubTab === 'collection' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: noteSubTab === 'collection' ? 600 : 400, position: 'relative', paddingBottom: 4 }}
              >
                合集 {collectionCount}
                {noteSubTab === 'collection' && <div style={{ position: 'absolute', bottom: -11, left: '50%', transform: 'translateX(-50%)', width: 20, height: 2.5, background: 'var(--primary)', borderRadius: 2 }} />}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== 合集列表（合集模式下未选中合集时显示） ===== */}
      {activeTab === 'notes' && noteSubTab === 'collection' && !selectedCollection && (
        <div style={{ padding: '12px 16px', background: 'var(--white)' }}>
          {collections.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)', fontSize: 14 }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📁</div>
              <div style={{ marginBottom: 16 }}>还没有创建合集</div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="输入合集名称"
                  value={newCollectionName}
                  onChange={e => setNewCollectionName(e.target.value)}
                  style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, width: 180 }}
                />
                <button
                  onClick={handleCreateCollection}
                  disabled={!newCollectionName.trim()}
                  style={{ padding: '8px 16px', background: newCollectionName.trim() ? 'var(--primary)' : '#ccc', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, cursor: newCollectionName.trim() ? 'pointer' : 'default' }}
                >创建</button>
              </div>
            </div>
          ) : (
            collections.map(col => (
              <div key={col.id}
                onClick={() => handleEnterCollection(col)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid #f5f5f5', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 10, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>📁</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 500 }}>{col.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{col.noteCount} 篇笔记 · {formatTime(col.updateTime)}</div>
                  </div>
                </div>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ccc" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>
            ))
          )}
        </div>
      )}

      {/* 笔记列表 */}
      {activeTab === 'notes' && (noteSubTab !== 'collection' || selectedCollection) && (
        notes.length === 0 ? (
          <div className="profile-empty-notes">
            <svg className="profile-empty-illus" viewBox="0 0 120 110">
              <rect x="25" y="10" width="70" height="55" rx="8" fill="#f0f0f0" stroke="#ddd" strokeWidth="1"/>
              <rect x="32" y="17" width="26" height="30" rx="3" fill="#e8e8e8" />
              <rect x="62" y="19" width="27" height="28" rx="3" fill="#e8e8e8" />
              <rect x="35" y="75" width="50" height="8" rx="4" fill="#eee" />
              <rect x="45" y="90" width="30" height="6" rx="3" fill="#f5f5f5" />
              <polyline points="50,48 54,52 62,42" fill="none" stroke="#ccc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <div className="profile-empty-text">
              {noteSubTab === 'public' ? '还没有公开笔记' : noteSubTab === 'private' ? '还没有私密笔记' : '该合集暂无笔记'}
            </div>
            {!isOtherUser && noteSubTab !== 'collection' && (
              <button className="profile-empty-btn" onClick={() => navigate('/publish')}>去发布</button>
            )}
          </div>
        ) : (
          <div style={{ padding: '6px', background: 'var(--white)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {notes.map((note) => {
                const images = getImages(note.images)
                const aspectRatio = images.length > 0
                  ? (note.id % 3 === 0 ? '140%' : note.id % 3 === 1 ? '125%' : '150%')
                  : '130%'

                return (
                  <div key={note.id} style={{ position: 'relative' }}>
                    {/* 笔记卡片 */}
                    <div className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
                      <div className="note-card-img-wrap" style={{ paddingTop: aspectRatio }}>
                        {images.length > 0 ? (
                          <>
                            <img src={getImageUrl(images[0])} alt={note.title}
                              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                            {images.length > 1 && (
                              <span style={{ position: 'absolute', top: 8, right: 8, color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                                  <rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(0,0,0,0.35)" />
                                  <rect x="6" y="6" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                                  <rect x="12" y="12" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                                </svg>
                              </span>
                            )}
                            {/* 私密标识 */}
                            {note.visibility === 1 && (
                              <span style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.55)', color: '#fff', borderRadius: 4, padding: '2px 6px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <LockIcon />私密
                              </span>
                            )}
                            <div className="note-card-title-overlay">{note.title}</div>
                          </>
                        ) : (
                          <>
                            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: `linear-gradient(${['#ffecd2,#fcb69f','#a1c4fd,#c2e9fb','#d299c2,#fef9d7','#89f7fe,#66a6ff'][note.id % 4]})` }} />
                            {note.visibility === 1 && (
                              <span style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.55)', color: '#fff', borderRadius: 4, padding: '2px 6px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <LockIcon />私密
                              </span>
                            )}
                            <div className="note-card-title-overlay">{note.title || '(无标题)'}</div>
                          </>
                        )}
                      </div>
                      <div className="note-card-info">
                        <div className="note-card-user">
                          {user.avatar ? (
                            <img src={getImageUrl(user.avatar)} className="note-card-avatar-xs" style={{ objectFit: 'cover' }}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          ) : (
                            <div className="note-card-avatar-xs">{(user.nickname || '?')[0]}</div>
                          )}
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.nickname}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                            onClick={(e) => handleToggleLike(e, note.id, note.likeCount || 0)}>
                            <HeartIcon filled={likedIds.has(note.id)} />
                            <span>{likeCounts[note.id] ?? note.likeCount ?? 0}</span>
                          </div>
                          <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                            onClick={(e) => handleToggleFavorite(e, note.id)}>
                            <StarIcon filled={favoritedIds.has(note.id)} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 操作按钮（三点菜单）- 右上角 - 仅自己主页显示 */}
                    {!isOtherUser && (
                    <div
                      onClick={(e) => { e.stopPropagation(); setMenuNoteId(menuNoteId === note.id ? null : note.id) }}
                      style={{ position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: '50%', background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 5 }}
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="#fff">
                        <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
                      </svg>
                    </div>
                    )}

                    {/* 操作菜单 */}
                    {menuNoteId === note.id && (
                      <>
                        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 98 }} onClick={() => setMenuNoteId(null)} />
                        <div style={{ position: 'absolute', top: 38, right: 0, background: 'var(--white)', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', zIndex: 99, minWidth: 120, overflow: 'hidden' }}>
                          <div style={{ padding: '10px 14px', fontSize: 14, cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
                            onClick={(e) => { e.stopPropagation(); handleToggleVisibility(note.id, note.visibility) }}>
                            {note.visibility === 0 ? '🔒 设为私密' : '🌐 设为公开'}
                          </div>
                          <div style={{ padding: '10px 14px', fontSize: 14, cursor: 'pointer' }}
                            onClick={(e) => { e.stopPropagation(); handleOpenCollectionPicker(note.id) }}>
                            📁 添加到合集
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ===== 收藏列表 ===== */}
      {activeTab === 'favorites' && (
        loadingFavorites ? (
          <div className="loading-spinner" style={{ padding: 40 }}>
            <div className="spinner" />
          </div>
        ) : favorites.length === 0 ? (
          <div className="profile-empty-notes">
            <svg className="profile-empty-illus" viewBox="0 0 120 110">
              <rect x="25" y="10" width="70" height="55" rx="8" fill="#f0f0f0" stroke="#ddd" strokeWidth="1"/>
              <polygon points="60,25 67,40 83,43 72,55 75,70 60,62 45,70 48,55 37,43 53,40" fill="#e8e8e8" stroke="#ccc" strokeWidth="1"/>
            </svg>
            <div className="profile-empty-text">还没有收藏笔记</div>
            <button className="profile-empty-btn" onClick={() => navigate('/')}>去发现</button>
          </div>
        ) : (
          <div style={{ padding: '6px', background: 'var(--white)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {favorites.map((note) => {
                const images = getImages(note.images)
                const aspectRatio = images.length > 0
                  ? (note.id % 3 === 0 ? '140%' : note.id % 3 === 1 ? '125%' : '150%')
                  : '130%'

                return (
                  <div key={note.id} className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
                    <div className="note-card-img-wrap" style={{ paddingTop: aspectRatio }}>
                      {images.length > 0 ? (
                        <>
                          <img src={getImageUrl(images[0])} alt={note.title}
                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          {images.length > 1 && (
                            <span style={{ position: 'absolute', top: 8, right: 8, color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                                <rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(0,0,0,0.35)" />
                                <rect x="6" y="6" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                                <rect x="12" y="12" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                              </svg>
                            </span>
                          )}
                          <div className="note-card-title-overlay">{note.title}</div>
                        </>
                      ) : (
                        <>
                          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: `linear-gradient(${['#ffecd2,#fcb69f','#a1c4fd,#c2e9fb','#d299c2,#fef9d7','#89f7fe,#66a6ff'][note.id % 4]})` }} />
                          <div className="note-card-title-overlay">{note.title || '(无标题)'}</div>
                        </>
                      )}
                    </div>
                    <div className="note-card-info">
                      <div className="note-card-user">
                        {note.avatar ? (
                          <img src={getImageUrl(note.avatar)} className="note-card-avatar-xs" style={{ objectFit: 'cover' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        ) : (
                          <div className="note-card-avatar-xs">{(note.nickname || '?')[0]}</div>
                        )}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{note.nickname || `用户${note.userId}`}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                          onClick={(e) => handleToggleLike(e, note.id, note.likeCount || 0)}>
                          <HeartIcon filled={likedIds.has(note.id)} />
                          <span>{likeCounts[note.id] ?? note.likeCount ?? 0}</span>
                        </div>
                        <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                          onClick={(e) => handleToggleFavorite(e, note.id)}>
                          <StarIcon filled={favoritedIds.has(note.id)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ===== 赞过列表 ===== */}
      {activeTab === 'likes' && (
        loadingLikes ? (
          <div className="loading-spinner" style={{ padding: 40 }}>
            <div className="spinner" />
          </div>
        ) : likes.length === 0 ? (
          <div className="profile-empty-notes">
            <svg className="profile-empty-illus" viewBox="0 0 120 110">
              <rect x="25" y="10" width="70" height="55" rx="8" fill="#f0f0f0" stroke="#ddd" strokeWidth="1"/>
              <path d="M60 25 C60 25 55 35 55 42 C55 49 60 52 60 55 C60 52 65 49 65 42 C65 35 60 25 60 25Z" fill="#e8e8e8" stroke="#ccc" strokeWidth="1"/>
            </svg>
            <div className="profile-empty-text">还没有赞过的笔记</div>
            <button className="profile-empty-btn" onClick={() => navigate('/')}>去发现</button>
          </div>
        ) : (
          <div style={{ padding: '6px', background: 'var(--white)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {likes.map((note) => {
                const images = getImages(note.images)
                const aspectRatio = images.length > 0
                  ? (note.id % 3 === 0 ? '140%' : note.id % 3 === 1 ? '125%' : '150%')
                  : '130%'

                return (
                  <div key={note.id} className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
                    <div className="note-card-img-wrap" style={{ paddingTop: aspectRatio }}>
                      {images.length > 0 ? (
                        <>
                          <img src={getImageUrl(images[0])} alt={note.title}
                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          {images.length > 1 && (
                            <span style={{ position: 'absolute', top: 8, right: 8, color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                                <rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(0,0,0,0.35)" />
                                <rect x="6" y="6" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                                <rect x="12" y="12" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                              </svg>
                            </span>
                          )}
                          <div className="note-card-title-overlay">{note.title}</div>
                        </>
                      ) : (
                        <>
                          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: `linear-gradient(${['#ffecd2,#fcb69f','#a1c4fd,#c2e9fb','#d299c2,#fef9d7','#89f7fe,#66a6ff'][note.id % 4]})` }} />
                          <div className="note-card-title-overlay">{note.title || '(无标题)'}</div>
                        </>
                      )}
                    </div>
                    <div className="note-card-info">
                      <div className="note-card-user">
                        {note.avatar ? (
                          <img src={getImageUrl(note.avatar)} className="note-card-avatar-xs" style={{ objectFit: 'cover' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        ) : (
                          <div className="note-card-avatar-xs">{(note.nickname || '?')[0]}</div>
                        )}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{note.nickname || `用户${note.userId}`}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                          onClick={(e) => handleToggleLike(e, note.id, note.likeCount || 0)}>
                          <HeartIcon filled={likedIds.has(note.id)} />
                          <span>{likeCounts[note.id] ?? note.likeCount ?? 0}</span>
                        </div>
                        <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                          onClick={(e) => handleToggleFavorite(e, note.id)}>
                          <StarIcon filled={favoritedIds.has(note.id)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ===== 浏览记录列表 ===== */}
      {activeTab === 'history' && (
        loadingHistory ? (
          <div className="loading-spinner" style={{ padding: 40 }}>
            <div className="spinner" />
          </div>
        ) : history.length === 0 ? (
          <div className="profile-empty-notes">
            <svg className="profile-empty-illus" viewBox="0 0 120 110">
              <rect x="25" y="10" width="70" height="55" rx="8" fill="#f0f0f0" stroke="#ddd" strokeWidth="1"/>
              <circle cx="60" cy="40" r="14" fill="#e8e8e8" stroke="#ccc" strokeWidth="1"/>
              <polyline points="60,30 60,40 68,46" fill="none" stroke="#ccc" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <div className="profile-empty-text">还没有浏览记录</div>
            <button className="profile-empty-btn" onClick={() => navigate('/')}>去发现</button>
          </div>
        ) : (
          <div style={{ padding: '6px', background: 'var(--white)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {history.map((note) => {
                const images = getImages(note.images)
                const aspectRatio = images.length > 0
                  ? (note.id % 3 === 0 ? '140%' : note.id % 3 === 1 ? '125%' : '150%')
                  : '130%'

                return (
                  <div key={note.id} className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
                    <div className="note-card-img-wrap" style={{ paddingTop: aspectRatio }}>
                      {images.length > 0 ? (
                        <>
                          <img src={getImageUrl(images[0])} alt={note.title}
                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          {images.length > 1 && (
                            <span style={{ position: 'absolute', top: 8, right: 8, color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                                <rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(0,0,0,0.35)" />
                                <rect x="6" y="6" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                                <rect x="12" y="12" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.85)"/>
                              </svg>
                            </span>
                          )}
                          <div className="note-card-title-overlay">{note.title}</div>
                        </>
                      ) : (
                        <>
                          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: `linear-gradient(${['#ffecd2,#fcb69f','#a1c4fd,#c2e9fb','#d299c2,#fef9d7','#89f7fe,#66a6ff'][note.id % 4]})` }} />
                          <div className="note-card-title-overlay">{note.title || '(无标题)'}</div>
                        </>
                      )}
                    </div>
                    <div className="note-card-info">
                      <div className="note-card-user">
                        {note.avatar ? (
                          <img src={getImageUrl(note.avatar)} className="note-card-avatar-xs" style={{ objectFit: 'cover' }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        ) : (
                          <div className="note-card-avatar-xs">{(note.nickname || '?')[0]}</div>
                        )}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{note.nickname || `用户${note.userId}`}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                          onClick={(e) => handleToggleLike(e, note.id, note.likeCount || 0)}>
                          <HeartIcon filled={likedIds.has(note.id)} />
                          <span>{likeCounts[note.id] ?? note.likeCount ?? 0}</span>
                        </div>
                        <div className="note-card-likes" style={{ gap: 2, cursor: 'pointer' }}
                          onClick={(e) => handleToggleFavorite(e, note.id)}>
                          <StarIcon filled={favoritedIds.has(note.id)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ===== 合集选择弹窗 ===== */}
      {showCollectionPicker !== null && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 200 }} onClick={() => setShowCollectionPicker(null)} />
          <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 'var(--max-width)', background: 'var(--white)', borderRadius: '16px 16px 0 0', zIndex: 201, padding: '20px 16px 30px', maxHeight: '60vh', overflow: 'auto' }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, textAlign: 'center' }}>选择合集</div>

            {/* 创建新合集 */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <input
                type="text"
                placeholder="新建合集名称"
                value={newCollectionName}
                onChange={e => setNewCollectionName(e.target.value)}
                style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14 }}
              />
              <button
                onClick={handleCreateCollection}
                disabled={!newCollectionName.trim()}
                style={{ padding: '8px 16px', background: newCollectionName.trim() ? 'var(--primary)' : '#ccc', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, cursor: newCollectionName.trim() ? 'pointer' : 'default' }}
              >创建</button>
            </div>

            {/* 合集列表 */}
            {collections.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-secondary)', fontSize: 14 }}>暂无合集，请先创建</div>
            ) : (
              collections.map(col => {
                const isInCollection = notes.find(n => n.id === showCollectionPicker)?.collectionNames?.includes(col.name) || false
                return (
                  <div key={col.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #f5f5f5', cursor: 'pointer' }}
                    onClick={() => handleToggleCollection(showCollectionPicker, col.id, isInCollection)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 8, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📁</div>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 500 }}>{col.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{col.noteCount} 篇笔记</div>
                      </div>
                    </div>
                    {isInCollection && (
                      <span style={{ color: 'var(--primary)', fontSize: 20 }}>✓</span>
                    )}
                  </div>
                )
              })
            )}

            <button onClick={() => setShowCollectionPicker(null)}
              style={{ width: '100%', marginTop: 16, padding: 12, border: '1px solid var(--border)', borderRadius: 24, background: 'transparent', fontSize: 15, cursor: 'pointer' }}>
              取消
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function UserPlaceholder() {
  return (
    <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#bbb" strokeWidth="1.2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}
