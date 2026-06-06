import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSettings, updateSettings } from '../api'

// Switch 开关组件
const Switch = ({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) => (
  <div
    onClick={() => onChange(!checked)}
    style={{
      width: 44, height: 24, borderRadius: 12,
      background: checked ? 'var(--primary)' : '#e0e0e0',
      position: 'relative', cursor: 'pointer', transition: 'background 0.2s',
      flexShrink: 0
    }}
  >
    <div style={{
      position: 'absolute', top: 2, left: checked ? 22 : 2,
      width: 20, height: 20, borderRadius: '50%',
      background: '#fff',
      boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
      transition: 'left 0.2s'
    }} />
  </div>
)

// 字体大小映射
const FONT_SIZE_MAP: Record<number, { label: string; px: string; desc: string }> = {
  '-1': { label: '小', px: '14px', desc: '适合屏幕较大或喜欢小字' },
  '0': { label: '中', px: '15px', desc: '默认大小，适合大多数用户' },
  '1': { label: '大', px: '17px', desc: '适合视力不佳或喜欢大字' },
}

const FONT_OPTIONS = [
  { label: '小', size: -1, previewPx: '14px' },
  { label: '中', size: 0, previewPx: '15px' },
  { label: '大', size: 1, previewPx: '17px' },
]

export default function GeneralSettings() {
  const navigate = useNavigate()
  const [fontSize, setFontSize] = useState(0)          // -1=小, 0=默认(中), 1=大
  const [darkMode, setDarkMode] = useState(false)
  const [useSystemFont, setUseSystemFont] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [loading, setLoading] = useState(false)
  const [showFontSheet, setShowFontSheet] = useState(false)
  const [previewFontSize, setPreviewFontSize] = useState<number | null>(null)  // 预览中的字体大小

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login?from=' + encodeURIComponent(window.location.pathname), { replace: true })
      return
    }
    initSettings()
  }, [])

  // 监听系统深色模式变化
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      if (localStorage.getItem('darkModeUserSet') !== '1') {
        setDarkMode(e.matches)
        applyDarkMode(e.matches)
      }
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const initSettings = async () => {
    // 先从 localStorage 快速恢复（避免闪烁）
    restoreFromLocal()

    // 再从后端同步（所有设置均以 localStorage 为准，后端仅做同步不覆盖本地状态）
    try {
      const res = await getSettings()
      if (res.data.data) {
        const s = res.data.data

        // 字体大小：以 localStorage 为准
        const localFontSize = localStorage.getItem('fontSize')
        const resolvedFontSize = localFontSize !== null ? parseInt(localFontSize, 10) : (s.fontSize ?? 0)
        setFontSize(resolvedFontSize)
        applyFontSize(resolvedFontSize)

        // 系统默认字体：以 localStorage 为准
        const localUseSystemFont = localStorage.getItem('useSystemFont')
        const resolvedUseSystemFont = localUseSystemFont !== null ? localUseSystemFont === '1' : s.useSystemFont !== 0
        setUseSystemFont(resolvedUseSystemFont)
        applySystemFont(resolvedUseSystemFont)

        // 自动刷新：以 localStorage 为准
        const localAutoRefresh = localStorage.getItem('autoRefresh')
        const resolvedAutoRefresh = localAutoRefresh !== null ? localAutoRefresh === '1' : s.autoRefresh !== 0
        setAutoRefresh(resolvedAutoRefresh)

        // 深色模式：以 localStorage 为准
        const localDark = localStorage.getItem('darkMode')
        const isDark = localDark !== null ? localDark === '1' : s.darkMode === 1
        setDarkMode(isDark)
        applyDarkMode(isDark)

        // 同步 localStorage（保留本地已确定的值）
        localStorage.setItem('fontSize', String(resolvedFontSize))
        localStorage.setItem('useSystemFont', resolvedUseSystemFont ? '1' : '0')
        localStorage.setItem('autoRefresh', resolvedAutoRefresh ? '1' : '0')
        localStorage.setItem('darkMode', isDark ? '1' : '0')
      }
    } catch {
      // 后端失败时使用 localStorage 恢复的值
    }
  }

  // 从 localStorage 快速恢复
  const restoreFromLocal = () => {
    const savedDark = localStorage.getItem('darkMode')
    if (savedDark !== null) {
      const isDark = savedDark === '1'
      setDarkMode(isDark)
      applyDarkMode(isDark)
    } else {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setDarkMode(systemDark)
      applyDarkMode(systemDark)
    }

    const savedFontSize = localStorage.getItem('fontSize')
    if (savedFontSize !== null) {
      const size = parseInt(savedFontSize, 10)
      setFontSize(size)
      applyFontSize(size)
    }

    const savedUseSystemFont = localStorage.getItem('useSystemFont')
    if (savedUseSystemFont !== null) {
      const use = savedUseSystemFont === '1'
      setUseSystemFont(use)
      applySystemFont(use)
    }

    const savedAutoRefresh = localStorage.getItem('autoRefresh')
    if (savedAutoRefresh !== null) {
      setAutoRefresh(savedAutoRefresh === '1')
    }
  }

  const saveSetting = async (key: string, value: any) => {
    setLoading(true)
    try {
      await updateSettings({ [key]: value })
    } catch { /* 静默处理 */ }
    setLoading(false)
  }

  // ===== 字体大小：面板内仅预览，不保存 =====
  const handleFontOptionClick = (newSize: number) => {
    setPreviewFontSize(newSize)
    // 实时预览：临时应用字体大小
    applyFontSize(newSize)
  }

  // 点击"确定"才真正保存
  const handleFontConfirm = () => {
    const newSize = previewFontSize ?? fontSize
    setFontSize(newSize)
    applyFontSize(newSize)
    localStorage.setItem('fontSize', String(newSize))
    saveSetting('fontSize', newSize)
    setPreviewFontSize(null)
    setShowFontSheet(false)
  }

  // 点击"取消"恢复原来的字体大小
  const handleFontCancel = () => {
    applyFontSize(fontSize)  // 恢复为当前已保存的大小
    setPreviewFontSize(null)
    setShowFontSheet(false)
  }

  // ===== 使用系统默认字体 =====
  const handleSystemFontToggle = (enabled: boolean) => {
    setUseSystemFont(enabled)
    applySystemFont(enabled)
    localStorage.setItem('useSystemFont', enabled ? '1' : '0')
    saveSetting('useSystemFont', enabled ? 1 : 0)
  }

  // ===== 深色模式 =====
  const handleDarkModeToggle = (enabled: boolean) => {
    setDarkMode(enabled)
    applyDarkMode(enabled)
    localStorage.setItem('darkMode', enabled ? '1' : '0')
    localStorage.setItem('darkModeUserSet', '1')
    saveSetting('darkMode', enabled ? 1 : 0)
  }

  // ===== 自动刷新 =====
  const handleAutoRefreshToggle = (enabled: boolean) => {
    setAutoRefresh(enabled)
    localStorage.setItem('autoRefresh', enabled ? '1' : '0')
    saveSetting('autoRefresh', enabled ? 1 : 0)
  }

  // 当前预览中的字体大小（用于面板显示）
  const displayFontSize = previewFontSize ?? fontSize

  return (
    <div className="settings-page">
      {/* 导航栏 */}
      <div className="settings-nav">
        <div className="settings-back" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2.2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span className="settings-title">通用设置</span>
        <div style={{ width: 22 }} />
      </div>

      {/* ===== 显示设置 ===== */}
      <div className="settings-section-label">显示</div>
      <div className="settings-list">
        {/* 字体大小 */}
        <div className="settings-item"
             onClick={() => { setPreviewFontSize(null); setShowFontSheet(true) }}
             style={{ justifyContent: 'space-between' }}>
          <span>字体大小</span>
          <div className="settings-item-right">
            <span className="settings-badge">{FONT_SIZE_MAP[String(fontSize)]?.label || '中'}</span>
            <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </div>

        <div className="settings-divider" />

        {/* 使用系统默认字体 */}
        <div className="settings-item" style={{ justifyContent: 'space-between' }}>
          <div style={{ flex: 1 }}>
            <span>使用系统默认字体</span>
            <div style={{ fontSize: '0.733rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              开启后，页面字体将跟随系统字体设置
            </div>
          </div>
          <Switch checked={useSystemFont} onChange={handleSystemFontToggle} />
        </div>

        <div className="settings-divider" />

        {/* 深色模式 */}
        <div className="settings-item" style={{ justifyContent: 'space-between' }}>
          <div style={{ flex: 1 }}>
            <span>深色模式</span>
            <div style={{ fontSize: '0.733rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {darkMode ? '已开启深色模式' : '使用浅色主题'}
            </div>
          </div>
          <Switch checked={darkMode} onChange={handleDarkModeToggle} />
        </div>
      </div>

      {/* ===== 浏览设置 ===== */}
      <div className="settings-section-label">浏览</div>
      <div className="settings-list">
        {/* 自动刷新 */}
        <div className="settings-item" style={{ justifyContent: 'space-between' }}>
          <div style={{ flex: 1 }}>
            <span>自动刷新</span>
            <div style={{ fontSize: '0.733rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              开启后，较长时间返回首页将自动刷新
            </div>
          </div>
          <Switch checked={autoRefresh} onChange={handleAutoRefreshToggle} />
        </div>
      </div>

      {/* ===== 字体大小选择面板 ===== */}
      {showFontSheet && (
        <>
          {/* 遮罩 */}
          <div
            onClick={handleFontCancel}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
              zIndex: 500, animation: 'fadeIn 0.2s'
            }}
          />

          {/* 面板 */}
          <div style={{
            position: 'fixed', bottom: 0, left: 0, right: 0,
            background: 'var(--bg)', borderRadius: '16px 16px 0 0',
            zIndex: 501, padding: '8px 0 24px',
            animation: 'slideUp 0.25s ease-out',
            maxWidth: 'var(--max-width)', margin: '0 auto',
          }}>
            {/* 手柄 */}
            <div style={{
              width: 36, height: 4, borderRadius: 2,
              background: 'var(--border)', margin: '8px auto 16px'
            }} />

            <div style={{ padding: '0 20px', marginBottom: 16 }}>
              <div style={{ fontSize: '1.133rem', fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>字体大小</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {FONT_SIZE_MAP[String(displayFontSize)]?.desc || '调整字体显示大小'}
              </div>
            </div>

            {/* 预览区域 */}
            <div style={{
              margin: '0 20px 12px', padding: 16,
              background: 'var(--body-bg)', borderRadius: 10,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                预览效果
              </div>
              <div style={{
                fontSize: displayFontSize === -1 ? '14px' : displayFontSize === 1 ? '17px' : '15px',
                color: 'var(--text)', lineHeight: 1.6,
                transition: 'font-size 0.2s'
              }}>
                这是一段预览文字，用来展示当前字体大小。
                <br />
                你可以选择下方合适的大小。
              </div>
            </div>

            {/* 选项按钮 */}
            <div style={{ display: 'flex', gap: 12, padding: '0 20px' }}>
              {FONT_OPTIONS.map(opt => (
                <div key={opt.size}
                  onClick={() => handleFontOptionClick(opt.size)}
                  style={{
                    flex: 1, textAlign: 'center', padding: '12px 0',
                    border: `2px solid ${displayFontSize === opt.size ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 10, cursor: 'pointer',
                    background: displayFontSize === opt.size ? 'rgba(255,36,66,0.05)' : 'transparent',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{
                    fontSize: '1.133rem', fontWeight: 600,
                    color: displayFontSize === opt.size ? 'var(--primary)' : 'var(--text)',
                    marginBottom: 4
                  }}>
                    {opt.label}
                  </div>
                  <div style={{
                    fontSize: '0.8rem',
                    color: displayFontSize === opt.size ? 'var(--primary)' : 'var(--text-secondary)'
                  }}>
                    {opt.previewPx}
                  </div>
                </div>
              ))}
            </div>

            {/* 确定 + 取消按钮 */}
            <div style={{ display: 'flex', gap: 12, padding: '12px 20px 0' }}>
              <button
                onClick={handleFontCancel}
                style={{
                  flex: 1, padding: '12px', borderRadius: 10,
                  background: 'var(--body-bg)', border: 'none',
                  fontSize: '1rem', color: 'var(--text)', cursor: 'pointer',
                  fontWeight: 500
                }}
              >
                取消
              </button>
              <button
                onClick={handleFontConfirm}
                style={{
                  flex: 1, padding: '12px', borderRadius: 10,
                  background: 'var(--primary)', border: 'none',
                  fontSize: '1rem', color: '#fff', cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                确定
              </button>
            </div>
          </div>

          {/* 动画样式 */}
          <style>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
          `}</style>
        </>
      )}
    </div>
  )
}

// ===== 全局应用函数 =====

/** 应用字体大小 — 设置 html 根元素 font-size（rem 基准值） */
function applyFontSize(size: number) {
  const px = size === -1 ? '14px' : size === 1 ? '17px' : '15px'
  document.documentElement.style.fontSize = px
}

/** 应用深色模式 */
function applyDarkMode(enabled: boolean) {
  if (enabled) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}

/** 应用系统默认字体设置 */
function applySystemFont(enabled: boolean) {
  if (enabled) {
    document.body.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
  } else {
    document.body.style.fontFamily = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif'
  }
}
