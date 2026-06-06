import { useState, FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register } from '../api'
import Toast from '../components/Toast'

export default function Register() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!username.trim()) {
      setToast('请输入用户名')
      return
    }
    if (!nickname.trim()) {
      setToast('请输入昵称')
      return
    }
    if (!password.trim()) {
      setToast('请输入密码')
      return
    }
    if (password.length < 6) {
      setToast('密码至少6位')
      return
    }
    if (password !== confirmPassword) {
      setToast('两次密码不一致')
      return
    }

    setLoading(true)
    try {
      await register({ username: username.trim(), nickname: nickname.trim(), password })
      setToast('注册成功，请登录')
      setTimeout(() => navigate('/login'), 800)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '注册失败'
      setToast(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      <div style={{ paddingTop: 20 }}>
        {/* Logo / 品牌区域 */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #ff2442, #ff5a72)',
            margin: '0 auto 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <span style={{ color: '#fff', fontSize: 28, fontWeight: 700 }}>红</span>
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>创建账号</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>加入小红书，标记你的生活</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <input
              className="input-field"
              type="text"
              placeholder="请输入用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              style={{ borderRadius: 10 }}
            />
          </div>

          <div className="input-group">
            <input
              className="input-field"
              type="text"
              placeholder="请输入昵称（显示名称）"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              style={{ borderRadius: 10 }}
            />
          </div>

          <div className="input-group">
            <input
              className="input-field"
              type="password"
              placeholder="请设置密码（至少6位）"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              style={{ borderRadius: 10 }}
            />
          </div>

          <div className="input-group">
            <input
              className="input-field"
              type="password"
              placeholder="请再次输入密码"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              style={{ borderRadius: 10 }}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
            style={{ marginTop: 8, height: 46, borderRadius: 23 }}
          >
            {loading ? (
              <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
            ) : (
              '注 册'
            )}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: 'var(--text-secondary)' }}>
          已有账号？
          <Link to="/login" style={{ color: 'var(--primary)', marginLeft: 4, fontWeight: 600 }}>
            立即登录
          </Link>
        </p>
      </div>
    </div>
  )
}
