import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getBindAccounts, bindAccount, unbindAccount,
  getDevices, removeDevice, deleteAccount
} from '../api'

export default function AccountSecurity() {
  const navigate = useNavigate()
  const [passwordSet, setPasswordSet] = useState(false)
  const [bindAccounts, setBindAccounts] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login?from=' + encodeURIComponent(window.location.pathname), { replace: true })
      return
    }
    loadAllData()
  }, [])

  const loadAllData = async () => {
    try {
      const bindRes = await getBindAccounts()
      if (bindRes.data.data) setBindAccounts(bindRes.data.data)
      const devRes = await getDevices()
      if (devRes.data.data) setDevices(devRes.data.data)
    } catch {}
  }

  // 处理 QQ 绑定
  const handleBindQQ = async () => {
    try {
      await bindAccount({ bindType: '3', openId: '', nickname: '', avatar: '' })
      const res = await getBindAccounts()
      if (res.data.data) setBindAccounts(res.data.data)
      alert('QQ绑定成功！')
    } catch {
      alert('操作失败，请重试')
    }
  }

  // 解绑
  const handleUnbind = async (bindType: number) => {
    if (!confirm('确定要解绑QQ账号吗？')) return
    try {
      await unbindAccount(bindType)
      const res = await getBindAccounts()
      if (res.data.data) setBindAccounts(res.data.data)
    } catch {
      alert('解绑失败')
    }
  }

  // 移除设备
  const handleRemoveDevice = async (deviceId: number) => {
    if (!confirm('确定要移除该设备吗？')) return
    try {
      await removeDevice(deviceId)
      const res = await getDevices()
      if (res.data.data) setDevices(res.data.data)
    } catch {
      alert('无法移除当前登录设备')
    }
  }

  // 注销账号
  const handleDeleteAccount = async () => {
    if (!confirm('注销后数据将无法恢复，确定要注销吗？')) return
    if (!confirm('再次确认：注销后所有笔记、收藏、关注等数据将被永久删除！\n确定继续？')) {
      return
    }
    try {
      await deleteAccount()
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      navigate('/login')
    } catch {
      alert('注销失败，请稍后重试')
    }
  }

  const formatTime = (timeStr: string) => {
    if (!timeStr) return ''
    const d = new Date(timeStr)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  const renderItem = (label: string, value: string | React.ReactNode, onClick?: () => void) => (
    <div className="settings-item" onClick={onClick} style={{ opacity: onClick ? 1 : 0.7, cursor: onClick ? 'pointer' : 'default' }}>
      <div className="settings-item-left">
        <span style={{ fontSize: 15 }}>{label}</span>
      </div>
      <div className="settings-item-right">
        <span className="settings-badge">{value}</span>
        {onClick && (
          <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        )}
      </div>
    </div>
  )

  return (
    <div className="settings-page">
      {/* 导航栏 */}
      <div className="settings-nav">
        <div className="settings-back" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2.2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span className="settings-title">账号与安全</span>
        <div style={{ width: 22 }} />
      </div>

      {/* 登录密码 */}
      <div className="settings-list">
        {renderItem('登录密码', passwordSet ? '已设置' : '未设置')}
      </div>

      {/* QQ账号绑定 */}
      <div className="settings-list" style={{ marginTop: 12 }}>
        {renderItem('QQ账号', bindAccounts.find(a => a.bindType === 3)?.openId ? '已绑定' : '未绑定',
          () => bindAccounts.find(a => a.bindType === 3)?.openId ? handleUnbind(3) : handleBindQQ())}
      </div>

      {/* 登录设备管理 */}
      <div className="settings-list" style={{ marginTop: 12 }}>
        <div className="settings-item" onClick={() => setShowLogoutConfirm(!showLogoutConfirm)} style={{ cursor: 'pointer' }}>
          <div className="settings-item-left">
            <span style={{ fontSize: 15 }}>登录设备管理</span>
          </div>
          <div className="settings-item-right">
            <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points={showLogoutConfirm ? "6 9 12 15 18 9" : "9 18 15 12 9 6"} />
            </svg>
          </div>
        </div>
        {showLogoutConfirm && devices.length > 0 && (
          <div style={{ padding: '8px 18px 14px', background: '#fafafa' }}>
            {devices.map((device) => (
              <div key={device.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 0', borderBottom: devices.indexOf(device) < devices.length - 1 ? '1px solid #eee' : 'none'
              }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>
                    {device.deviceName}
                    {device.isCurrent === 1 && <span style={{ fontSize: 11, color: 'var(--primary)', marginLeft: 6 }}>当前设备</span>}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {formatTime(String(device.lastActive))} · {device.loginIp || '未知IP'}
                  </div>
                </div>
                {device.isCurrent !== 1 && (
                  <button onClick={() => handleRemoveDevice(Number(device.id))} style={{
                    border: '1px solid #ddd', borderRadius: 4, background: '#fff',
                    padding: '3px 10px', fontSize: 12, color: '#666'
                  }}>移除</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 注销账号 */}
      <div className="settings-bottom" style={{ marginTop: 12, borderTop: 'none' }}>
        <button className="settings-btn-text settings-btn-danger" onClick={handleDeleteAccount}>注销账号</button>
      </div>
    </div>
  )
}
