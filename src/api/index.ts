import request from './request'
import type { ApiResponse } from './request'
import type {
  User,
  LoginDTO,
  RegisterDTO,
  UserUpdateDTO,
  UserStats,
  Note,
  NoteCreateDTO,
  Comment,
  CommentCreateDTO,
  LikeStatus,
  PageResult,
  NoteAlbum,
  NoteStats,
  FavoriteStatus,
  FollowStatus,
  FollowUser,
  ChatSession,
  MessageItem,
  SendMessageDTO,
  NotificationItem,
  NotificationUnread,
} from '../types'

// ==================== 用户模块 ====================

/** 注册 */
export function register(data: RegisterDTO) {
  return request.post<ApiResponse<null>>('/user/register', data)
}

/** 登录，返回 Token 字符串 */
export function login(data: LoginDTO) {
  return request.post<ApiResponse<string>>('/user/login', data)
}

/** 获取当前用户信息 */
export function getUserInfo() {
  return request.get<ApiResponse<User>>('/user/info')
}

/** 根据用户ID获取他人公开信息（查看主页用） */
export function getUserInfoById(userId: number) {
  return request.get<ApiResponse<User>>(`/user/info/${userId}`)
}

/** 上传用户头像 */
export function uploadAvatar(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<string>>('/user/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** 更新用户资料（昵称、简介） */
export function updateProfile(data: UserUpdateDTO) {
  return request.put<ApiResponse<null>>('/user/profile', data)
}

/** 获取用户统计数据（关注、粉丝、获赞） */
export function getUserStats() {
  return request.get<ApiResponse<UserStats>>('/user/stats')
}

/** 根据用户ID获取他人统计数据（关注、粉丝、获赞） */
export function getUserStatsById(userId: number) {
  return request.get<ApiResponse<UserStats>>(`/user/stats/${userId}`)
}

// ==================== 笔记模块 ====================

/** 发布笔记 */
export function publishNote(data: NoteCreateDTO) {
  return request.post<ApiResponse<null>>('/note/publish', data)
}

/** 笔记分页列表 */
export function getNoteList(page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/list', {
    params: { page, size },
  })
}

/** 关注用户的笔记分页列表 */
export function getFollowingNotes(page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/following', {
    params: { page, size },
  })
}


/** 笔记详情 */
export function getNoteDetail(id: number) {
  return request.get<ApiResponse<Note>>(`/note/detail/${id}`)
}

/** 搜索笔记 */
export function searchNotes(keyword: string, page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/search', {
    params: { keyword, page, size },
  })
}

/** 搜索用户 */
export function searchUsers(keyword: string, page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<User>>>('/user/search', {
    params: { keyword, page, size },
  })
}

/** 获取某用户的公开笔记列表（查看他人主页用） */
export function getUserPublicNotes(userId: number, page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/user-list/' + userId, {
    params: { page, size },
  })
}

// ==================== 评论模块 ====================

/** 发布评论 / 回复 */
export function publishComment(data: CommentCreateDTO) {
  return request.post<ApiResponse<null>>('/comment/publish', data)
}

/** 删除评论（逻辑删除） */
export function deleteComment(id: number) {
  return request.delete<ApiResponse<null>>(`/comment/delete/${id}`)
}

/** 获取笔记评论列表（树形） */
export function getCommentList(noteId: number) {
  return request.get<ApiResponse<Comment[]>>(`/comment/list/${noteId}`)
}

// ==================== 点赞模块 ====================

/** 点赞 / 取消点赞 */
export function toggleLike(noteId: number) {
  return request.post<ApiResponse<LikeStatus>>(`/like/toggle/${noteId}`)
}

/** 查询点赞状态 */
export function getLikeStatus(noteId: number) {
  return request.get<ApiResponse<LikeStatus>>(`/like/status/${noteId}`)
}

/** 获取当前用户赞过的笔记列表 */
export function getMyLikes(page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/like/my-list', {
    params: { page, size },
  })
}

// ==================== 文件上传 ====================

/** 上传图片，返回图片路径 */
export function uploadImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<string>>('/file/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** 获取图片完整 URL */
export function getImageUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  // 开发环境通过 Vite proxy（/api 前缀会被 rewrite 剥离）
  // 生产环境 baseURL 直连后端，不需要 /api 前缀
  const baseURL = import.meta.env.VITE_API_BASE_URL || ''
  if (baseURL.startsWith('http')) {
    // 生产环境：直接用 baseURL + 路径
    return `${baseURL}${path}`
  }
  // 开发环境：加 /api 前缀走 Vite proxy
  return `/api${path}`
}

/** 获取当前用户的笔记列表（支持按可见性筛选） */
export function getMyNotes(page = 1, size = 10, visibility?: number) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/my-list', {
    params: { page, size, ...(visibility !== undefined && visibility !== -1 ? { visibility } : {}) },
  })
}

/** 按合集ID获取笔记列表 */
export function getMyNotesByCollection(page = 1, size = 10, collectionId: number) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/my-list-by-collection', {
    params: { page, size, collectionId },
  })
}

/** 设置笔记可见性 */
export function setNoteVisibility(noteId: number, visibility: number) {
  return request.put<ApiResponse<null>>(`/note/visibility/${noteId}`, { visibility })
}

/** 获取当前用户的笔记统计 */
export function getMyNoteStats() {
  return request.get<ApiResponse<NoteStats>>('/note/my-stats')
}

// ==================== 合集模块 ====================

/** 创建合集 */
export function createCollection(name: string, description = '') {
  return request.post<ApiResponse<NoteAlbum>>('/collection/create', { name, description })
}

/** 编辑合集 */
export function updateCollection(id: number, name: string, description = '') {
  return request.put<ApiResponse<null>>(`/collection/update/${id}`, { name, description })
}

/** 删除合集 */
export function deleteCollection(id: number) {
  return request.delete<ApiResponse<null>>(`/collection/delete/${id}`)
}

/** 获取当前用户的合集列表 */
export function getMyCollections() {
  return request.get<ApiResponse<NoteAlbum[]>>('/collection/my-list')
}

/** 将笔记添加到合集 */
export function addNoteToCollection(noteId: number, collectionId: number) {
  return request.post<ApiResponse<null>>('/collection/add-note', { noteId, collectionId })
}

/** 将笔记从合集中移除 */
export function removeNoteFromCollection(noteId: number, collectionId: number) {
  return request.post<ApiResponse<null>>('/collection/remove-note', { noteId, collectionId })
}

/** 获取笔记所属的合集ID列表 */
export function getNoteCollectionIds(noteId: number) {
  return request.get<ApiResponse<number[]>>(`/collection/note-collections/${noteId}`)
}

// ==================== 收藏模块 ====================

/** 收藏/取消收藏笔记（toggle） */
export function toggleFavorite(noteId: number) {
  return request.post<ApiResponse<FavoriteStatus>>(`/favorite/toggle/${noteId}`)
}

/** 检查是否已收藏 */
export function getFavoriteStatus(noteId: number) {
  return request.get<ApiResponse<FavoriteStatus>>(`/favorite/status/${noteId}`)
}

/** 获取当前用户的收藏笔记列表 */
export function getMyFavorites(page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/favorite/my-list', {
    params: { page, size },
  })
}

/** 获取当前用户的收藏数 */
export function getMyFavoriteCount() {
  return request.get<ApiResponse<{ count: number }>>('/favorite/count')
}

// ==================== 关注模块 ====================

/** 关注/取消关注（toggle） */
export function toggleFollow(targetUserId: number) {
  return request.post<ApiResponse<FollowStatus>>(`/follow/toggle/${targetUserId}`)
}

/** 查询是否已关注某用户 */
export function getFollowStatus(targetUserId: number) {
  return request.get<ApiResponse<FollowStatus>>(`/follow/status/${targetUserId}`)
}

/** 获取关注列表，不传 userId 则查自己的 */
export function getFollowingList(userId?: number) {
  return request.get<ApiResponse<FollowUser[]>>('/follow/following' + (userId ? `?userId=${userId}` : ''))
}

/** 获取粉丝列表，不传 userId 则查自己的 */
export function getFollowerList(userId?: number) {
  return request.get<ApiResponse<FollowUser[]>>('/follow/followers' + (userId ? `?userId=${userId}` : ''))
}

// ==================== 浏览记录模块 ====================

/** 记录浏览（打开笔记详情时调用） */
export function recordHistory(noteId: number) {
  return request.post<ApiResponse<null>>(`/history/record/${noteId}`)
}

/** 获取当前用户的浏览记录列表 */
export function getMyHistory(page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/history/my-list', {
    params: { page, size },
  })
}

// ==================== 消息模块 ====================

/** 获取会话列表（消息首页） */
export function getSessions() {
  return request.get<ApiResponse<ChatSession[]>>('/message/sessions')
}

/** 获取与某用户的聊天记录 */
export function getChatMessages(partnerId: number, page = 1, size = 50) {
  return request.get<ApiResponse<MessageItem[]>>(`/message/chat/${partnerId}`, {
    params: { page, size },
  })
}

/** 发送一条私信 */
export function sendMessage(data: SendMessageDTO) {
  return request.post<ApiResponse<MessageItem>>('/message/send', data)
}

/** 标记与某用户的会话为已读 */
export function markMessagesRead(partnerId: number) {
  return request.post<ApiResponse<null>>(`/message/read/${partnerId}`)
}

// ==================== 通知模块 ====================

/** 获取各分类未读通知数量 */
export function getNotificationUnread() {
  return request.get<ApiResponse<NotificationUnread>>('/notification/unread-counts')
}

/** 获取通知列表（type=0或不传表示全部） */
export function getNotificationList(type = 0) {
  return request.get<ApiResponse<NotificationItem[]>>('/notification/list', {
    params: { type },
  })
}

/** 将指定类型的通知标记为已读 */
export function markNotificationsRead(type: number) {
  return request.post<ApiResponse<null>>(`/notification/read/${type}`)
}

// ==================== 设置模块 ====================

/** 获取用户设置（字体大小、深色模式等） */
export function getSettings() {
  return request.get<ApiResponse<any>>('/settings')
}

/** 更新用户设置 */
export function updateSettings(data: Record<string, any>) {
  return request.put<ApiResponse<any>>('/settings', data)
}

/** 获取第三方绑定账号列表 */
export function getBindAccounts() {
  return request.get<ApiResponse<any[]>>('/settings/bind-accounts')
}

/** 绑定第三方账号 */
export function bindAccount(data: { bindType: string; openId: string; nickname: string; avatar: string }) {
  return request.post<ApiResponse<any>>('/settings/bind-account', data)
}

/** 解绑第三方账号 */
export function unbindAccount(bindType: number) {
  return request.delete<ApiResponse<void>>(`/settings/bind-account/${bindType}`)
}

/** 获取登录设备列表 */
export function getDevices() {
  return request.get<ApiResponse<any[]>>('/settings/devices')
}

/** 记录当前登录设备 */
export function recordDevice(deviceName: string, deviceInfo?: string) {
  const data: any = { deviceName }
  if (deviceInfo) data.deviceInfo = deviceInfo
  return request.post<ApiResponse<any>>('/settings/device', data)
}

/** 移除登录设备 */
export function removeDevice(deviceId: number) {
  return request.delete<ApiResponse<void>>(`/settings/device/${deviceId}`)
}

/** 注销账号 */
export function deleteAccount() {
  return request.delete<ApiResponse<void>>('/settings/account')
}

// ===== 密码管理 =====

/** 检查是否已设置密码 */
export function checkPasswordStatus() {
  return request.get<ApiResponse<{ hasPassword: boolean }>>('/settings/password/status')
}

/** 首次设置密码 */
export function setPassword(newPassword: string) {
  return request.post<ApiResponse<void>>('/settings/password/set', { newPassword })
}

/** 修改密码 */
export function changePassword(oldPassword: string, newPassword: string) {
  return request.put<ApiResponse<void>>('/settings/password/change', { oldPassword, newPassword })
}



