import { useState, FormEvent } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { login, getUserInfo } from '../api'
import { saveCurrentAccount } from './SwitchAccount'
import Toast from '../components/Toast'

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      setToast('请输入用户名和密码')
      return
    }

    setLoading(true)
    try {
      const res = await login({ username: username.trim(), password })
      const token = res.data.data
      localStorage.setItem('token', token)

      const userRes = await getUserInfo()
      const user = userRes.data.data
      localStorage.setItem('user', JSON.stringify(user))
      saveCurrentAccount() // 保存到多账号列表
      window.dispatchEvent(new CustomEvent('userChanged')) // 通知其他组件更新用户信息

      setToast('登录成功')
      // 登录成功后跳回来源页面，没有则回首页
      const from = searchParams.get('from')
      setTimeout(() => navigate(from || '/', { replace: true }), 500)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '登录失败'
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
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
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
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>欢迎回来</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>登录你的小红书账号</p>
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
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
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
              '登 录'
            )}
          </button>
        </form>

        <p
          style={{
            textAlign: 'center',
            marginTop: 32,
            fontSize: 14,
            color: 'var(--text-secondary)',
          }}
        >
          还没有账号？
          <Link to="/register" style={{ color: 'var(--primary)', marginLeft: 4, fontWeight: 600 }}>
            立即注册
          </Link>
        </p>
      </div>
    </div>
  )
}
