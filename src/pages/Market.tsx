export default function Market() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 120,
        color: 'var(--text-secondary)',
      }}
    >
      <svg viewBox="0 0 120 120" width="80" height="80" style={{ marginBottom: 20, opacity: 0.4 }}>
        <rect x="20" y="30" width="80" height="60" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
        <line x1="20" y1="48" x2="100" y2="48" stroke="currentColor" strokeWidth="3" />
        <circle cx="50" cy="72" r="6" fill="currentColor" />
        <rect x="65" y="66" width="12" height="12" rx="2" fill="currentColor" />
      </svg>
      <p style={{ fontSize: 16, marginBottom: 8, color: 'var(--text)' }}>该功能正在施工中</p>
      <p style={{ fontSize: 13 }}>敬请期待...</p>
    </div>
  )
}
