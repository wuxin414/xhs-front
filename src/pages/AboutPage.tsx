import { useNavigate } from 'react-router-dom'

const APP_VERSION = 'v.1.0.0'
const COPYRIGHT = 'XHS Clone'

export default function AboutPage() {
  const navigate = useNavigate()

  const items = [
    { label: '检查更新', desc: `当前版本 ${APP_VERSION}`, action: () => alert('当前已是最新版本') },
    { label: '鼓励一下', desc: '', action: () => alert('感谢您的支持！') },
    { label: '用户协议', desc: '', action: () => alert('用户协议内容...') },
  ]

  return (
    <div className="settings-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* 导航栏 */}
      <div className="settings-nav">
        <div className="settings-back" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2.2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span className="settings-title">关于小红书</span>
        <div style={{ width: 22 }} />
      </div>

      {/* Logo 和版本号 */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '40px 20px 30px'
      }}>
        {/* 小红书 logo 文字 */}
        <span style={{
          fontSize: 36, fontWeight: 900,
          background: 'linear-gradient(135deg, #ff2442, #ff6b81)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: -1
        }}>小红书</span>

        {/* 版本号 */}
        <span style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 }}>
          {APP_VERSION}
        </span>
      </div>

      {/* 功能列表 */}
      <div className="settings-list">
        {items.map((item, i) => (
          <div key={i}>
            <div className="settings-item" onClick={item.action} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <span style={{ fontSize: 15 }}>{item.label}</span>
              </div>
              <div className="settings-item-right">
                {item.desc && <span className="settings-badge">{item.desc}</span>}
                <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>
            </div>
            {i < items.length - 1 && <div className="settings-divider" />}
          </div>
        ))}
      </div>

      {/* 中间占位，把版权推到底部 */}
      <div style={{ flex: 1 }} />

      {/* 底部版权信息 */}
      <div style={{
        textAlign: 'center',
        paddingBottom: 30,
        fontSize: 12,
        color: '#bbb'
      }}>
        <div style={{ marginBottom: 4 }}>{COPYRIGHT} 版权所有</div>
        <div>Copyright 2013-2026 XHS Clone, All Rights Reserved</div>
        <div style={{ marginTop: 8, color: '#999' }}>官方热线：9501-3888</div>
      </div>
    </div>
  )
}


