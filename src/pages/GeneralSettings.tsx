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

export default function GeneralSettings() {
  const navigate = useNavigate()
  const [fontSize, setFontSize] = useState(0)   // -1=小, 0=默认(中), 1=大
  const [darkMode, setDarkMode] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login?from=' + encodeURIComponent(window.location.pathname), { replace: true })
      return
    }
    loadSettings()
    // 初始化深色模式（从 localStorage 或系统偏好读取）
    const savedDark = localStorage.getItem('darkMode')
    if (savedDark !== null) {
      setDarkMode(savedDark === '1')
      applyDarkMode(savedDark === '1')
    } else {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setDarkMode(systemDark)
      applyDarkMode(systemDark)
    }
  }, [])

  // 监听系统深色模式变化
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('darkMode')) {
        setDarkMode(e.matches)
        applyDarkMode(e.matches)
      }
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const loadSettings = async () => {
    try {
      const res = await getSettings()
      if (res.data.data) {
        setFontSize(res.data.data.fontSize ?? 0)
        setDarkMode(res.data.data.darkMode === 1)
        setAutoRefresh(res.data.data.autoRefresh !== 0)
      }
    } catch {}
  }

  const saveSetting = async (key: string, value: any) => {
    setLoading(true)
    try {
      await updateSettings({ [key]: value })
    } catch {}
    setLoading(false)
  }

  const handleFontSizeChange = async (newSize: number) => {
    setFontSize(newSize)
    applyFontSize(newSize)
    saveSetting('fontSize', newSize)
  }

  const handleDarkModeToggle = async (enabled: boolean) => {
    setDarkMode(enabled)
    applyDarkMode(enabled)
    localStorage.setItem('darkMode', enabled ? '1' : '0')
    saveSetting('darkMode', enabled ? 1 : 0)
  }

  const handleAutoRefreshToggle = async (enabled: boolean) => {
    setAutoRefresh(enabled)
    saveSetting('autoRefresh', enabled ? 1 : 0)
  }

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

      {/* 显示设置 */}
      <div className="settings-list" style={{ paddingTop: 8 }}>
        {/* 字体大小 */}
        <div className="settings-item"
             onClick={() => navigate('/settings/font-size')}
             style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>字体大小</span>
            <div className="settings-item-right">
              <span className="settings-badge">{fontSize === -1 ? '小' : fontSize === 0 ? '中' : '大'}</span>
              <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </div>
          {/* 字体预览 */}
          <div style={{ display: 'flex', gap: 12, marginTop: 10, paddingLeft: 4 }}>
            {[{ label: '小', size: -1 }, { label: '中', size: 0 }, { label: '大', size: 1 }].map(opt => (
              <div key={opt.size}
                onClick={(e) => { e.stopPropagation(); handleFontSizeChange(opt.size) }}
                style={{
                  flex: 1, textAlign: 'center', padding: '8px 0', border: `1.5px solid ${fontSize === opt.size ? 'var(--primary)' : '#e8e8e8'}`,
                  borderRadius: 6, color: fontSize === opt.size ? 'var(--primary)' : 'var(--text)',
                  fontSize: opt.size === -1 ? 13 : opt.size === 1 ? 17 : 15,
                  fontWeight: fontSize === opt.size ? 600 : 400, transition: 'all 0.2s', cursor: 'pointer'
                }}
              >
                {opt.label}
              </div>
            ))}
          </div>
        </div>

        <div className="settings-divider" />

        {/* 使用系统默认字体 */}
        <div className="settings-item">
          <span>使用系统默认字体</span>
          <Switch checked={false} onChange={() => alert('开发中')} />
        </div>

        <div className="settings-divider" />

        {/* 深色模式 */}
        <div className="settings-item"
             onClick={() => navigate('/settings/dark-mode')}
             style={{ justifyContent: 'space-between' }}>
          <span>深色模式</span>
          <Switch checked={darkMode} onChange={handleDarkModeToggle} />
        </div>

        <div className="settings-divider" />

        {/* 自动刷新 */}
        <div className="settings-item" style={{ justifyContent: 'space-between' }}>
          <div style={{ flex: 1 }}>
            <span>自动刷新</span>
          </div>
          <Switch checked={autoRefresh} onChange={handleAutoRefreshToggle} />
        </div>
        {autoRefresh && (
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', paddingLeft: 50, paddingBottom: 8 }}>
            开启后，较长时间返回首页将自动刷新
          </div>
        )}
      </div>

    </div>
  )
}

// 应用字体大小到根元素
function applyFontSize(size: number) {
  document.documentElement.style.setProperty('--base-font-size',
    size === -1 ? '14px' : size === 1 ? '17px' : '15px')
  document.body.style.fontSize = size === -1 ? '14px' : size === 1 ? '17px' : '15px'
}

// 应用深色模式
function applyDarkMode(enabled: boolean) {
  if (enabled) {
    document.documentElement.classList.add('dark')
    document.body.style.backgroundColor = '#111'
    document.body.style.color = '#e5e5e5'
  } else {
    document.documentElement.classList.remove('dark')
    document.body.style.backgroundColor = ''
    document.body.style.color = ''
  }
}
