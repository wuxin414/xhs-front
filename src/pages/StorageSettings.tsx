import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

// 缓存图标
const CacheIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
)

// 数据图标
const DataIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
  </svg>
)

// 加载动画
const Spinner = () => (
  <svg style={{ animation: 'spin 0.8s linear infinite' }} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="12" cy="12" r="10" strokeDasharray="31.4 31.4" strokeLinecap="round" />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </svg>
)

export default function StorageSettings() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [clearing, setClearing] = useState(false)
  const [storageInfo, setStorageInfo] = useState({
    cacheStr: '0 B',
    cacheBytes: 0,
    itemCount: 0,
    // 保留的关键数据
    preservedCount: 0,
    preservedStr: '0 B',
  })
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login?from=' + encodeURIComponent(window.location.pathname), { replace: true })
      return
    }
    calcStorage()
  }, [])

  const calcStorage = () => {
    setLoading(true)

    // 需要保留的 key（用户设置和登录态）
    const preserveKeys = [
      'token', 'user', 'darkMode', 'darkModeUserSet',
      'fontSize', 'useSystemFont', 'autoRefresh',
    ]

    let cacheBytes = 0
    let preservedBytes = 0
    let totalItems = 0
    let preservedItems = 0

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key) continue
      totalItems++
      // UTF-16 每字符约占2字节
      const itemBytes = (key.length + (localStorage.getItem(key)?.length || 0)) * 2
      if (preserveKeys.includes(key)) {
        preservedBytes += itemBytes
        preservedItems++
      } else {
        cacheBytes += itemBytes
      }
    }

    setStorageInfo({
      cacheStr: formatSize(cacheBytes),
      cacheBytes,
      itemCount: totalItems - preservedItems,
      preservedCount: preservedItems,
      preservedStr: formatSize(preservedBytes),
    })
    setLoading(false)
  }

  /** 格式化字节数 */
  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  const handleClearCache = () => {
    setShowConfirm(true)
  }

  const confirmClear = () => {
    setClearing(true)
    setShowConfirm(false)

    // 保留关键数据
    const preserveKeys = [
      'token', 'user', 'darkMode', 'darkModeUserSet',
      'fontSize', 'useSystemFont', 'autoRefresh',
    ]

    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && !preserveKeys.includes(key)) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k))

    setClearing(false)
    calcStorage()
  }

  const { cacheStr, cacheBytes, itemCount, preservedCount, preservedStr } = storageInfo

  return (
    <div className="settings-page">
      {/* 导航栏 */}
      <div className="settings-nav">
        <div className="settings-back" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2.2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span className="settings-title">存储空间</span>
        <div style={{ width: 22 }} />
      </div>

      {/* 顶部概览 - 已用缓存 */}
      <div style={{
        margin: '16px 16px 12px', padding: '20px', borderRadius: 12,
        background: 'var(--bg)', textAlign: 'center',
      }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
          本地缓存占用
        </div>
        <div style={{
          fontSize: '2rem', fontWeight: 700,
          color: cacheBytes > 1024 * 1024 ? 'var(--primary)' : 'var(--text)',
        }}>
          {loading ? '...' : cacheStr}
        </div>
        <div style={{
          margin: '16px 0 12px', height: 6, borderRadius: 3,
          background: 'var(--body-bg)', overflow: 'hidden',
        }}>
          <div style={{
            height: '100%', borderRadius: 3, background: 'var(--primary)',
            width: loading ? '0%' : Math.min(cacheBytes > 0 ? 5 + (cacheBytes / 1024) * 10 : 5, 90) + '%',
            transition: 'width 0.5s ease',
          }} />
        </div>
        <div style={{ fontSize: '0.733rem', color: 'var(--text-secondary)' }}>
          {itemCount === 0 ? '暂无缓存数据' : `${itemCount} 个缓存项 · 可安全清理`}
        </div>
      </div>

      {/* 存储明细 */}
      <div className="settings-section-label">存储明细</div>
      <div className="settings-list">
        <div className="settings-item" style={{ justifyContent: 'space-between' }}>
          <div className="settings-item-left">
            <span className="settings-item-icon"><CacheIcon /></span>
            <div>
              <span>可清理缓存</span>
              <div style={{ fontSize: '0.733rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                浏览记录、临时数据等（{itemCount} 项）
              </div>
            </div>
          </div>
          <div className="settings-item-right">
            <span className="settings-badge">{loading ? '...' : cacheStr}</span>
          </div>
        </div>

        <div className="settings-divider" />

        <div className="settings-item" style={{ justifyContent: 'space-between' }}>
          <div className="settings-item-left">
            <span className="settings-item-icon"><DataIcon /></span>
            <div>
              <span>必要数据</span>
              <div style={{ fontSize: '0.733rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                登录信息、个人设置等（{preservedCount} 项）
              </div>
            </div>
          </div>
          <div className="settings-item-right">
            <span className="settings-badge" style={{ color: 'var(--text-secondary)' }}>
              {loading ? '...' : preservedStr}
            </span>
          </div>
        </div>
      </div>

      {/* 清理操作 */}
      <div className="settings-section-label">操作</div>
      <div className="settings-list">
        <div
          className="settings-item"
          onClick={() => itemCount > 0 && handleClearCache()}
          style={{ justifyContent: 'center', opacity: itemCount === 0 ? 0.4 : 1 }}
        >
          <span style={{
            color: clearing ? 'var(--text-secondary)' : 'var(--primary)',
            display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500,
          }}>
            {clearing && <Spinner />}
            {clearing ? '正在清理...' : '清理缓存数据'}
          </span>
        </div>
      </div>

      {/* 说明 */}
      <div style={{
        margin: '16px', padding: '12px 16px', borderRadius: 10,
        background: 'var(--body-bg)', fontSize: '0.733rem',
        color: 'var(--text-secondary)', lineHeight: 1.8,
      }}>
        <div style={{ fontWeight: 500, color: 'var(--text)', marginBottom: 4 }}>💡 说明</div>
        · 缓存数据是应用运行时产生的临时文件，清理不会影响你的笔记和设置<br />
        · 必要数据包含登录态和个人偏好，不会被清理<br />
        · 你发布的笔记图片保存在服务器上，不会受本地清理影响
      </div>

      {/* 确认弹窗 */}
      {showConfirm && (
        <>
          <div
            onClick={() => setShowConfirm(false)}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
              zIndex: 500, animation: 'fadeIn 0.2s',
            }}
          />
          <div style={{
            position: 'fixed', top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'var(--bg)', borderRadius: 14,
            zIndex: 501, width: 300, overflow: 'hidden',
            animation: 'fadeIn 0.25s',
          }}>
            <div style={{ padding: '24px 20px 16px', textAlign: 'center' }}>
              <div style={{ fontSize: '1.133rem', fontWeight: 600, color: 'var(--text)', marginBottom: 10 }}>
                清理缓存
              </div>
              <div style={{ fontSize: '0.867rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                将清除 {cacheStr} 的本地缓存数据（{itemCount} 项），不会影响你的笔记、图片和个人设置。
              </div>
            </div>
            <div style={{ display: 'flex', borderTop: '1px solid var(--border)' }}>
              <button
                onClick={() => setShowConfirm(false)}
                style={{
                  flex: 1, padding: '14px', border: 'none', background: 'transparent',
                  fontSize: '1rem', color: 'var(--text-secondary)', cursor: 'pointer',
                  borderRight: '1px solid var(--border)',
                }}
              >
                取消
              </button>
              <button
                onClick={confirmClear}
                style={{
                  flex: 1, padding: '14px', border: 'none', background: 'transparent',
                  fontSize: '1rem', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600,
                }}
              >
                确定清理
              </button>
            </div>
          </div>
          <style>{`@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
        </>
      )}
    </div>
  )
}
