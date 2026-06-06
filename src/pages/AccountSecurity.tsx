import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getBindAccounts, bindAccount, unbindAccount,
  getDevices, removeDevice, deleteAccount,
  checkPasswordStatus, setPassword, changePassword
} from '../api'

export default function AccountSecurity() {
  const navigate = useNavigate()
  const [passwordSet, setPasswordSet] = useState(false)
  const [bindAccounts, setBindAccounts] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  // 密码弹窗状态
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [passwordModalMode, setPasswordModalMode] = useState<'set' | 'change'>('set')
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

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
      // 检查密码状态
      const pwdRes = await checkPasswordStatus()
      if (pwdRes.data.data) setPasswordSet(pwdRes.data.data.hasPassword)
    } catch {}
    try {
      const bindRes = await getBindAccounts()
      if (bindRes.data.data) setBindAccounts(bindRes.data.data)
    } catch {}
    try {
      const devRes = await getDevices()
      if (devRes.data.data) setDevices(devRes.data.data)
    } catch {}
  }

  // 打开密码设置/修改弹窗
  const openPasswordModal = () => {
    setOldPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setPasswordError('')
    setPasswordLoading(false)
    setPasswordModalMode(passwordSet ? 'change' : 'set')
    setShowPasswordModal(true)
  }

  // 提交密码
  const handlePasswordSubmit = async () => {
    setPasswordError('')

    if (!newPassword || newPassword.length < 6 || newPassword.length > 20) {
      setPasswordError('密码长度需为6-20位')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的密码不一致')
      return
    }
    if (passwordModalMode === 'change' && !oldPassword) {
      setPasswordError('请输入旧密码')
      return
    }

    setPasswordLoading(true)
    try {
      if (passwordModalMode === 'set') {
        await setPassword(newPassword)
        alert('密码设置成功！')
        setPasswordSet(true)
      } else {
        await changePassword(oldPassword, newPassword)
        alert('密码修改成功！')
      }
      setShowPasswordModal(false)
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || '操作失败'
      setPasswordError(msg)
    } finally {
      setPasswordLoading(false)
    }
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
        {renderItem('登录密码', passwordSet ? '已设置' : '未设置', openPasswordModal)}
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
            <span className="settings-badge">{devices.length}台</span>
            <svg className="settings-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points={showLogoutConfirm ? "6 9 12 15 18 9" : "9 18 15 12 9 6"} />
            </svg>
          </div>
        </div>
        {showLogoutConfirm && (
          <div style={{ padding: devices.length > 0 ? '8px 18px 14px' : '16px 18px', background: '#fafafa' }}>
            {devices.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#bbb', fontSize: 13, padding: '8px 0' }}>
                暂无设备记录，登录后自动记录
              </div>
            ) : (
              devices.map((device) => (
                <div key={device.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 0', borderBottom: devices.indexOf(device) < devices.length - 1 ? '1px solid #eee' : 'none'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {/* 设备图标 */}
                    <div style={{
                      width: 36, height: 36, borderRadius: 8,
                      background: device.isCurrent === 1 ? '#fff0f0' : '#f0f0f0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {getDeviceIcon(device.deviceName)}
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>
                        {device.deviceName}
                        {device.isCurrent === 1 && (
                          <span style={{
                            fontSize: 10, color: '#fff', background: 'var(--primary, #ff2442)',
                            padding: '1px 6px', borderRadius: 3, marginLeft: 6
                          }}>当前</span>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: '#999', marginTop: 2 }}>
                        {device.loginIp || '未知IP'} · {formatTime(String(device.lastActive))}
                      </div>
                    </div>
                  </div>
                  {device.isCurrent !== 1 && (
                    <button onClick={() => handleRemoveDevice(Number(device.id))} style={{
                      border: '1px solid #ddd', borderRadius: 6, background: '#fff',
                      padding: '4px 12px', fontSize: 12, color: '#ff2442', cursor: 'pointer'
                    }}>移除</button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 注销账号 */}
      <div className="settings-bottom" style={{ marginTop: 12, borderTop: 'none' }}>
        <button className="settings-btn-text settings-btn-danger" onClick={handleDeleteAccount}>注销账号</button>
      </div>

      {/* 密码设置/修改弹窗 */}
      {showPasswordModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }} onClick={() => setShowPasswordModal(false)}>
          <div style={{
            background: '#fff', borderRadius: 12, width: '320px', maxWidth: '90vw',
            padding: '24px 20px 20px'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 600, textAlign: 'center' }}>
              {passwordModalMode === 'set' ? '设置登录密码' : '修改登录密码'}
            </h3>

            {passwordModalMode === 'change' && (
              <input
                type="password"
                placeholder="请输入旧密码"
                value={oldPassword}
                onChange={e => { setOldPassword(e.target.value); setPasswordError('') }}
                style={inputStyle}
              />
            )}

            <input
              type="password"
              placeholder="请输入新密码（6-20位）"
              value={newPassword}
              onChange={e => { setNewPassword(e.target.value); setPasswordError('') }}
              style={inputStyle}
            />

            <input
              type="password"
              placeholder="请再次输入新密码"
              value={confirmPassword}
              onChange={e => { setConfirmPassword(e.target.value); setPasswordError('') }}
              style={inputStyle}
            />

            {passwordError && (
              <div style={{ color: '#ff2442', fontSize: 13, marginBottom: 12, textAlign: 'center' }}>
                {passwordError}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
              <button
                onClick={() => setShowPasswordModal(false)}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 8,
                  border: '1px solid #ddd', background: '#f5f5f5',
                  fontSize: 15, color: '#666', cursor: 'pointer'
                }}
              >取消</button>
              <button
                onClick={handlePasswordSubmit}
                disabled={passwordLoading}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 8,
                  border: 'none', background: 'var(--primary, #ff2442)',
                  fontSize: 15, color: '#fff', cursor: passwordLoading ? 'not-allowed' : 'pointer',
                  opacity: passwordLoading ? 0.7 : 1
                }}
              >{passwordLoading ? '处理中...' : '确定'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** 根据设备名称返回对应图标 */
function getDeviceIcon(deviceName: string): React.ReactNode {
  const name = (deviceName || '').toLowerCase()
  const iconStyle = { width: 20, height: 20, stroke: '#666', fill: 'none', strokeWidth: 1.8 }

  if (name.includes('iphone') || name.includes('apple')) {
    return (
      <svg viewBox="0 0 24 24" {...iconStyle} stroke="currentColor">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
      </svg>
    )
  }
  if (name.includes('android')) {
    return (
      <svg viewBox="0 0 24 24" {...iconStyle} stroke="currentColor">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
      </svg>
    )
  }
  if (name.includes('windows') || name.includes('pc')) {
    return (
      <svg viewBox="0 0 24 24" {...iconStyle} stroke="currentColor">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    )
  }
  if (name.includes('mac')) {
    return (
      <svg viewBox="0 0 24 24" {...iconStyle} stroke="currentColor">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    )
  }
  // 默认手机图标
  return (
    <svg viewBox="0 0 24 24" {...iconStyle} stroke="currentColor">
      <rect x="5" y="2" width="14" height="20" rx="3" />
      <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
    </svg>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 14px',
  marginBottom: 12,
  borderRadius: 8,
  border: '1px solid #e0e0e0',
  fontSize: 15,
  outline: 'none',
  boxSizing: 'border-box',
  background: '#fafafa',
}
