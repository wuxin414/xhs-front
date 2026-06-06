import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getImageUrl } from '../api'

// 多账号数据结构
interface Account {
  id: string
  username: string
  avatar: string
  xhsId: string
  userId: number | string // 用于判断是否为同一用户（去重依据）
  token: string
  user: string // JSON string of user info
  loginTime: number
}

const ACCOUNTS_KEY = 'xhs_accounts'
const ACTIVE_ACCOUNT_KEY = 'xhs_active_account_id'

/** 获取所有已保存的账号 */
function getAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

/** 保存账号列表 */
function saveAccounts(accounts: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

/** 获取当前活跃账号 ID */
function getActiveAccountId(): string | null {
  return localStorage.getItem(ACTIVE_ACCOUNT_KEY)
}

/**
 * 将用户ID格式化为9位小红书号（补零填充）
 * 例如：2 -> "000000002"，9504089322 -> "9504089322"
 */
function formatXhsId(rawId: number | string | undefined): string {
  if (rawId === undefined || rawId === null || rawId === '') return ''
  const str = String(rawId).trim()
  const num = parseInt(str, 10)
  if (isNaN(num)) return str
  if (num >= 100000000 && num <= 999999999) return str // 已经是9位，直接返回
  return String(num).padStart(9, '0')
}

/**
 * 判断两个账号是否属于同一用户
 * 优先用 userId 比较，其次比较 username + xhsId 组合
 */
function isSameAccount(acc: Account, userId: number | string, username: string, xhsId: string): boolean {
  // 同一 userId 直接判定为同一账号
  if (acc.userId !== null && acc.userId !== undefined && acc.userId !== '' && userId !== null && userId !== undefined && userId !== '') {
    return String(acc.userId) === String(userId)
  }
  // fallback: 用户名+小红书号都相同则判定重复
  return acc.username === username && acc.xhsId === xhsId
}

/** 将当前登录用户保存到账号列表（登录成功后调用） */
export function saveCurrentAccount() {
  const token = localStorage.getItem('token')
  const userRaw = localStorage.getItem('user')
  if (!token || !userRaw) return

  try {
    const user = JSON.parse(userRaw)
    const accounts = getAccounts()
    const activeId = getActiveAccountId()

    const userId = user.id ?? ''
    const username = user.nickname || user.username || '小红书用户'
    const avatar = user.avatar || ''
    const xhsId = formatXhsId(user.xhsId || user.id)

    // 检查是否已存在相同用户的账号（按 userId 去重）
    const existingIdx = accounts.findIndex((a) => isSameAccount(a, userId, username, xhsId))

    const accountData: Account = {
      id: existingIdx >= 0 ? accounts[existingIdx].id : `acc_${Date.now()}`,
      username,
      avatar,
      xhsId,
      userId,
      token,
      user: userRaw,
      loginTime: Date.now(),
    }

    if (existingIdx >= 0) {
      // 已存在同一用户 — 更新信息（不新增条目）
      accounts[existingIdx] = { ...accounts[existingIdx], ...accountData }
    } else {
      accounts.push(accountData)
    }

    saveAccounts(accounts)
    if (!activeId || !accounts.find((a) => a.id === activeId)) {
      localStorage.setItem(ACTIVE_ACCOUNT_KEY, accountData.id)
    }
  } catch (e) {
    console.error('保存账号失败', e)
  }
}

/** 切换到指定账号 */
function switchToAccount(account: Account) {
  localStorage.setItem('token', account.token)
  localStorage.setItem('user', account.user)
  localStorage.setItem(ACTIVE_ACCOUNT_KEY, account.id)
  window.dispatchEvent(new CustomEvent('userChanged'))
}

/** 删除指定账号 */
function removeAccount(accountId: string): Account[] {
  const accounts = getAccounts().filter((a) => a.id !== accountId)
  saveAccounts(accounts)
  return accounts
}

// 默认头像（西瓜图案 SVG data URI）
const DEFAULT_AVATAR = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff6b6b"/><stop offset="100%" stop-color="#ee5a24"/></linearGradient></defs><path d="M8 28c0-10 14-22 26-18s12 20 6 30-26 10-32-12z" fill="url(%23g)"/><path d="M6 28c-2 4 2 10 8 12 2-6-2-12-8-12z" fill="#2ed573"/><ellipse cx="16" cy="25" rx="1.5" ry="2.5" fill="#333" transform="rotate(-15 16 25)"/></svg>'
)}`

/**
 * 安全处理头像 URL（与 Profile 页 getImageUrl 保持一致）：
 * - 空值/undefined → 默认头像
 * - 完整 URL（http / https / data:）→ 直接返回
 * - 相对路径 → 拼接 /api 前缀
 */
function resolveAvatarUrl(avatar: string): string {
  if (!avatar || avatar.trim() === '') return DEFAULT_AVATAR
  const url = getImageUrl(avatar.trim())
  return url || DEFAULT_AVATAR
}

export default function SwitchAccount() {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [avatarErrors, setAvatarErrors] = useState<Set<string>>(new Set())

  useEffect(() => {
    // 打开切换账号页时，将当前 user 最新信息（含头像）同步到 xhs_accounts 活跃账号
    saveCurrentAccount()
    const list = getAccounts()
    setAccounts(list)
    setActiveId(getActiveAccountId())
  }, [])

  const handleSwitch = (account: Account) => {
    if (account.id === activeId) return
    switchToAccount(account)
    setActiveId(account.id)
    setToast('切换成功')
    setTimeout(() => navigate(-1), 600)
  }

  const handleDelete = (e: React.MouseEvent, accountId: string) => {
    e.stopPropagation()
    if (accounts.length <= 1) {
      setToast('至少保留一个账号')
      return
    }

    const updated = removeAccount(accountId)
    setAccounts(updated)

    if (accountId === activeId && updated.length > 0) {
      switchToAccount(updated[0])
      setActiveId(updated[0].id)
    }
    setToast('账号已移除')
  }

  const handleAddAccount = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.dispatchEvent(new CustomEvent('userChanged'))
    navigate('/login')
  }

  /** 头像加载失败时记录错误状态 */
  const handleAvatarError = (accountId: string) => {
    setAvatarErrors((prev) => new Set(prev).add(accountId))
  }

  /** 获取实际显示的头像地址 */
  const getDisplayAvatar = (account: Account): string => {
    if (avatarErrors.has(account.id)) return DEFAULT_AVATAR
    return resolveAvatarUrl(account.avatar)
  }

  return (
    <div className="switch-account-page">
      {toast && <div className="switch-toast">{toast}</div>}

      {/* 顶部导航 */}
      <div className="switch-nav">
        <div className="switch-back" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--text)" strokeWidth="2.2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span className="switch-title">切换账号</span>
        <div style={{ width: 22 }} />
      </div>

      {/* 账号列表 */}
      <div className="switch-list">
        {accounts.map((account) => (
          <div
            key={account.id}
            className={`switch-account-item ${account.id === activeId ? 'switch-account-active' : ''}`}
            onClick={() => handleSwitch(account)}
          >
            {/* 头像带 onError 回退机制 */}
            <img
              src={getDisplayAvatar(account)}
              alt=""
              className="switch-avatar"
              onError={() => handleAvatarError(account.id)}
            />
            <div className="switch-account-info">
              <div className="switch-account-name">{account.username}</div>
              <div className="switch-account-xhsid">
                小红书号：{account.xhsId || '未设置'}
              </div>
            </div>
            {account.id === activeId && (
              <svg className="switch-check-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ff2442" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
            {accounts.length > 1 && (
              <button
                className="switch-delete-btn"
                onClick={(e) => handleDelete(e, account.id)}
                title="移除该账号"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        ))}

        {/* 添加新账号 */}
        <div className="switch-add-item" onClick={handleAddAccount}>
          <div className="switch-add-circle">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#999" strokeWidth="1.8">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
          <span className="switch-add-text">添加或注册新账号</span>
        </div>
      </div>

      {/* 底部提示文字 */}
      <p className="switch-hint">
        添加账号后，可在本设备支持切换账号
      </p>
    </div>
  )
}
