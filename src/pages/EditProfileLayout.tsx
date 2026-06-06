import { useNavigate } from 'react-router-dom'
import EditProfile from './EditProfile'

export default function EditProfileLayout() {
  const navigate = useNavigate()
  return (
    <div className="app-container">
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'var(--white)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        height: 50,
        padding: '0 4px',
      }}>
        <div
          onClick={() => navigate(-1)}
          style={{
            width: 44,
            height: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span style={{ fontSize: 17, fontWeight: 600, color: 'var(--text)' }}>
          编辑资料
        </span>
      </div>
      <div className="page-content">
        <EditProfile />
      </div>
    </div>
  )
}
