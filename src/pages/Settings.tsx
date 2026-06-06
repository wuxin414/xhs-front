import { useNavigate } from 'react-router-dom'

// 菜单项图标
const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
)

const SettingsIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </svg>
)

const BellIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </svg>
)

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
  </svg>
)

const InfoIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
)

interface SettingItem {
  icon: React.ReactNode
  label: string
  badge?: string
  action: () => void
}

export default function Settings() {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.dispatchEvent(new CustomEvent('userChanged'))
    navigate('/login')
  }

  const handleDeveloping = () => {
    // 功能开发中提示
  }

  const items: SettingItem[] = [
    { icon: <UserIcon />, label: '账号与安全', action: () => navigate('/settings/account') },
    { icon: <SettingsIcon />, label: '通用设置', action: () => navigate('/settings/general') },
    { icon: <BellIcon />, label: '通知设置', action: handleDeveloping },
  ]

  const items2: SettingItem[] = [
    { icon: <TrashIcon />, label: '存储空间', badge: '管理存储', action: () => navigate('/settings/storage') },
  ]

  const items3: SettingItem[] = [
    { icon: <InfoIcon />, label: '关于小红书', action: () => navigate('/settings/about') },
  ]

  const renderItem = (item: SettingItem) => (
    <div className="settings-item" onClick={item.action}>
      <div className="settings-item-left">
        <span className="settings-item-icon">{item.icon}</span>
        <span>{item.label}</span>
      </div>
      <div className="settings-item-right">
        {item.badge && <span className="settings-badge">{item.badge}</span>}
        <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </div>
    </div>
  )

  return (
    <div className="settings-page">
      {/* 顶部导航栏 */}
      <div className="settings-nav">
        <div className="settings-back" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2.2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span className="settings-title">设置</span>
        <div style={{ width: 22 }} /> {/* 占位保持标题居中 */}
      </div>

      {/* 设置列表 */}
      <div className="settings-list">
        {items.map((item, i) => (
          <div key={i}>
            {renderItem(item)}
            {i < items.length - 1 && i === Math.floor(items.length / 2) && <div className="settings-gap" />}
            {(i < items.length - 1 && i !== Math.floor(items.length / 2)) && <div className="settings-divider" />}
          </div>
        ))}
      </div>

      <div className="settings-list">
        {items2.map((item, i) => (
          <div key={i}>
            {renderItem(item)}
            {i < items2.length - 1 && <div className="settings-divider" />}
          </div>
        ))}
      </div>

      <div className="settings-list">
        {items3.map((item, i) => (
          <div key={i}>
            {renderItem(item)}
            {i < items3.length - 1 && <div className="settings-divider" />}
          </div>
        ))}
      </div>

      {/* 底部操作 */}
      <div className="settings-bottom">
        <button className="settings-btn-text" onClick={() => navigate('/switch-account')}>切换账号</button>
        <div className="settings-divider" />
        <button className="settings-btn-text settings-btn-danger" onClick={handleLogout}>退出登录</button>
      </div>

      {/* 开发中提示 Toast */}
      <SettingsToast message="功能正在开发中，敬请期待~" visible={false} />
    </div>
  )
}

function SettingsToast({ message, visible }: { message: string; visible: boolean }) {
  if (!visible) return null
  return (
    <div className="settings-toast">{message}</div>
  )
}
