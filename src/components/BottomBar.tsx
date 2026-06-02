import { useNavigate, useLocation } from 'react-router-dom'

// ========== 图标组件 ==========
const HomeIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

const ShopIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" width="22" height="22">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)

const MsgIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? '0' : '2'}>
    {active ? (
      <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
    ) : (
      <>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        <circle cx="12" cy="10" r="1" fill="currentColor" />
        <circle cx="8" cy="10" r="1" fill="currentColor" />
        <circle cx="16" cy="10" r="1" fill="currentColor" />
      </>
    )}
  </svg>
)

const UserIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

// ========== 底部导航栏 ==========
export default function BottomBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const path = location.pathname

  const tabs = [
    { path: '/', label: '首页', Icon: HomeIcon },
    { path: '/market', label: '市集', Icon: ShopIcon },
    { path: '/publish', label: '', isPublish: true },
    { path: '/messages', label: '消息', Icon: MsgIcon, hasDot: true },
    { path: '/profile', label: '我', Icon: UserIcon },
  ]

  return (
    <div className="bottom-bar">
      {tabs.map((tab) => {
        if (tab.isPublish) {
          return (
            <div
              key="publish"
              className="bottom-bar-publish"
              onClick={() => navigate('/publish')}
            >
              <PlusIcon />
            </div>
          )
        }

        const isActive =
          tab.path === '/'
            ? path === '/'
            : path.startsWith(tab.path)

        const Icon = tab.Icon!

        return (
          <div
            key={tab.path}
            className={`bottom-bar-item ${isActive ? 'active' : ''} ${tab.hasDot && !isActive ? 'msg-badge-dot' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            <Icon active={isActive} />
            <span>{tab.label}</span>
          </div>
        )
      })}
    </div>
  )
}
