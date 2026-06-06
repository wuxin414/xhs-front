// ========== 用户 ==========
export interface User {
  id: number
  username: string
  password?: string
  nickname: string
  avatar: string | null
  bio: string | null
  createTime: string
  updateTime: string
}

export interface LoginDTO {
  username: string
  password: string
}

export interface RegisterDTO {
  username: string
  password: string
  nickname: string
}

export interface UserUpdateDTO {
  nickname?: string
  bio?: string
}

export interface UserStats {
  followingCount: number
  followerCount: number
  likedCount: number
}

// ========== 笔记 ==========
export interface Note {
  id: number
  userId: number
  title: string
  content: string
  images: string
  likeCount: number
  status: number
  visibility: number      // 0=公开, 1=私密
  createTime: string
  updateTime: string
  // 详情页扩展字段
  nickname?: string
  avatar?: string | null
  // 合集名称
  collectionNames?: string
}

export interface NoteCreateDTO {
  title: string
  content: string
  images: string
}

// ========== 合集 ==========
export interface NoteAlbum {
  id: number
  userId: number
  name: string
  description: string
  status: number
  noteCount: number
  createTime: string
  updateTime: string
}

// ========== 笔记统计 ==========
export interface NoteStats {
  publicCount: number
  privateCount: number
  collectionCount: number
}

// ========== 评论 ==========
export interface Comment {
  id: number
  noteId: number
  userId: number
  content: string
  parentId: number
  status: number
  createTime: string
  nickname: string
  avatar: string | null
  replies: Comment[] | null
}

export interface CommentCreateDTO {
  noteId: number
  content: string
  parentId: number
}

// ========== 点赞 ==========
export interface LikeStatus {
  liked: boolean
}

// ========== 关注 ==========
export interface FollowStatus {
  followed: boolean
}

/** 关注/粉丝列表中的用户信息 */
export interface FollowUser {
  id: number
  nickname: string
  avatar: string | null
  bio: string | null
  followed: boolean
}

// ========== 收藏 ==========
export interface FavoriteStatus {
  favorited: boolean
}

// ========== 浏览记录 ==========
export interface HistoryStatus {
  recorded: boolean
}

// ========== 分页 ==========
export interface PageResult<T> {
  total: number
  list: T[]
}

// ========== 消息 ==========
/** 聊天会话（消息列表首页） */
export interface ChatSession {
  userId: number
  nickname: string
  avatar: string | null
  lastMessage: string
  lastTime: string
  unreadCount: number
}

/** 单条消息 */
export interface MessageItem {
  id: number
  senderId: number
  receiverId: number
  content: string
  isRead: number
  status: number
  createTime: string
  createTimeRaw: string
  senderNickname: string
  senderAvatar: string | null
}

/** 发送消息请求 */
export interface SendMessageDTO {
  receiverId: number
  content: string
}

// ========== 通知 ==========
/** 通知类型: 1=赞和收藏, 2=新增关注, 3=评论和@ */
export type NotificationType = 1 | 2 | 3

/** 通知条目 */
export interface NotificationItem {
  id: number
  type: NotificationType
  senderId: number
  senderNickname: string
  senderAvatar: string | null
  targetId: number | null
  content: string
  isRead: number
  createTime: string
  timeDesc?: string
}

/** 各分类未读通知数 */
export interface NotificationUnread {
  likeCount: number
  followCount: number
  commentCount: number
  totalCount: number
}
