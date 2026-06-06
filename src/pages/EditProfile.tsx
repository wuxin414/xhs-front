import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUserInfo, updateProfile, uploadAvatar, getImageUrl } from '../api'
import type { User } from '../types'
import Toast from '../components/Toast'
import { saveCurrentAccount } from './SwitchAccount'

export default function EditProfile() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState('')

  // 表单状态
  const [nickname, setNickname] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) {
      navigate('/login')
      return
    }
    getUserInfo()
      .then((res) => {
        const u = res.data.data
        setUser(u)
        setNickname(u.nickname || '')
        setBio(u.bio || '')
        setAvatarUrl(u.avatar)
      })
      .catch(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
      })
      .finally(() => setLoading(false))
  }, [token, navigate])

  // 选择头像
  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  // 上传头像
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setToast('请选择图片文件')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setToast('图片大小不能超过10MB')
      return
    }

    setUploading(true)
    try {
      const res = await uploadAvatar(file)
      const url = res.data.data
      setAvatarUrl(url)
      setToast('头像已更新')
    } catch {
      setToast('头像上传失败')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  // 保存资料
  const handleSave = async () => {
    if (!nickname.trim()) {
      setToast('昵称不能为空')
      return
    }
    setSaving(true)
    try {
      await updateProfile({ nickname: nickname.trim(), bio: bio.trim() })
      // 更新本地存储
      const cached = localStorage.getItem('user')
      if (cached) {
        const parsed = JSON.parse(cached)
        parsed.nickname = nickname.trim()
        parsed.bio = bio.trim()
        if (avatarUrl) parsed.avatar = avatarUrl
        localStorage.setItem('user', JSON.stringify(parsed))
      }
      // 同步更新 xhs_accounts 中的头像和昵称，保持切换账号页面与个人资料一致
      saveCurrentAccount()
      window.dispatchEvent(new CustomEvent('userChanged'))
      setToast('保存成功')
      setTimeout(() => navigate('/profile'), 600)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '保存失败，请重试'
      setToast(msg)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="loading-spinner" style={{ paddingTop: 60 }}>
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--body-bg)', paddingBottom: 40 }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      {/* 隐藏的文件选择 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleAvatarChange}
      />

      {/* 头像区域 */}
      <div
        style={{
          background: 'var(--white)',
          padding: '24px 16px',
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          onClick={handleAvatarClick}
          style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            cursor: 'pointer',
            position: 'relative',
            background: 'var(--border)',
            overflow: 'hidden',
          }}
        >
          {avatarUrl ? (
            <img
              src={getImageUrl(avatarUrl)}
              alt="头像"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
                const parent = (e.target as HTMLImageElement).parentElement
                if (parent) {
                  const fb = parent.querySelector('.edit-fallback') as HTMLElement
                  if (fb) fb.style.display = 'flex'
                }
              }}
            />
          ) : null}
          <div
            className="edit-fallback"
            style={{
              display: avatarUrl ? 'none' : 'flex',
              width: '100%',
              height: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            {uploading ? (
              <div className="spinner" style={{ width: 24, height: 24, borderWidth: 2 }} />
            ) : (
              nickname?.charAt(0)?.toUpperCase() || 'U'
            )}
          </div>
          {/* 相机图标覆盖层 */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 28,
              background: 'rgba(0,0,0,0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </div>
        </div>
        <p style={{ marginTop: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
          点击修改头像
        </p>
      </div>

      {/* 表单区域 */}
      <div style={{ background: 'var(--white)', marginTop: 8, padding: '0 16px' }}>
        {/* 昵称 */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '14px 0',
          borderBottom: '1px solid var(--border)',
        }}>
          <span style={{
            width: 56,
            fontSize: 15,
            color: 'var(--text)',
            flexShrink: 0,
          }}>昵称</span>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="请输入昵称"
            maxLength={20}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: 15,
              color: 'var(--text)',
              textAlign: 'right',
              background: 'transparent',
            }}
          />
        </div>

        {/* 小红书号（只读） */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '14px 0',
          borderBottom: '1px solid var(--border)',
        }}>
          <span style={{
            width: 56,
            fontSize: 15,
            color: 'var(--text)',
            flexShrink: 0,
          }}>小红书号</span>
          <span style={{
            flex: 1,
            textAlign: 'right',
            fontSize: 15,
            color: 'var(--text-secondary)',
          }}>
            {user ? String(user.id).padStart(9, '0') : ''}
          </span>
        </div>

        {/* 简介 */}
        <div style={{
          display: 'flex',
          padding: '14px 0',
          borderBottom: '1px solid var(--border)',
        }}>
          <span style={{
            width: 56,
            fontSize: 15,
            color: 'var(--text)',
            flexShrink: 0,
            paddingTop: 4,
          }}>简介</span>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="介绍一下你自己吧"
            maxLength={100}
            rows={4}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: 15,
              color: 'var(--text)',
              textAlign: 'right',
              resize: 'none',
              background: 'transparent',
              fontFamily: 'inherit',
              lineHeight: 1.6,
            }}
          />
        </div>

        {/* 字数提示 */}
        <div style={{
          textAlign: 'right',
          fontSize: 12,
          color: 'var(--text-secondary)',
          padding: '6px 0 10px',
        }}>
          {bio.length}/100
        </div>
      </div>

      {/* 保存按钮 */}
      <div style={{ padding: '24px 16px' }}>
        <button
          className="btn btn-primary btn-block"
          onClick={handleSave}
          disabled={saving}
          style={{
            height: 46,
            fontSize: 16,
            fontWeight: 600,
            borderRadius: 23,
          }}
        >
          {saving ? '保存中...' : '保存'}
        </button>
      </div>
    </div>
  )
}
